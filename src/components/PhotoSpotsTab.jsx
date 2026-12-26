import React, { useState } from 'react';
import {
  Camera,
  MapPin,
  CheckCircle2,
  Circle,
  Upload,
  Maximize2,
  Trash2,
  Sunset,
  Moon,
  Sun,
  ExternalLink,
} from 'lucide-react';
import { buildGoogleMapsUrl, compressImageToBase64 } from '../utils/helpers';

function getLightingBadge(spot) {
  const combined = `${spot.schedule} ${spot.focus}`;
  if (combined.includes('藍調')) {
    return {
      label: '藍調點燈時段',
      icon: Moon,
      cls: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40',
    };
  }
  if (combined.includes('夕陽') || combined.includes('17:30')) {
    return {
      label: '日落黃金時段',
      icon: Sunset,
      cls: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
    };
  }
  if (combined.includes('天黑') || combined.includes('19:00') || combined.includes('18:45') || combined.includes('18:15')) {
    return {
      label: '夜景／天黑後',
      icon: Moon,
      cls: 'bg-purple-500/20 text-purple-300 border-purple-500/40',
    };
  }
  return {
    label: '日間順光／午後',
    icon: Sun,
    cls: 'bg-teal-500/15 text-teal-300 border-teal-500/30',
  };
}

export default function PhotoSpotsTab({
  photoSpots,
  onToggleSpotDone,
  onUpdateSpotImage,
  onPreviewImage,
}) {
  const [filter, setFilter] = useState('all'); // all | todo | done
  const [uploadingId, setUploadingId] = useState(null);

  const doneCount = photoSpots.filter((s) => s.done).length;
  const filteredSpots = photoSpots.filter((s) => {
    if (filter === 'todo') return !s.done;
    if (filter === 'done') return s.done;
    return true;
  });

  const handleUpload = async (spotId, e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingId(spotId);
    try {
      const base64 = await compressImageToBase64(file, 800, 0.78);
      onUpdateSpotImage(spotId, base64);
    } catch (err) {
      alert(err.message || '圖片壓縮失敗，請換一張圖片再試');
    } finally {
      setUploadingId(null);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-4">
      {/* Header & Progress */}
      <div className="rounded-2xl bg-[#131720] border border-slate-800 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-extrabold text-white flex items-center gap-2">
              <Camera className="w-5 h-5 text-amber-400" />
              曼谷 9 大攝影機位
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              全幅 / APS-C 焦段並列 · 離線參考構圖對照
            </p>
          </div>
          <div className="text-right">
            <div className="text-xl font-black font-mono text-amber-400">
              {doneCount}
              <span className="text-sm text-slate-500">/{photoSpots.length}</span>
            </div>
            <div className="text-[10px] text-slate-400">已拍攝</div>
          </div>
        </div>

        <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-amber-500 to-emerald-400 transition-all duration-300"
            style={{ width: `${Math.round((doneCount / Math.max(photoSpots.length, 1)) * 100)}%` }}
          />
        </div>

        {/* Filter Pills */}
        <div className="flex gap-2 pt-1">
          {[
            { key: 'all', label: `全部 (${photoSpots.length})` },
            { key: 'todo', label: `待拍攝 (${photoSpots.length - doneCount})` },
            { key: 'done', label: `已完成 (${doneCount})` },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`flex-1 py-1.5 rounded-xl text-xs font-bold transition ${
                filter === tab.key
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-[#0a0c10] text-slate-400 border border-slate-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Spot Cards */}
      <div className="space-y-3.5">
        {filteredSpots.map((spot) => {
          const lighting = getLightingBadge(spot);
          const LightIcon = lighting.icon;
          const inputId = `spot-upload-${spot.id}`;

          return (
            <div
              key={spot.id}
              className={`rounded-2xl border p-4 space-y-3.5 transition ${
                spot.done
                  ? 'bg-[#0e1118] border-slate-800/60 opacity-65'
                  : 'bg-[#131720] border-slate-800'
              }`}
            >
              {/* Title & Done Check */}
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                    <span className="px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 font-mono text-xs font-extrabold">
                      #{spot.id}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-semibold ${lighting.cls}`}
                    >
                      <LightIcon className="w-3 h-3" />
                      {lighting.label}
                    </span>
                  </div>
                  <h3
                    className={`text-base font-bold leading-snug ${
                      spot.done ? 'line-through text-slate-400' : 'text-white'
                    }`}
                  >
                    {spot.name}
                  </h3>
                  <p className="text-xs text-amber-300/90 font-medium mt-1">{spot.schedule}</p>
                </div>

                <button
                  type="button"
                  onClick={() => onToggleSpotDone(spot.id)}
                  className={`shrink-0 flex flex-col items-center gap-0.5 px-2.5 py-2 rounded-xl border active:scale-95 transition ${
                    spot.done
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                      : 'bg-[#0a0c10] border-slate-700 text-slate-400'
                  }`}
                >
                  {spot.done ? (
                    <CheckCircle2 className="w-5 h-5" />
                  ) : (
                    <Circle className="w-5 h-5" />
                  )}
                  <span className="text-[10px] font-bold">{spot.done ? '已拍' : '打卡'}</span>
                </button>
              </div>

              {/* Focus / Station Tip */}
              <div className="rounded-xl bg-[#0a0c10] border border-slate-800/90 p-3">
                <div className="text-[11px] font-semibold text-slate-400 mb-1">站位與畫面重點</div>
                <p className="text-sm text-slate-200 leading-relaxed">{spot.focus}</p>
              </div>

              {/* Focal Lengths Side-by-Side */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-xl bg-[#0a0c10] border border-slate-800/90 px-3 py-2.5 flex flex-col items-center">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    全幅焦段 (FF)
                  </span>
                  <span className="mt-0.5 text-base font-extrabold font-mono text-amber-400">
                    {spot.ffFocal}
                  </span>
                </div>
                <div className="rounded-xl bg-[#0a0c10] border border-slate-800/90 px-3 py-2.5 flex flex-col items-center">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    APS-C 焦段
                  </span>
                  <span className="mt-0.5 text-base font-extrabold font-mono text-teal-400">
                    {spot.apscFocal}
                  </span>
                </div>
              </div>

              {/* Reference Composition Image Section */}
              <div className="space-y-2">
                {spot.refImage && (
                  <div
                    className="relative rounded-xl overflow-hidden border border-slate-700 cursor-pointer bg-black"
                    onClick={() => onPreviewImage(spot.refImage, spot.name)}
                  >
                    <img
                      src={spot.refImage}
                      alt={`${spot.name} 參考構圖`}
                      className="w-full max-h-52 object-cover"
                    />
                    <div className="absolute bottom-2 right-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/75 text-white text-xs font-medium backdrop-blur-sm">
                      <Maximize2 className="w-3.5 h-3.5" />
                      全螢幕放大對照
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-2">
                  <label
                    htmlFor={inputId}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-slate-800/90 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold cursor-pointer active:scale-95 transition"
                  >
                    <Upload className="w-4 h-4 text-amber-400" />
                    {uploadingId === spot.id
                      ? '壓縮儲存中...'
                      : spot.refImage
                        ? '更換參考圖'
                        : '上傳參考圖'}
                  </label>
                  <input
                    id={inputId}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleUpload(spot.id, e)}
                  />

                  {spot.refImage && (
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm('確定移除這張參考圖嗎？')) {
                          onUpdateSpotImage(spot.id, '');
                        }
                      }}
                      className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 active:scale-95"
                      aria-label="移除參考圖"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}

                  <a
                    href={buildGoogleMapsUrl(spot.mapsQuery)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold active:scale-95 transition"
                  >
                    <MapPin className="w-4 h-4" />
                    導航
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
