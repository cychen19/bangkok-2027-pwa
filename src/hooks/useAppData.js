import { useState, useEffect, useCallback } from 'react';
import initialData from '../data/initialData.json';

const STORAGE_KEY = 'bangkok_2027_solo_pwa_v1';

function buildDefaultState() {
  return {
    tripInfo: initialData.tripInfo,
    itinerary: initialData.itinerary,
    photoSpots: initialData.photoSpots,
    foodList: initialData.foodList,
    massageList: initialData.massageList,
    thaiCards: initialData.thaiCards,
    shoppingList: initialData.shoppingList,
    packingList: initialData.packingList,
    exchangeRate: 0.95,
    expenses: [],
    scratchpad: '',
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return buildDefaultState();
    const parsed = JSON.parse(raw);
    const defaults = buildDefaultState();
    return {
      ...defaults,
      ...parsed,
      tripInfo: parsed.tripInfo || defaults.tripInfo,
      itinerary: Array.isArray(parsed.itinerary) ? parsed.itinerary : defaults.itinerary,
      photoSpots: Array.isArray(parsed.photoSpots) ? parsed.photoSpots : defaults.photoSpots,
      foodList: Array.isArray(parsed.foodList) ? parsed.foodList : defaults.foodList,
      massageList: Array.isArray(parsed.massageList) ? parsed.massageList : defaults.massageList,
      thaiCards: defaults.thaiCards,
      shoppingList: Array.isArray(parsed.shoppingList) ? parsed.shoppingList : defaults.shoppingList,
      packingList: Array.isArray(parsed.packingList) ? parsed.packingList : defaults.packingList,
      exchangeRate: typeof parsed.exchangeRate === 'number' && parsed.exchangeRate > 0 ? parsed.exchangeRate : 0.95,
      expenses: Array.isArray(parsed.expenses) ? parsed.expenses : [],
      scratchpad: typeof parsed.scratchpad === 'string' ? parsed.scratchpad : '',
    };
  } catch {
    return buildDefaultState();
  }
}

export function useAppData() {
  const [data, setData] = useState(loadState);
  const [storageError, setStorageError] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      setStorageError('');
    } catch (err) {
      if (err?.name === 'QuotaExceededError') {
        setStorageError('本機儲存空間已滿，建議減少或壓縮機位參考圖，或先匯出 JSON 備份。');
      } else {
        setStorageError('本機儲存寫入失敗，請確認瀏覽器未禁用儲存功能。');
      }
    }
  }, [data]);

  const updateData = useCallback((updater) => {
    setData((prev) => (typeof updater === 'function' ? updater(prev) : { ...prev, ...updater }));
  }, []);

  const resetAllData = useCallback(() => {
    const fresh = buildDefaultState();
    setData(fresh);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // ignore
    }
  }, []);

  const importFullData = useCallback((imported) => {
    if (!imported || typeof imported !== 'object' || !Array.isArray(imported.itinerary)) {
      throw new Error('JSON 檔案格式不正確，請確認為本 App 匯出的備份檔');
    }
    const defaults = buildDefaultState();
    const merged = {
      ...defaults,
      ...imported,
      thaiCards: defaults.thaiCards,
    };
    setData(merged);
    return true;
  }, []);

  return {
    data,
    updateData,
    resetAllData,
    importFullData,
    storageError,
  };
}
