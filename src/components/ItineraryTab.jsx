import React, { useState, useEffect, useMemo } from 'react';
import {
  CheckCircle2,
  Circle,
  Camera,
  Plus,
  Pencil,
  Trash2,
  Clock,
  Sparkles,
  ArrowRight,
  ChevronUp,
  ChevronDown,
} from 'lucide-react';
import {
  extractSpotIds,
  getBangkokNow,
  getDaySlotHighlight,
  TRIP_DATE_MAP,
  formatBangkokDateKey,
  generateId,
} from '../utils/helpers';
import { Modal } from './Modal';

export default function ItineraryTab({
  itinerary,
  photoSpots,
  onUpdateItinerary,
  onOpenSpotModal,
}) {
  const [bkkNow, setBkkNow] = useState(getBangkokNow);

  // Auto-select today's trip day if currently within 2027/02/23–02/27, else Day 1
  const [selectedDay, setSelectedDay] = useState(() => {
    const todayKey = formatBangkokDateKey(getBangkokNow());
    const found = Object.entries(TRIP_DATE_MAP).find(([, dateStr]) => dateStr === todayKey);
    return found ? Number(found[0]) : 1;
  });

  // Update Bangkok clock every 30 seconds
  useEffect(() => {
    const timer = setInterval(() => setBkkNow(getBangkokNow()), 30000);
    return () => clearInterval(timer);
  }, []);

  const [editingItem, setEditingItem] = useState(null); // null | { mode: 'add'|'edit', item }
  const [formTime, setFormTime] = useState('');
  const [formTitle, setFormTitle] = useState('');
  const [formNote, setFormNote] = useState('');
  const [formSpotIds, setFormSpotIds] = useState([]);

  const activeDayObj = useMemo(
    () => itinerary.find((d) => d.day === selectedDay) || itinerary[0],
    [itinerary, selectedDay]
  );

  const items = activeDayObj?.items || [];
  const doneCount = items.filter((i) => i.done).length;
  const progressPct = items.length > 0 ? Math.round((doneCount / items.length) * 100) : 0;

  const { currentId, nextId, isLiveDay } = useMemo(
    () => getDaySlotHighlight(items, selectedDay, bkkNow),
    [items, selectedDay, bkkNow]
  );

  const bkkTimeLabel = `${String(bkkNow.getHours()).padStart(2, '0')}:${String(
    bkkNow.getMinutes()
  ).padStart(2, '0')}`;

  const spotLookup = useMemo(() => {
    const map = {};
    photoSpots.forEach((s) => {
      map[s.id] = s;
    });
    return map;
  }, [photoSpots]);

  const toggleItemDone = (itemId) => {
    onUpdateItinerary((prev) =>
      prev.map((d) =>
        d.day !== selectedDay
          ? d
          : {
              ...d,
              items: d.items.map((it) => (it.id === itemId ? { ...it, done: !it.done } : it)),
            }
      )
    );
  };

  const openAddModal = () => {
    setEditingItem({ mode: 'add' });
    setFormTime('');
    setFormTitle('');
    setFormNote('');
    setFormSpotIds([]);
  };

  const openEditModal = (item) => {
    setEditingItem({ mode: 'edit', id: item.id });
    setFormTime(item.time || '');
    setFormTitle(item.title || '');
    setFormNote(item.note || '');
    setFormSpotIds(extractSpotIds(item));
  };

  const toggleFormSpot = (spotId) => {
    setFormSpotIds((prev) =>
      prev.includes(spotId) ? prev.filter((id) => id !== spotId) : [...prev, spotId].sort((a, b) => a - b)
    );
  };

  const handleSaveForm = (e) => {
    e.preventDefault();
    if (!formTitle.trim()) return;

    const mergedSpots = extractSpotIds({
      title: formTitle,
      note: formNote,
      spotIds: formSpotIds,
    });

    if (editingItem?.mode === 'add') {
      const newItem = {
        id: generateId(`d${selectedDay}`),
        time: formTime.trim() || '彈性時間',
        title: formTitle.trim(),
        note: formNote.trim(),
        spotIds: mergedSpots,
        done: false,
      };
      onUpdateItinerary((prev) =>
        prev.map((d) => (d.day === selectedDay ? { ...d, items: [...d.items, newItem] } : d))
      );
    } else if (editingItem?.mode === 'edit') {
      onUpdateItinerary((prev) =>
        prev.map((d) =>
          d.day !== selectedDay
            ? d
            : {
                ...d,
                items: d.items.map((it) =>
                  it.id === editingItem.id
                    ? {
                        ...it,
                        time: formTime.trim() || '彈性時間',
                        title: formTitle.trim(),
                        note: formNote.trim(),
                        spotIds: mergedSpots,
                      }
                    : it
                ),
              }
        )
      );
    }
    setEditingItem(null);
  };

  const handleDeleteItem = (itemId, title) => {
    if (!window.confirm(`確定要刪除行程「${title}」嗎？`)) return;
    onUpdateItinerary((prev) =>
      prev.map((d) =>
        d.day !== selectedDay
          ? d
          : { ...d, items: d.items.filter((it) => it.id !== itemId) }
      )
    );
  };

  const handleMoveItem = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    onUpdateItinerary((prev) =>
      prev.map((d) => {
        if (d.day !== selectedDay) return d;
        const copy = [...d.items];
        const [moved] = copy.splice(index, 1);
        copy.splice(target, 0, moved);
        return { ...d, items: copy };
      })
    );
  };

  return (
    <div className="space-y-4">
      {/* Top Status Strip */}
      <div className="flex items-center justify-between gap-2 px-1">
        <div>
          <h2 className="text-lg font-extrabold tracking-tight text-white">
            Day {activeDayObj?.day} · {activeDayObj?.date}
          </h2>
          <p className="text-xs text-slate-400 flex items-center gap-1.5 mt-0.5">
            <Clock className="w-3.5 h-3.5 text-amber-400" />
            曼谷時間 <span className="font-mono font-semibold text-slate-200">{bkkTimeLabel}</span>
            {isLiveDay && (
              <span className="ml-1 px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">
                進行中
              </span>
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-lg shadow-amber-500/20 active:scale-95 transition"
        >
          <Plus className="w-4 h-4" />
          新增行程
        </button>
      </div>

      {/* Day 1 - Day 5 Selector Pills */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1">
        {itinerary.map((d) => {
          const isSelected = d.day === selectedDay;
          const dDone = d.items.filter((i) => i.done).length;
          const shortDate = d.date.split('（')[0];
          return (
            <button
              key={d.day}
              type="button"
              onClick={() => setSelectedDay(d.day)}
              className={`flex-1 min-w-[66px] flex flex-col items-center py-2 px-2 rounded-2xl border transition active:scale-95 ${
                isSelected
                  ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-lg shadow-amber-500/20'
                  : 'bg-[#131720] text-slate-300 border-slate-800 hover:border-slate-700'
              }`}
            >
              <span className={`text-xs font-extrabold ${isSelected ? 'text-slate-950' : 'text-white'}`}>
                Day {d.day}
              </span>
              <span
                className={`text-[10px] font-medium mt-0.5 ${
                  isSelected ? 'text-slate-900/80' : 'text-slate-400'
                }`}
              >
                {shortDate}
              </span>
              <span
                className={`mt-1 text-[10px] font-mono px-1.5 py-0.2 rounded-full ${
                  isSelected
                    ? 'bg-slate-950/20 text-slate-950 font-bold'
                    : dDone === d.items.length && d.items.length > 0
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-slate-800 text-slate-400'
                }`}
              >
                {dDone}/{d.items.length}
              </span>
            </button>
          );
        })}
      </div>

      {/* Day Completion Progress Bar */}
      <div className="rounded-2xl bg-[#131720] border border-slate-800/80 px-4 py-3">
        <div className="flex items-center justify-between text-xs mb-1.5">
          <span className="text-slate-400 font-medium">本日完成進度</span>
          <span className="font-mono font-bold text-amber-400">
            {doneCount} / {items.length}（{progressPct}%）
          </span>
        </div>
        <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-amber-500 to-teal-400 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Itinerary Cards */}
      <div className="space-y-3">
        {items.length === 0 ? (
          <div className="rounded-2xl bg-[#131720] border border-dashed border-slate-800 py-10 text-center space-y-2">
            <p className="text-sm text-slate-400">這一天還沒有行程</p>
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-1 text-xs font-semibold text-amber-400"
            >
              <Plus className="w-4 h-4" />
              立即新增第一筆行程
            </button>
          </div>
        ) : (
          items.map((item, idx) => {
            const isCurrent = item.id === currentId && !item.done;
            const isNext = item.id === nextId && !item.done && !isCurrent;
            const linkedSpots = extractSpotIds(item);

            return (
              <div
                key={item.id}
                className={`relative rounded-2xl border p-4 transition-all ${
                  item.done
                    ? 'bg-[#0e1118] border-slate-800/50 opacity-55'
                    : isCurrent
                      ? 'bg-[#171c28] border-amber-500/80 shadow-lg shadow-amber-500/10 animate-pulse-glow'
                      : isNext
                        ? 'bg-[#141a24] border-teal-500/60 shadow-md shadow-teal-500/10'
                        : 'bg-[#131720] border-slate-800/90'
                }`}
              >
                {/* Status Badges */}
                {(isCurrent || isNext) && (
                  <div className="flex items-center gap-2 mb-2.5">
                    {isCurrent && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[11px] font-extrabold">
                        <Sparkles className="w-3 h-3" />
                        當前時段
                      </span>
                    )}
                    {isNext && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-teal-500/20 text-teal-300 border border-teal-500/40 text-[11px] font-bold">
                        <ArrowRight className="w-3 h-3" />
                        下一站
                      </span>
                    )}
                  </div>
                )}

                <div className="flex items-start gap-3">
                  {/* Check Button */}
                  <button
                    type="button"
                    onClick={() => toggleItemDone(item.id)}
                    className="mt-0.5 shrink-0 text-slate-400 hover:text-amber-400 active:scale-90 transition"
                    aria-label={item.done ? '取消完成' : '標記完成'}
                  >
                    {item.done ? (
                      <CheckCircle2 className="w-6 h-6 text-emerald-400" />
                    ) : (
                      <Circle className={`w-6 h-6 ${isCurrent ? 'text-amber-400' : 'text-slate-600'}`} />
                    )}
                  </button>

                  {/* Main Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-block font-mono text-xs font-bold px-2 py-0.5 rounded-md ${
                          isCurrent
                            ? 'bg-amber-500/20 text-amber-300'
                            : isNext
                              ? 'bg-teal-500/15 text-teal-300'
                              : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {item.time}
                      </span>

                      {/* Quick Edit / Reorder / Delete */}
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleMoveItem(idx, -1)}
                          disabled={idx === 0}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-slate-200 disabled:opacity-25 active:scale-90"
                          aria-label="上移"
                        >
                          <ChevronUp className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveItem(idx, 1)}
                          disabled={idx === items.length - 1}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-slate-200 disabled:opacity-25 active:scale-90"
                          aria-label="下移"
                        >
                          <ChevronDown className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-amber-300 hover:bg-slate-800 active:scale-90"
                          aria-label="編輯行程"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteItem(item.id, item.title)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 active:scale-90"
                          aria-label="刪除行程"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <h3
                      className={`mt-1.5 text-base font-bold leading-snug ${
                        item.done ? 'line-through text-slate-400' : 'text-slate-100'
                      }`}
                    >
                      {item.title}
                    </h3>

                    {item.note && (
                      <p className="mt-1.5 text-xs text-slate-300/90 leading-relaxed whitespace-pre-line">
                        {item.note}
                      </p>
                    )}

                    {/* Clickable Linked Photo Spot Chips */}
                    {linkedSpots.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {linkedSpots.map((spotId) => {
                          const spot = spotLookup[spotId];
                          const shortLabel = spot
                            ? spot.name.replace(/^機位\s*\d+\s*｜/, '')
                            : '';
                          return (
                            <button
                              key={spotId}
                              type="button"
                              onClick={() => onOpenSpotModal(spotId)}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-xs font-bold active:scale-95 transition"
                            >
                              <Camera className="w-3.5 h-3.5 shrink-0" />
                              <span>機位 {spotId}</span>
                              {shortLabel && (
                                <span className="text-[11px] font-medium text-amber-200/80 max-w-[140px] truncate">
                                  · {shortLabel}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Add / Edit Itinerary Modal */}
      <Modal
        isOpen={Boolean(editingItem)}
        onClose={() => setEditingItem(null)}
        title={editingItem?.mode === 'add' ? `新增 Day ${selectedDay} 行程` : '編輯行程'}
      >
        <form onSubmit={handleSaveForm} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              時間（例：14:30–17:30 或 20:00）
            </label>
            <input
              type="text"
              value={formTime}
              onChange={(e) => setFormTime(e.target.value)}
              placeholder="例如 14:30–17:30"
              className="w-full rounded-xl bg-[#0a0c10] border border-slate-700 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              行程標題 *
            </label>
            <input
              type="text"
              required
              value={formTitle}
              onChange={(e) => setFormTitle(e.target.value)}
              placeholder="例如：唐人街夜景與美食"
              className="w-full rounded-xl bg-[#0a0c10] border border-slate-700 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              備註（輸入「機位 1」–「機位 9」亦會自動連動）
            </label>
            <textarea
              rows={3}
              value={formNote}
              onChange={(e) => setFormNote(e.target.value)}
              placeholder="交通方式、必點菜單、注意事項..."
              className="w-full rounded-xl bg-[#0a0c10] border border-slate-700 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 resize-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              連動攝影機位（可複選）
            </label>
            <div className="flex flex-wrap gap-1.5">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => {
                const active = formSpotIds.includes(num);
                return (
                  <button
                    key={num}
                    type="button"
                    onClick={() => toggleFormSpot(num)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition ${
                      active
                        ? 'bg-amber-500 text-slate-950 border-amber-400'
                        : 'bg-[#0a0c10] text-slate-400 border-slate-700'
                    }`}
                  >
                    機位 {num}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setEditingItem(null)}
              className="flex-1 py-3 rounded-xl bg-slate-800 text-slate-300 font-semibold text-sm active:scale-95"
            >
              取消
            </button>
            <button
              type="submit"
              className="flex-1 py-3 rounded-xl bg-amber-500 text-slate-950 font-bold text-sm active:scale-95"
            >
              儲存行程
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
