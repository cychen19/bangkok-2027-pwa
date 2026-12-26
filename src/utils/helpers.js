/**
 * Compress an uploaded image file via HTML5 Canvas to max width 800px (Base64 JPEG)
 */
export function compressImageToBase64(file, maxWidth = 800, quality = 0.78) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('請選擇有效的圖片檔案'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('讀取圖片失敗'));
    reader.onload = (event) => {
      const img = new Image();
      img.onerror = () => reject(new Error('圖片解析失敗'));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const targetWidth = Math.round(img.width * scale);
        const targetHeight = Math.round(img.height * scale);

        const canvas = document.createElement('canvas');
        canvas.width = targetWidth;
        canvas.height = targetHeight;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('瀏覽器不支援 Canvas 壓縮'));
          return;
        }
        ctx.fillStyle = '#0a0c10';
        ctx.fillRect(0, 0, targetWidth, targetHeight);
        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

        const base64 = canvas.toDataURL('image/jpeg', quality);
        resolve(base64);
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Build a reliable Google Maps URL from either a raw query or a pasted URL
 */
export function buildGoogleMapsUrl(queryOrUrl) {
  if (!queryOrUrl) return 'https://www.google.com/maps';
  const trimmed = queryOrUrl.trim();
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(trimmed)}`;
}

/**
 * Extract linked photo spot IDs (1-9) from both item.spotIds and free text ("機位 4" etc.)
 */
export function extractSpotIds(item) {
  const set = new Set();
  if (Array.isArray(item?.spotIds)) {
    item.spotIds.forEach((id) => {
      const num = Number(id);
      if (num >= 1 && num <= 9) set.add(num);
    });
  }
  const combinedText = `${item?.title || ''} ${item?.note || ''}`;
  const regex = /機位\s*([1-9])/g;
  let match;
  while ((match = regex.exec(combinedText)) !== null) {
    set.add(Number(match[1]));
  }
  return Array.from(set);
}

/**
 * Parse a time string like "13:30–14:30", "11:10", "早上" into minutes since midnight
 */
export function parseTimeSlot(timeStr) {
  if (!timeStr) return null;
  const cleaned = timeStr.replace(/[~〜\-—]/g, '–').trim();

  if (cleaned.includes('早上')) {
    return { start: 8 * 60, end: 11 * 60 };
  }
  if (cleaned.includes('中午')) {
    return { start: 11 * 60 + 30, end: 13 * 60 + 30 };
  }
  if (cleaned.includes('下午')) {
    return { start: 13 * 60 + 30, end: 17 * 60 + 30 };
  }
  if (cleaned.includes('晚上')) {
    return { start: 18 * 60, end: 22 * 60 };
  }

  const matches = cleaned.match(/(\d{1,2}):(\d{2})/g);
  if (!matches || matches.length === 0) return null;

  const toMin = (hhmm) => {
    const [h, m] = hhmm.split(':').map(Number);
    return h * 60 + m;
  };

  const start = toMin(matches[0]);
  const end = matches.length >= 2 ? toMin(matches[1]) : start + 45;
  return { start, end };
}

/**
 * Get current Bangkok time (UTC+7) reliably regardless of device timezone
 */
export function getBangkokNow() {
  const now = new Date();
  const utcMs = now.getTime() + now.getTimezoneOffset() * 60000;
  return new Date(utcMs + 7 * 3600000);
}

/**
 * Map trip day number (1..5) to its exact 2027 trip date string YYYY-MM-DD
 */
export const TRIP_DATE_MAP = {
  1: '2027-02-23',
  2: '2027-02-24',
  3: '2027-02-25',
  4: '2027-02-26',
  5: '2027-02-27',
};

export function formatBangkokDateKey(bkkDate) {
  const y = bkkDate.getFullYear();
  const m = String(bkkDate.getMonth() + 1).padStart(2, '0');
  const d = String(bkkDate.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Compute current slot ID and next stop ID for a given day's items
 */
export function getDaySlotHighlight(items, dayNumber, bkkNow) {
  if (!Array.isArray(items) || items.length === 0) {
    return { currentId: null, nextId: null, isLiveDay: false };
  }

  const todayKey = formatBangkokDateKey(bkkNow);
  const isLiveDay = TRIP_DATE_MAP[dayNumber] === todayKey;
  const nowMins = bkkNow.getHours() * 60 + bkkNow.getMinutes();

  let currentId = null;
  let nextId = null;

  // Match against current Bangkok clock time
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const slot = parseTimeSlot(item.time);
    if (!slot) continue;

    if (nowMins >= slot.start && nowMins < slot.end) {
      currentId = item.id;
      // Next undone item after current
      const nextCandidate = items.slice(i + 1).find((it) => !it.done) || items[i + 1];
      nextId = nextCandidate ? nextCandidate.id : null;
      break;
    }
  }

  // If no active time-range hit right now, find upcoming time slot today or first undone stop
  if (!currentId) {
    const upcomingByTime = items.find((item) => {
      if (item.done) return false;
      const slot = parseTimeSlot(item.time);
      return slot && slot.start > nowMins;
    });

    if (upcomingByTime) {
      nextId = upcomingByTime.id;
    } else {
      const firstUndone = items.find((item) => !item.done);
      nextId = firstUndone ? firstUndone.id : null;
    }
  }

  return { currentId, nextId, isLiveDay };
}

/**
 * Copy text to clipboard with fallback for iOS Safari
 */
export async function copyToClipboard(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.focus();
  textarea.select();
  let success = false;
  try {
    success = document.execCommand('copy');
  } catch {
    success = false;
  }
  document.body.removeChild(textarea);
  return success;
}

/**
 * Export expenses array as UTF-8 BOM CSV file
 */
export function exportExpensesCsv(expenses, exchangeRate) {
  const headers = ['時間', '品項', '泰銖 (THB)', '約當台幣 (TWD)', '付款方式'];
  const rows = expenses.map((e) => {
    const twd = Math.round(Number(e.amountThb || 0) * exchangeRate);
    return [
      e.createdAt || '',
      e.item || '',
      e.amountThb || 0,
      twd,
      e.method === 'card' ? '刷卡' : '現金',
    ]
      .map((val) => `"${String(val).replace(/"/g, '""')}"`)
      .join(',');
  });

  const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  triggerFileDownload(blob, `bangkok-2027-expenses-${getDateStamp()}.csv`);
}

export function exportJsonBackup(data) {
  const json = JSON.stringify(data, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8;' });
  triggerFileDownload(blob, `bangkok-2027-backup-${getDateStamp()}.json`);
}

function triggerFileDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function getDateStamp() {
  const d = new Date();
  return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
}

export function generateId(prefix = 'id') {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}
