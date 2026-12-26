import React, { useState, useEffect } from 'react';
import {
  Utensils,
  Sparkles,
  Languages,
  MapPin,
  Plus,
  Pencil,
  Trash2,
  CheckCircle2,
  Circle,
  Clock,
  Banknote,
  ExternalLink,
  Maximize2,
  X,
  Sun,
  Moon,
} from 'lucide-react';
import { buildGoogleMapsUrl, generateId } from '../utils/helpers';
import { Modal } from './Modal';

export default function FoodMassageTab({
  foodList,
  massageList,
  thaiCards,
  onUpdateFoodList,
  onUpdateMassageList,
}) {
  const [subTab, setSubTab] = useState('food'); // food | massage | thai

  // Food modal state
  const [foodModal, setFoodModal] = useState(null); // null | { mode, id }
  const [foodForm, setFoodForm] = useState({ name: '', area: '', mapsQuery: '', note: '' });

  // Massage modal state
  const [massageModal, setMassageModal] = useState(null);
  const [massageForm, setMassageForm] = useState({
    name: '',
    area: '',
    price: '',
    hours: '',
    mapsQuery: '',
    note: '',
  });

  // Fullscreen Thai Card state
  const [activeThaiCardIndex, setActiveThaiCardIndex] = useState(null);
  const [brightMode, setBrightMode] = useState(true); // bright white bg is super legible to street vendors

  useEffect(() => {
    if (activeThaiCardIndex === null) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') setActiveThaiCardIndex(null);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [activeThaiCardIndex]);

  // Food handlers
  const openAddFood = () => {
    setFoodModal({ mode: 'add' });
    setFoodForm({ name: '', area: '', mapsQuery: '', note: '' });
  };

  const openEditFood = (item) => {
    setFoodModal({ mode: 'edit', id: item.id });
    setFoodForm({
      name: item.name || '',
      area: item.area || '',
      mapsQuery: item.mapsQuery || '',
      note: item.note || '',
    });
  };

  const handleSaveFood = (e) => {
    e.preventDefault();
    if (!foodForm.name.trim()) return;
    if (foodModal.mode === 'add') {
      onUpdateFoodList((prev) => [
        ...prev,
        {
          id: generateId('food'),
          name: foodForm.name.trim(),
          area: foodForm.area.trim() || '曼谷',
          mapsQuery: foodForm.mapsQuery.trim() || `${foodForm.name.trim()} Bangkok`,
          note: foodForm.note.trim(),
          done: false,
        },
      ]);
    } else {
      onUpdateFoodList((prev) =>
        prev.map((f) =>
          f.id === foodModal.id
            ? {
                ...f,
                name: foodForm.name.trim(),
                area: foodForm.area.trim() || '曼谷',
                mapsQuery: foodForm.mapsQuery.trim() || `${foodForm.name.trim()} Bangkok`,
                note: foodForm.note.trim(),
              }
            : f
        )
      );
    }
    setFoodModal(null);
  };

  const toggleFoodDone = (id) => {
    onUpdateFoodList((prev) => prev.map((f) => (f.id === id ? { ...f, done: !f.done } : f)));
  };

  const deleteFood = (id, name) => {
    if (!window.confirm(`確定刪除美食「${name}」嗎？`)) return;
    onUpdateFoodList((prev) => prev.filter((f) => f.id !== id));
  };

  // Massage handlers
  const openAddMassage = () => {
    setMassageModal({ mode: 'add' });
    setMassageForm({ name: '', area: '', price: '', hours: '', mapsQuery: '', note: '' });
  };

  const openEditMassage = (item) => {
    setMassageModal({ mode: 'edit', id: item.id });
    setMassageForm({
      name: item.name || '',
      area: item.area || '',
      price: item.price || '',
      hours: item.hours || '',
      mapsQuery: item.mapsQuery || '',
      note: item.note || '',
    });
  };

  const handleSaveMassage = (e) => {
    e.preventDefault();
    if (!massageForm.name.trim()) return;
    const payload = {
      name: massageForm.name.trim(),
      area: massageForm.area.trim() || '待補充',
      price: massageForm.price.trim() || '待補充',
      hours: massageForm.hours.trim() || '待補充',
      mapsQuery: massageForm.mapsQuery.trim() || `${massageForm.name.trim()} Bangkok`,
      note: massageForm.note.trim(),
    };
    if (massageModal.mode === 'add') {
      onUpdateMassageList((prev) => [...prev, { id: generateId('massage'), ...payload }]);
    } else {
      onUpdateMassageList((prev) =>
        prev.map((m) => (m.id === massageModal.id ? { ...m, ...payload } : m))
      );
    }
    setMassageModal(null);
  };

  const deleteMassage = (id, name) => {
    if (!window.confirm(`確定刪除按摩店「${name}」嗎？`)) return;
    onUpdateMassageList((prev) => prev.filter((m) => m.id !== id));
  };

  const activeThaiCard = activeThaiCardIndex !== null ? thaiCards[activeThaiCardIndex] : null;

  return (
    <div className="space-y-4">
      {/* Top 3 Sub-Tabs */}
      <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-[#131720] border border-slate-800">
        {[
          { key: 'food', label: '口袋美食', icon: Utensils },
          { key: 'massage', label: '按摩清單', icon: Sparkles },
          { key: 'thai', label: '泰文點餐卡', icon: Languages },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setSubTab(tab.key)}
              className={`flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl text-xs font-bold transition active:scale-95 ${
                active
                  ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Sub-Tab 1: Food List */}
      {subTab === 'food' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <div>
              <h2 className="text-base font-extrabold text-white">口袋美食清單</h2>
              <p className="text-xs text-slate-400">
                已品嚐 {foodList.filter((f) => f.done).length} / {foodList.length}
              </p>
            </div>
            <button
              type="button"
              onClick={openAddFood}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 text-slate-950 font-bold text-xs active:scale-95"
            >
              <Plus className="w-4 h-4" />
              新增美食
            </button>
          </div>

          {foodList.map((item) => (
            <div
              key={item.id}
              className={`rounded-2xl border p-4 transition ${
                item.done
                  ? 'bg-[#0e1118] border-slate-800/60 opacity-60'
                  : 'bg-[#131720] border-slate-800'
              }`}
            >
              <div className="flex items-start gap-3">
                <button
                  type="button"
                  onClick={() => toggleFoodDone(item.id)}
                  className="mt-0.5 shrink-0 active:scale-90"
                  aria-label="標記已吃"
                >
                  {item.done ? (
                    <CheckCircle2 className="w-6 h-6 text-emerald-400" />
                  ) : (
                    <Circle className="w-6 h-6 text-slate-600" />
                  )}
                </button>

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="inline-block px-2 py-0.5 rounded-md bg-teal-500/15 text-teal-300 text-[11px] font-semibold mb-1">
                        {item.area}
                      </span>
                      <h3
                        className={`text-base font-bold leading-snug ${
                          item.done ? 'line-through text-slate-400' : 'text-white'
                        }`}
                      >
                        {item.name}
                      </h3>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditFood(item)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-amber-300 hover:bg-slate-800"
                        aria-label="編輯"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteFood(item.id, item.name)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800"
                        aria-label="刪除"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {item.note && (
                    <p className="mt-1.5 text-xs text-slate-300 leading-relaxed">{item.note}</p>
                  )}

                  <div className="mt-3">
                    <a
                      href={buildGoogleMapsUrl(item.mapsQuery || item.name)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs font-bold active:scale-95 transition"
                    >
                      <MapPin className="w-3.5 h-3.5" />
                      開啟 Google Maps
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Sub-Tab 2: Massage List */}
      {subTab === 'massage' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <div>
              <h2 className="text-base font-extrabold text-white">按摩口袋清單</h2>
              <p className="text-xs text-slate-400">可自由新增、編輯、刪除口袋店家</p>
            </div>
            <button
              type="button"
              onClick={openAddMassage}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 text-slate-950 font-bold text-xs active:scale-95"
            >
              <Plus className="w-4 h-4" />
              新增店家
            </button>
          </div>

          {massageList.length === 0 ? (
            <div className="rounded-2xl bg-[#131720] border border-dashed border-slate-800 py-10 text-center space-y-2">
              <p className="text-sm text-slate-400">尚未加入任何按摩店家</p>
              <button
                type="button"
                onClick={openAddMassage}
                className="text-xs font-bold text-amber-400"
              >
                + 新增第一間按摩店
              </button>
            </div>
          ) : (
            massageList.map((m) => (
              <div
                key={m.id}
                className="rounded-2xl bg-[#131720] border border-slate-800 p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="inline-block px-2 py-0.5 rounded-md bg-purple-500/15 text-purple-300 text-[11px] font-semibold mb-1">
                      {m.area}
                    </span>
                    <h3 className="text-base font-bold text-white">{m.name}</h3>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditMassage(m)}
                      className="p-2 rounded-lg text-slate-400 hover:text-amber-300 hover:bg-slate-800"
                      aria-label="編輯按摩店"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteMassage(m.id, m.name)}
                      className="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800"
                      aria-label="刪除按摩店"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-xl bg-[#0a0c10] border border-slate-800/80 px-3 py-2">
                    <div className="flex items-center gap-1 text-[10px] text-slate-400">
                      <Banknote className="w-3 h-3 text-amber-400" />
                      價位參考
                    </div>
                    <div className="text-xs font-semibold text-slate-200 mt-0.5">{m.price}</div>
                  </div>
                  <div className="rounded-xl bg-[#0a0c10] border border-slate-800/80 px-3 py-2">
                    <div className="flex items-center gap-1 text-[10px] text-slate-400">
                      <Clock className="w-3 h-3 text-teal-400" />
                      營業時間
                    </div>
                    <div className="text-xs font-semibold text-slate-200 mt-0.5">{m.hours}</div>
                  </div>
                </div>

                {m.note && (
                  <p className="text-xs text-slate-300 leading-relaxed bg-[#0a0c10]/60 rounded-xl px-3 py-2">
                    {m.note}
                  </p>
                )}

                <a
                  href={buildGoogleMapsUrl(m.mapsQuery || m.name)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs font-bold active:scale-[0.98] transition"
                >
                  <MapPin className="w-3.5 h-3.5" />
                  開啟 Google Maps 定位
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            ))
          )}
        </div>
      )}

      {/* Sub-Tab 3: Thai Ordering Big Cards (Strictly 3 cards) */}
      {subTab === 'thai' && (
        <div className="space-y-3.5">
          <div className="px-1">
            <h2 className="text-base font-extrabold text-white">泰文點餐大字報</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              點擊任一張卡片，立即切換全螢幕特大字體給老闆看
            </p>
          </div>

          {thaiCards.slice(0, 3).map((card, index) => (
            <button
              key={card.id}
              type="button"
              onClick={() => setActiveThaiCardIndex(index)}
              className="w-full text-left rounded-3xl bg-gradient-to-br from-[#171d29] to-[#11151e] border border-amber-500/35 hover:border-amber-400 p-5 shadow-lg active:scale-[0.98] transition group"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="px-3 py-1 rounded-full bg-amber-500 text-slate-950 text-xs font-extrabold">
                  {card.zh}
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-300/90">
                  <Maximize2 className="w-3.5 h-3.5" />
                  全螢幕顯示
                </span>
              </div>

              <div className="text-4xl font-black text-white tracking-wide py-2 leading-tight">
                {card.th}
              </div>

              <div className="mt-2 flex items-center justify-between gap-2 pt-2 border-t border-slate-800/80">
                <span className="text-sm font-mono font-bold text-teal-300">{card.roman}</span>
                {card.note && <span className="text-[11px] text-slate-400 text-right">{card.note}</span>}
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Full-Screen Thai Ordering Display Overlay */}
      {activeThaiCard && (
        <div
          className={`fixed inset-0 z-[80] flex flex-col justify-between p-5 pt-safe pb-safe transition-colors ${
            brightMode ? 'bg-white text-slate-950' : 'bg-[#07090d] text-white'
          }`}
        >
          {/* Top Bar */}
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setBrightMode((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold border ${
                brightMode
                  ? 'bg-slate-100 border-slate-300 text-slate-800'
                  : 'bg-slate-800 border-slate-700 text-amber-300'
              }`}
            >
              {brightMode ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
              {brightMode ? '夜間黑底' : '高對比白底'}
            </button>

            <button
              type="button"
              onClick={() => setActiveThaiCardIndex(null)}
              className={`p-3 rounded-full ${
                brightMode ? 'bg-slate-900 text-white' : 'bg-white/15 text-white'
              } active:scale-95`}
              aria-label="關閉全螢幕大字報"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          {/* Center Giant Thai Text */}
          <div className="flex-1 flex flex-col items-center justify-center text-center px-2 select-none">
            <div
              className={`inline-block px-4 py-1.5 rounded-full text-sm font-extrabold mb-6 ${
                brightMode ? 'bg-amber-400 text-slate-950' : 'bg-amber-500 text-slate-950'
              }`}
            >
              {activeThaiCard.zh}
            </div>

            <div
              className="font-black leading-tight tracking-wide break-words w-full"
              style={{ fontSize: 'clamp(3.2rem, 15vw, 6.2rem)' }}
            >
              {activeThaiCard.th}
            </div>

            <div
              className={`mt-6 text-2xl sm:text-3xl font-mono font-bold ${
                brightMode ? 'text-slate-700' : 'text-teal-300'
              }`}
            >
              {activeThaiCard.roman}
            </div>

            {activeThaiCard.note && (
              <p
                className={`mt-4 text-sm font-medium ${
                  brightMode ? 'text-slate-500' : 'text-slate-400'
                }`}
              >
                適用：{activeThaiCard.note}
              </p>
            )}
          </div>

          {/* Quick Switcher for the 3 Cards */}
          <div className="grid grid-cols-3 gap-2 pt-3">
            {thaiCards.slice(0, 3).map((c, idx) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setActiveThaiCardIndex(idx)}
                className={`py-3 px-2 rounded-2xl text-xs font-extrabold transition ${
                  idx === activeThaiCardIndex
                    ? 'bg-amber-500 text-slate-950 shadow-md'
                    : brightMode
                      ? 'bg-slate-200 text-slate-700'
                      : 'bg-slate-800 text-slate-300'
                }`}
              >
                {c.zh}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Food Add/Edit Modal */}
      <Modal
        isOpen={Boolean(foodModal)}
        onClose={() => setFoodModal(null)}
        title={foodModal?.mode === 'add' ? '新增口袋美食' : '編輯口袋美食'}
      >
        <form onSubmit={handleSaveFood} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">餐廳／小吃名稱 *</label>
            <input
              type="text"
              required
              value={foodForm.name}
              onChange={(e) => setFoodForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="例：朱拉 50 廚房蟹肉滑蛋飯"
              className="w-full rounded-xl bg-[#0a0c10] border border-slate-700 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">區域／天數標籤</label>
            <input
              type="text"
              value={foodForm.area}
              onChange={(e) => setFoodForm((f) => ({ ...f, area: e.target.value }))}
              placeholder="例：Siam (Day 3)"
              className="w-full rounded-xl bg-[#0a0c10] border border-slate-700 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Google Maps 搜尋字或網址</label>
            <input
              type="text"
              value={foodForm.mapsQuery}
              onChange={(e) => setFoodForm((f) => ({ ...f, mapsQuery: e.target.value }))}
              placeholder="貼上 Google Maps 連結或英文店名"
              className="w-full rounded-xl bg-[#0a0c10] border border-slate-700 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">個人備註</label>
            <textarea
              rows={2}
              value={foodForm.note}
              onChange={(e) => setFoodForm((f) => ({ ...f, note: e.target.value }))}
              placeholder="必點菜色、排隊技巧、營業時間..."
              className="w-full rounded-xl bg-[#0a0c10] border border-slate-700 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500 resize-none"
            />
          </div>
          <div className="flex gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setFoodModal(null)}
              className="flex-1 py-3 rounded-xl bg-slate-800 text-slate-300 font-semibold text-sm"
            >
              取消
            </button>
            <button
              type="submit"
              className="flex-1 py-3 rounded-xl bg-amber-500 text-slate-950 font-bold text-sm"
            >
              儲存
            </button>
          </div>
        </form>
      </Modal>

      {/* Massage Add/Edit Modal */}
      <Modal
        isOpen={Boolean(massageModal)}
        onClose={() => setMassageModal(null)}
        title={massageModal?.mode === 'add' ? '新增按摩店家' : '編輯按摩店家'}
      >
        <form onSubmit={handleSaveMassage} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">店名 *</label>
            <input
              type="text"
              required
              value={massageForm.name}
              onChange={(e) => setMassageForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="例：Health Land Asoke"
              className="w-full rounded-xl bg-[#0a0c10] border border-slate-700 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500"
            />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">區域</label>
              <input
                type="text"
                value={massageForm.area}
                onChange={(e) => setMassageForm((f) => ({ ...f, area: e.target.value }))}
                placeholder="例：Asok"
                className="w-full rounded-xl bg-[#0a0c10] border border-slate-700 px-3 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">價位</label>
              <input
                type="text"
                value={massageForm.price}
                onChange={(e) => setMassageForm((f) => ({ ...f, price: e.target.value }))}
                placeholder="例：400 銖 / hr"
                className="w-full rounded-xl bg-[#0a0c10] border border-slate-700 px-3 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">營業時間</label>
            <input
              type="text"
              value={massageForm.hours}
              onChange={(e) => setMassageForm((f) => ({ ...f, hours: e.target.value }))}
              placeholder="例：10:00–23:00"
              className="w-full rounded-xl bg-[#0a0c10] border border-slate-700 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Google Maps 連結或店名</label>
            <input
              type="text"
              value={massageForm.mapsQuery}
              onChange={(e) => setMassageForm((f) => ({ ...f, mapsQuery: e.target.value }))}
              placeholder="貼上 Google Maps 連結或英文關鍵字"
              className="w-full rounded-xl bg-[#0a0c10] border border-slate-700 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">個人備註</label>
            <textarea
              rows={2}
              value={massageForm.note}
              onChange={(e) => setMassageForm((f) => ({ ...f, note: e.target.value }))}
              placeholder="預約方式、推薦按法、小費提醒..."
              className="w-full rounded-xl bg-[#0a0c10] border border-slate-700 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500 resize-none"
            />
          </div>
          <div className="flex gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setMassageModal(null)}
              className="flex-1 py-3 rounded-xl bg-slate-800 text-slate-300 font-semibold text-sm"
            >
              取消
            </button>
            <button
              type="submit"
              className="flex-1 py-3 rounded-xl bg-amber-500 text-slate-950 font-bold text-sm"
            >
              儲存
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
