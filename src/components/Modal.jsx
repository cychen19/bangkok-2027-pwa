import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  Camera,
  MapPin,
  CheckCircle2,
  Circle,
  Upload,
  Maximize2,
  Trash2,
  Sunset,
  Clock,
  ExternalLink,
} from 'lucide-react';
import { buildGoogleMapsUrl, compressImageToBase64 } from '../utils/helpers';

/**
 * Reusable mobile-friendly bottom-sheet / centered dialog modal
 */
export function Modal({ isOpen, onClose, title, children }) {
  useEffect(() => {
    if (!isOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg max-h-[90vh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-[#131720] border border-slate-800 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800/80 shrink-0">
          <h3 className="text-base font-bold text-slate-100 truncate pr-3">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-2 -mr-1 rounded-full bg-slate-800/80 text-slate-300 hover:text-white active:scale-95 transition"
            aria-label="關閉"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-4 pb-safe">{children}</div>
      </div>
    </div>
  );
}

/**
 * Full-screen Lightbox for zooming reference composition photos
 */
export function ImageLightbox({ src, title, onClose }) {
  useEffect(() => {
    if (!src) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [src, onClose]);

  if (!src) return null;

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/95 flex flex-col items-center justify-center p-3"
      onClick={onClose}
    >
      <div className="absolute top-0 left-0 right-0 flex items-center justify-between px-4 pt-safe pb-3 bg-gradient-to-b from-black/80 to-transparent">
        <p className="text-sm font-semibold text-white truncate pr-4">{title || '參考構圖'}</p>
        <button
          type="button"
          onClick={onClose}
          className="p-2.5 rounded-full bg-white/15 text-white active:scale-95"
          aria-label="關閉全螢幕預覽"
        >
          <X className="w-5 h-5" />
        </button>
      </div>
      <img
        src={src}
        alt={title || '參考圖'}
        className="max-w-full max-h-[82vh] object-contain rounded-lg select-none"
        onClick={(e) => e.stopPropagation()}
      />
      <p className="mt-3 text-xs text-slate-400">點擊背景任一處即可返回</p>
    </div>
  );
}

/**
 * Photo Spot Detail Modal (triggered from Itinerary spot tags or anywhere)
 */
export function PhotoSpotModal({ spot, onClose, onToggleDone, onUpdateImage, onPreviewImage }) {
  const fileRef = useRef(null);
  const [uploading, setUploading] = useState(false);

  if (!spot) return null;

  const isGoldenOrBlue =
    spot.schedule.includes('17:') || spot.schedule.includes('18:') || spot.focus.includes('藍調') || spot.focus.includes('夕陽');

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const base64 = await compressImageToBase64(file, 800, 0.78);
      onUpdateImage(spot.id, base64);
    } catch (err) {
      alert(err.message || '圖片處理失敗');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <Modal isOpen={Boolean(spot)} onClose={onClose} title={spot.name}>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
              isGoldenOrBlue
                ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                : 'bg-slate-800 text-slate-300 border border-slate-700'
            }`}
          >
            {isGoldenOrBlue ? <Sunset className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
            {spot.schedule}
          </span>
          <button
            type="button"
            onClick={() => onToggleDone(spot.id)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border transition ${
              spot.done
                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                : 'bg-slate-800/80 text-slate-300 border-slate-700'
            }`}
          >
            {spot.done ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Circle className="w-3.5 h-3.5" />}
            {spot.done ? '已拍攝完成' : '標記已拍攝'}
          </button>
        </div>

        {/* Station & Focus */}
        <div className="rounded-xl bg-[#0d1118] border border-slate-800 p-3.5 space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-400">
            <Camera className="w-3.5 h-3.5" />
            站位與畫面重點
          </div>
          <p className="text-sm text-slate-200 leading-relaxed">{spot.focus}</p>
          <p className="text-xs text-slate-400 pt-1">定位關鍵字：{spot.mapsQuery}</p>
        </div>

        {/* Focal Length Comparison */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-xl bg-[#0d1118] border border-slate-800 p-3 text-center">
            <div className="text-[11px] font-medium text-slate-400 mb-1">全幅 (Full Frame)</div>
            <div className="text-base font-bold text-amber-400 font-mono">{spot.ffFocal}</div>
          </div>
          <div className="rounded-xl bg-[#0d1118] border border-slate-800 p-3 text-center">
            <div className="text-[11px] font-medium text-slate-400 mb-1">APS-C 等效焦段</div>
            <div className="text-base font-bold text-teal-400 font-mono">{spot.apscFocal}</div>
          </div>
        </div>

        {/* Reference Composition Image */}
        <div className="rounded-xl bg-[#0d1118] border border-slate-800 p-3 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-300">機位參考構圖圖</span>
            <div className="flex items-center gap-2">
              {spot.refImage && (
                <button
                  type="button"
                  onClick={() => onUpdateImage(spot.id, '')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-300 text-xs font-medium active:scale-95"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  移除
                </button>
              )}
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs font-semibold active:scale-95"
              >
                <Upload className="w-3.5 h-3.5" />
                {uploading ? '壓縮中...' : spot.refImage ? '更換參考圖' : '上傳參考圖'}
              </button>
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileChange}
            />
          </div>

          {spot.refImage ? (
            <div
              className="relative group rounded-lg overflow-hidden border border-slate-700 cursor-pointer"
              onClick={() => onPreviewImage(spot.refImage, spot.name)}
            >
              <img
                src={spot.refImage}
                alt={spot.name}
                className="w-full max-h-56 object-cover"
              />
              <div className="absolute bottom-2 right-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/75 text-white text-xs backdrop-blur-sm">
                <Maximize2 className="w-3.5 h-3.5" />
                點擊全螢幕對照
              </div>
            </div>
          ) : (
            <div className="py-6 text-center rounded-lg border border-dashed border-slate-700/80 text-xs text-slate-500">
              尚未上傳構圖參考圖（自動壓縮至 800px 內離線保存）
            </div>
          )}
        </div>

        {/* Action Button */}
        <a
          href={buildGoogleMapsUrl(spot.mapsQuery)}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm active:scale-[0.98] transition"
        >
          <MapPin className="w-4 h-4" />
          開啟 Google Maps 定位
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>
    </Modal>
  );
}
