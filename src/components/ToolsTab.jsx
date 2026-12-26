import React, { useState, useRef } from 'react';
import {
  ArrowLeftRight,
  Wallet,
  CreditCard,
  Banknote,
  Download,
  Upload,
  ShoppingBag,
  StickyNote,
  Briefcase,
  HelpCircle,
  ChevronDown,
  ChevronUp,
  Plus,
  Trash2,
  CheckCircle2,
  Circle,
  RotateCcw,
  Pencil,
  FileJson,
  Check,
  Camera,
  ImagePlus,
  Maximize2,
  X,
} from 'lucide-react';
import {
  exportExpensesCsv,
  exportJsonBackup,
  generateId,
  compressImageToBase64,
} from '../utils/helpers';
import { Modal } from './Modal';

const MALL_TAGS = [
  '7-Eleven',
  'Terminal 21',
  'Donki',
  'EMSPHERE',
  'Siam',
  'ICONSIAM',
  '伴手禮',
  '其他',
];

const QUICK_THB_AMOUNTS = [50, 100, 200, 500, 1000];

export default function ToolsTab({
  data,
  onUpdateData,
  onImportFullData,
  onResetAllData,
  onPreviewImage,
}) {
  // Converter state
  const [amountInput, setAmountInput] = useState('100');
  const [convertDirection, setConvertDirection] = useState('thbToTwd'); // thbToTwd | twdToThb
  const [rateInput, setRateInput] = useState(String(data.exchangeRate));

  // Expense form state
  const [expItem, setExpItem] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [expMethod, setExpMethod] = useState('cash'); // cash | card

  // Shopping state
  const [selectedMallFilter, setSelectedMallFilter] = useState('全部');
  const [shopModal, setShopModal] = useState(null); // null | { mode, id }
  const [shopForm, setShopForm] = useState({ mall: '7-Eleven', item: '', note: '', image: '' });
  const [shopImageLoading, setShopImageLoading] = useState(false);
  const [uploadingShopItemId, setUploadingShopItemId] = useState(null);
  const shopModalFileRef = useRef(null);

  // Packing state
  const [newPackingItem, setNewPackingItem] = useState('');

  // Tipping & Tax refund accordion
  const [tipCardOpen, setTipCardOpen] = useState(false);

  // Backup import status
  const [importMessage, setImportMessage] = useState('');
  const jsonInputRef = useRef(null);

  // Exchange rate handling
  const handleRateChange = (val) => {
    setRateInput(val);
    const num = parseFloat(val);
    if (!isNaN(num) && num > 0 && num < 20) {
      onUpdateData((prev) => ({ ...prev, exchangeRate: num }));
    }
  };

  const parsedAmount = parseFloat(amountInput) || 0;
  const convertedResult =
    convertDirection === 'thbToTwd'
      ? Math.round(parsedAmount * data.exchangeRate)
      : data.exchangeRate > 0
        ? Math.round(parsedAmount / data.exchangeRate)
        : 0;

  // Expenses calculations
  const cashTotalThb = data.expenses
    .filter((e) => e.method !== 'card')
    .reduce((sum, e) => sum + Number(e.amountThb || 0), 0);
  const cardTotalThb = data.expenses
    .filter((e) => e.method === 'card')
    .reduce((sum, e) => sum + Number(e.amountThb || 0), 0);
  const grandTotalThb = cashTotalThb + cardTotalThb;
  const grandTotalTwd = Math.round(grandTotalThb * data.exchangeRate);

  const handleAddExpense = (e) => {
    e.preventDefault();
    const num = parseFloat(expAmount);
    if (!expItem.trim() || isNaN(num) || num <= 0) return;

    const now = new Date();
    const stamp = `${now.getMonth() + 1}/${now.getDate()} ${String(now.getHours()).padStart(
      2,
      '0'
    )}:${String(now.getMinutes()).padStart(2, '0')}`;

    const entry = {
      id: generateId('exp'),
      item: expItem.trim(),
      amountThb: num,
      method: expMethod,
      createdAt: stamp,
    };

    onUpdateData((prev) => ({ ...prev, expenses: [entry, ...prev.expenses] }));
    setExpItem('');
    setExpAmount('');
  };

  const handleDeleteExpense = (id) => {
    onUpdateData((prev) => ({
      ...prev,
      expenses: prev.expenses.filter((e) => e.id !== id),
    }));
  };

  // Shopping handlers (unchecked items first, checked items automatically sink to bottom)
  const filteredShopping = (
    selectedMallFilter === '全部'
      ? data.shoppingList
      : data.shoppingList.filter((s) => s.mall === selectedMallFilter)
  )
    .map((entry, originalIdx) => ({ entry, originalIdx }))
    .sort((a, b) => {
      if (Boolean(a.entry.done) !== Boolean(b.entry.done)) {
        return a.entry.done ? 1 : -1;
      }
      return a.originalIdx - b.originalIdx;
    })
    .map(({ entry }) => entry);

  const totalShopCount = data.shoppingList.length;
  const doneShopCount = data.shoppingList.filter((s) => s.done).length;
  const filteredDoneShopCount = filteredShopping.filter((s) => s.done).length;

  const openAddShop = () => {
    setShopModal({ mode: 'add' });
    setShopForm({
      mall: selectedMallFilter === '全部' ? '7-Eleven' : selectedMallFilter,
      item: '',
      note: '',
      image: '',
    });
  };

  const openEditShop = (entry) => {
    setShopModal({ mode: 'edit', id: entry.id });
    setShopForm({
      mall: entry.mall || '其他',
      item: entry.item || '',
      note: entry.note || '',
      image: entry.image || '',
    });
  };

  const handleShopModalImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setShopImageLoading(true);
    try {
      const base64 = await compressImageToBase64(file, 800, 0.78);
      setShopForm((f) => ({ ...f, image: base64 }));
    } catch (err) {
      alert(err.message || '圖片壓縮失敗，請換一張圖片再試');
    } finally {
      setShopImageLoading(false);
      e.target.value = '';
    }
  };

  const handleInlineShopImageUpload = async (itemId, e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingShopItemId(itemId);
    try {
      const base64 = await compressImageToBase64(file, 800, 0.78);
      onUpdateData((prev) => ({
        ...prev,
        shoppingList: prev.shoppingList.map((s) =>
          s.id === itemId ? { ...s, image: base64 } : s
        ),
      }));
    } catch (err) {
      alert(err.message || '圖片壓縮失敗，請換一張圖片再試');
    } finally {
      setUploadingShopItemId(null);
      e.target.value = '';
    }
  };

  const handleSaveShop = (e) => {
    e.preventDefault();
    if (!shopForm.item.trim()) return;
    if (shopModal.mode === 'add') {
      onUpdateData((prev) => ({
        ...prev,
        shoppingList: [
          ...prev.shoppingList,
          {
            id: generateId('shop'),
            mall: shopForm.mall,
            item: shopForm.item.trim(),
            note: shopForm.note.trim(),
            image: shopForm.image || '',
            done: false,
          },
        ],
      }));
    } else {
      onUpdateData((prev) => ({
        ...prev,
        shoppingList: prev.shoppingList.map((s) =>
          s.id === shopModal.id
            ? {
                ...s,
                mall: shopForm.mall,
                item: shopForm.item.trim(),
                note: shopForm.note.trim(),
                image: shopForm.image || '',
              }
            : s
        ),
      }));
    }
    setShopModal(null);
  };

  const toggleShopDone = (id) => {
    onUpdateData((prev) => ({
      ...prev,
      shoppingList: prev.shoppingList.map((s) => (s.id === id ? { ...s, done: !s.done } : s)),
    }));
  };

  const deleteShopItem = (id) => {
    onUpdateData((prev) => ({
      ...prev,
      shoppingList: prev.shoppingList.filter((s) => s.id !== id),
    }));
  };

  // Packing handlers
  const handleAddPacking = (e) => {
    e.preventDefault();
    if (!newPackingItem.trim()) return;
    onUpdateData((prev) => ({
      ...prev,
      packingList: [
        ...prev.packingList,
        { id: generateId('pack'), item: newPackingItem.trim(), done: false },
      ],
    }));
    setNewPackingItem('');
  };

  const togglePackingDone = (id) => {
    onUpdateData((prev) => ({
      ...prev,
      packingList: prev.packingList.map((p) => (p.id === id ? { ...p, done: !p.done } : p)),
    }));
  };

  const deletePacking = (id) => {
    onUpdateData((prev) => ({
      ...prev,
      packingList: prev.packingList.filter((p) => p.id !== id),
    }));
  };

  // JSON Backup Import
  const handleImportJson = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const parsed = JSON.parse(evt.target.result);
        onImportFullData(parsed);
        if (parsed.exchangeRate) setRateInput(String(parsed.exchangeRate));
        setImportMessage('JSON 備份已成功還原！');
        setTimeout(() => setImportMessage(''), 3500);
      } catch (err) {
        alert(err.message || '匯入失敗，請確認檔案為正確的 JSON 備份');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const packingDoneCount = data.packingList.filter((p) => p.done).length;

  const scrollToSection = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="space-y-5">
      {/* Quick Jump Pills */}
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1">
        {[
          { id: 'tool-fx', label: '匯率換算' },
          { id: 'tool-expense', label: '簡易記帳' },
          { id: 'tool-shopping', label: '採購清單' },
          { id: 'tool-notes', label: '隨手記' },
          { id: 'tool-packing', label: '行前打包' },
          { id: 'tool-tips', label: '小費退稅' },
          { id: 'tool-backup', label: '備份還原' },
        ].map((sec) => (
          <button
            key={sec.id}
            type="button"
            onClick={() => scrollToSection(sec.id)}
            className="shrink-0 px-3 py-1.5 rounded-full bg-[#131720] border border-slate-800 text-xs font-semibold text-slate-300 hover:border-amber-500/50 hover:text-amber-300 active:scale-95 transition"
          >
            {sec.label}
          </button>
        ))}
      </div>

      {/* 1. THB <-> TWD Quick Converter */}
      <section
        id="tool-fx"
        className="scroll-mt-20 rounded-2xl bg-[#131720] border border-slate-800 p-4 space-y-3.5"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-extrabold text-white flex items-center gap-2">
            <ArrowLeftRight className="w-4 h-4 text-amber-400" />
            泰銖 ↔ 台幣極速換算
          </h2>
          <div className="flex items-center gap-1.5 bg-[#0a0c10] border border-slate-800 rounded-xl px-2.5 py-1">
            <span className="text-[11px] text-slate-400">1 銖 =</span>
            <input
              type="number"
              step="0.01"
              min="0.01"
              value={rateInput}
              onChange={(e) => handleRateChange(e.target.value)}
              className="w-14 bg-transparent text-right font-mono text-xs font-bold text-amber-400 focus:outline-none"
              aria-label="泰銖對台幣匯率"
            />
            <span className="text-[11px] text-slate-400">台幣</span>
          </div>
        </div>

        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
          <div className="rounded-xl bg-[#0a0c10] border border-slate-700 p-3">
            <div className="text-[11px] font-semibold text-slate-400 mb-1">
              {convertDirection === 'thbToTwd' ? '輸入泰銖 (THB)' : '輸入台幣 (TWD)'}
            </div>
            <input
              type="number"
              inputMode="decimal"
              value={amountInput}
              onChange={(e) => setAmountInput(e.target.value)}
              placeholder="0"
              className="w-full bg-transparent text-2xl font-black font-mono text-white focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() =>
              setConvertDirection((d) => (d === 'thbToTwd' ? 'twdToThb' : 'thbToTwd'))
            }
            className="p-2.5 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 active:rotate-180 transition"
            aria-label="切換換算方向"
          >
            <ArrowLeftRight className="w-4 h-4" />
          </button>

          <div className="rounded-xl bg-amber-500/10 border border-amber-500/35 p-3">
            <div className="text-[11px] font-semibold text-amber-300/80 mb-1">
              {convertDirection === 'thbToTwd' ? '約當台幣 (TWD)' : '約當泰銖 (THB)'}
            </div>
            <div className="text-2xl font-black font-mono text-amber-400 truncate">
              {convertedResult.toLocaleString()}
            </div>
          </div>
        </div>

        {/* Quick THB Chips */}
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
          {QUICK_THB_AMOUNTS.map((val) => (
            <button
              key={val}
              type="button"
              onClick={() => {
                setConvertDirection('thbToTwd');
                setAmountInput(String(val));
              }}
              className="flex-1 py-1.5 px-2 rounded-lg bg-[#0a0c10] border border-slate-800 text-xs font-mono font-bold text-slate-300 hover:border-amber-500/50 active:scale-95"
            >
              ฿{val}
            </button>
          ))}
        </div>
      </section>

      {/* 2. Simple Expense Tracker */}
      <section
        id="tool-expense"
        className="scroll-mt-20 rounded-2xl bg-[#131720] border border-slate-800 p-4 space-y-3.5"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-extrabold text-white flex items-center gap-2">
            <Wallet className="w-4 h-4 text-teal-400" />
            簡易記帳
          </h2>
          <button
            type="button"
            disabled={data.expenses.length === 0}
            onClick={() => exportExpensesCsv(data.expenses, data.exchangeRate)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-teal-300 text-xs font-bold active:scale-95"
          >
            <Download className="w-3.5 h-3.5" />
            匯出 CSV
          </button>
        </div>

        {/* Summary Dashboard */}
        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-xl bg-[#0a0c10] border border-slate-800 p-2.5 text-center">
            <div className="text-[10px] text-slate-400 flex items-center justify-center gap-1">
              <Banknote className="w-3 h-3 text-emerald-400" />
              現金總計
            </div>
            <div className="text-sm font-extrabold font-mono text-emerald-300 mt-0.5">
              ฿{cashTotalThb.toLocaleString()}
            </div>
            <div className="text-[10px] font-mono text-slate-500">
              ≈ NT${Math.round(cashTotalThb * data.exchangeRate).toLocaleString()}
            </div>
          </div>

          <div className="rounded-xl bg-[#0a0c10] border border-slate-800 p-2.5 text-center">
            <div className="text-[10px] text-slate-400 flex items-center justify-center gap-1">
              <CreditCard className="w-3 h-3 text-sky-400" />
              刷卡總計
            </div>
            <div className="text-sm font-extrabold font-mono text-sky-300 mt-0.5">
              ฿{cardTotalThb.toLocaleString()}
            </div>
            <div className="text-[10px] font-mono text-slate-500">
              ≈ NT${Math.round(cardTotalThb * data.exchangeRate).toLocaleString()}
            </div>
          </div>

          <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 p-2.5 text-center">
            <div className="text-[10px] text-amber-300 font-semibold">總花費</div>
            <div className="text-sm font-extrabold font-mono text-amber-400 mt-0.5">
              ฿{grandTotalThb.toLocaleString()}
            </div>
            <div className="text-[10px] font-mono text-amber-200/80">
              ≈ NT${grandTotalTwd.toLocaleString()}
            </div>
          </div>
        </div>

        {/* Add Expense Form */}
        <form onSubmit={handleAddExpense} className="space-y-2.5">
          <div className="grid grid-cols-[1fr_105px] gap-2">
            <input
              type="text"
              value={expItem}
              onChange={(e) => setExpItem(e.target.value)}
              placeholder="品項（例：牛肉麵、Grab）"
              className="rounded-xl bg-[#0a0c10] border border-slate-700 px-3 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
            />
            <input
              type="number"
              inputMode="decimal"
              min="1"
              value={expAmount}
              onChange={(e) => setExpAmount(e.target.value)}
              placeholder="泰銖 ฿"
              className="rounded-xl bg-[#0a0c10] border border-slate-700 px-3 py-2.5 text-sm font-mono text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
            />
          </div>

          <div className="flex gap-2">
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#0a0c10] border border-slate-800 flex-1">
              <button
                type="button"
                onClick={() => setExpMethod('cash')}
                className={`py-1.5 rounded-lg text-xs font-bold transition ${
                  expMethod === 'cash'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-400'
                }`}
              >
                現金
              </button>
              <button
                type="button"
                onClick={() => setExpMethod('card')}
                className={`py-1.5 rounded-lg text-xs font-bold transition ${
                  expMethod === 'card'
                    ? 'bg-sky-500 text-slate-950'
                    : 'text-slate-400'
                }`}
              >
                刷卡
              </button>
            </div>

            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-amber-500 text-slate-950 font-extrabold text-xs inline-flex items-center gap-1 active:scale-95"
            >
              <Plus className="w-4 h-4" />
              記一筆
            </button>
          </div>
        </form>

        {/* Expense List */}
        {data.expenses.length > 0 && (
          <div className="space-y-1.5 max-h-56 overflow-y-auto pt-1">
            {data.expenses.map((exp) => (
              <div
                key={exp.id}
                className="flex items-center justify-between gap-2 rounded-xl bg-[#0a0c10] border border-slate-800/80 px-3 py-2"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                        exp.method === 'card'
                          ? 'bg-sky-500/20 text-sky-300'
                          : 'bg-emerald-500/20 text-emerald-300'
                      }`}
                    >
                      {exp.method === 'card' ? '刷卡' : '現金'}
                    </span>
                    <span className="text-sm font-semibold text-slate-100 truncate">
                      {exp.item}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5">{exp.createdAt}</div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-sm font-extrabold font-mono text-amber-400">
                    ฿{Number(exp.amountThb).toLocaleString()}
                  </div>
                  <div className="text-[10px] font-mono text-slate-500">
                    ≈ NT${Math.round(Number(exp.amountThb) * data.exchangeRate).toLocaleString()}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteExpense(exp.id)}
                  className="p-1.5 text-slate-500 hover:text-rose-400"
                  aria-label="刪除記帳"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 3. Department Stores & Souvenir Shopping List (incl. 7-Eleven) */}
      <section
        id="tool-shopping"
        className="scroll-mt-20 rounded-2xl bg-[#131720] border border-slate-800 p-4 space-y-3"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold text-white flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-amber-400 shrink-0" />
              百貨必逛 ＆ 伴手禮採購清單
            </h2>
            <p className="text-xs text-slate-400 mt-1 flex items-center gap-2">
              <span>
                已買{' '}
                <strong className="font-mono text-emerald-400">
                  {selectedMallFilter === '全部' ? doneShopCount : filteredDoneShopCount}
                </strong>{' '}
                /{' '}
                <strong className="font-mono text-slate-200">
                  總共 {selectedMallFilter === '全部' ? totalShopCount : filteredShopping.length} 項
                </strong>
              </span>
              {selectedMallFilter !== '全部' && (
                <span className="text-[11px] text-slate-500">
                  （全部 {doneShopCount}/{totalShopCount}）
                </span>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={openAddShop}
            className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-500 text-slate-950 text-xs font-extrabold active:scale-95"
          >
            <Plus className="w-3.5 h-3.5" />
            新增
          </button>
        </div>

        {/* Purchase Progress Bar */}
        <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-amber-500 to-emerald-400 transition-all duration-300"
            style={{
              width: `${
                (selectedMallFilter === '全部' ? totalShopCount : filteredShopping.length) > 0
                  ? Math.round(
                      ((selectedMallFilter === '全部' ? doneShopCount : filteredDoneShopCount) /
                        (selectedMallFilter === '全部' ? totalShopCount : filteredShopping.length)) *
                        100
                    )
                  : 0
              }%`,
            }}
          />
        </div>

        {/* Mall Filter Chips */}
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {['全部', ...MALL_TAGS].map((tag) => {
            const active = selectedMallFilter === tag;
            const count =
              tag === '全部'
                ? totalShopCount
                : data.shoppingList.filter((s) => s.mall === tag).length;
            return (
              <button
                key={tag}
                type="button"
                onClick={() => setSelectedMallFilter(tag)}
                className={`shrink-0 px-2.5 py-1.5 rounded-lg text-xs font-bold border transition ${
                  active
                    ? 'bg-amber-500 text-slate-950 border-amber-400'
                    : 'bg-[#0a0c10] text-slate-400 border-slate-800'
                }`}
              >
                {tag}
                {count > 0 && (
                  <span
                    className={`ml-1 font-mono text-[10px] ${
                      active ? 'text-slate-950/75' : 'text-slate-500'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Shopping Items (Unbought on top, Bought grayed & moved to bottom) */}
        <div className="space-y-2.5">
          {filteredShopping.length === 0 ? (
            <p className="text-center text-xs text-slate-500 py-5">
              此分類尚無採購項目，點右上角「新增」加入商品並附上包裝參考圖
            </p>
          ) : (
            filteredShopping.map((entry) => {
              const inlineInputId = `shop-img-${entry.id}`;
              return (
                <div
                  key={entry.id}
                  className={`rounded-xl border p-3 flex items-start gap-3 transition-all ${
                    entry.done
                      ? 'bg-[#0b0d12] border-slate-800/40 opacity-50 grayscale-[45%]'
                      : 'bg-[#0a0c10] border-slate-800'
                  }`}
                >
                  {/* Prominent Left Purchased Checkbox */}
                  <button
                    type="button"
                    onClick={() => toggleShopDone(entry.id)}
                    className={`mt-0.5 shrink-0 w-7 h-7 rounded-lg border-2 flex items-center justify-center transition active:scale-90 ${
                      entry.done
                        ? 'bg-emerald-500 border-emerald-400 text-slate-950 shadow-sm shadow-emerald-500/30'
                        : 'bg-[#131720] border-amber-500/70 text-transparent hover:border-amber-400'
                    }`}
                    aria-label={entry.done ? '取消已購買' : '標記已購買'}
                    title={entry.done ? '已購買（點擊取消）' : '點擊打勾標記已購買'}
                  >
                    <Check className="w-4 h-4 stroke-[3]" />
                  </button>

                  {/* Product Thumbnail (Click to Fullscreen Zoom) */}
                  {entry.image ? (
                    <button
                      type="button"
                      onClick={() =>
                        onPreviewImage?.(entry.image, `${entry.mall} · ${entry.item}`)
                      }
                      className="relative shrink-0 w-16 h-16 rounded-xl overflow-hidden border border-slate-700 bg-black group active:scale-95 transition"
                      aria-label={`放大檢視 ${entry.item} 圖片`}
                    >
                      <img
                        src={entry.image}
                        alt={entry.item}
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute bottom-1 right-1 p-0.5 rounded bg-black/70 text-white">
                        <Maximize2 className="w-3 h-3" />
                      </span>
                    </button>
                  ) : (
                    <label
                      htmlFor={inlineInputId}
                      className="shrink-0 w-16 h-16 rounded-xl border border-dashed border-slate-700 bg-[#131720]/70 hover:border-amber-500/60 flex flex-col items-center justify-center gap-0.5 text-slate-500 hover:text-amber-300 cursor-pointer active:scale-95 transition"
                      title="上傳商品參考圖"
                    >
                      <ImagePlus className="w-4 h-4" />
                      <span className="text-[10px] font-semibold">
                        {uploadingShopItemId === entry.id ? '處理中' : '加圖片'}
                      </span>
                    </label>
                  )}
                  <input
                    id={inlineInputId}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleInlineShopImageUpload(entry.id, e)}
                  />

                  {/* Item Details */}
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 mb-1">
                      <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 text-[10px] font-bold">
                        {entry.mall}
                      </span>
                      {entry.done && (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">
                          已購買
                        </span>
                      )}
                    </div>
                    <div
                      className={`text-sm font-bold leading-snug break-words ${
                        entry.done ? 'line-through text-slate-400' : 'text-slate-100'
                      }`}
                    >
                      {entry.item}
                    </div>
                    {entry.note && (
                      <p
                        className={`text-xs mt-0.5 leading-relaxed ${
                          entry.done ? 'line-through text-slate-500' : 'text-slate-400'
                        }`}
                      >
                        {entry.note}
                      </p>
                    )}
                  </div>

                  {/* Edit / Delete */}
                  <div className="flex flex-col items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditShop(entry)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-amber-300 hover:bg-slate-800/80"
                      aria-label="編輯"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteShopItem(entry.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800/80"
                      aria-label="刪除"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* 4. Scratchpad (Auto-save memo) */}
      <section
        id="tool-notes"
        className="scroll-mt-20 rounded-2xl bg-[#131720] border border-slate-800 p-4 space-y-2.5"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-extrabold text-white flex items-center gap-2">
            <StickyNote className="w-4 h-4 text-teal-400" />
            隨手記／極簡備忘錄
          </h2>
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400">
            <Check className="w-3 h-3" />
            輸入即自動存檔
          </span>
        </div>
        <textarea
          rows={4}
          value={data.scratchpad}
          onChange={(e) =>
            onUpdateData((prev) => ({ ...prev, scratchpad: e.target.value }))
          }
          placeholder="隨手記下班機登機門、訂位代號、房號、想買的東西或靈感..."
          className="w-full rounded-xl bg-[#0a0c10] border border-slate-700 p-3 text-sm text-slate-100 placeholder-slate-500 leading-relaxed focus:outline-none focus:border-amber-500 resize-y"
        />
      </section>

      {/* 5. Pre-trip Packing List */}
      <section
        id="tool-packing"
        className="scroll-mt-20 rounded-2xl bg-[#131720] border border-slate-800 p-4 space-y-3"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-extrabold text-white flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-amber-400" />
            行前打包清單
          </h2>
          <span className="text-xs font-mono font-bold text-amber-400">
            {packingDoneCount} / {data.packingList.length}
          </span>
        </div>

        <form onSubmit={handleAddPacking} className="flex gap-2">
          <input
            type="text"
            value={newPackingItem}
            onChange={(e) => setNewPackingItem(e.target.value)}
            placeholder="新增打包物品..."
            className="flex-1 rounded-xl bg-[#0a0c10] border border-slate-700 px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
          />
          <button
            type="submit"
            className="px-3.5 py-2 rounded-xl bg-amber-500 text-slate-950 font-extrabold text-xs active:scale-95"
          >
            新增
          </button>
        </form>

        <div className="space-y-1.5">
          {data.packingList.map((p) => (
            <div
              key={p.id}
              className={`flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 border transition ${
                p.done
                  ? 'bg-[#0a0c10]/50 border-slate-800/50 opacity-55'
                  : 'bg-[#0a0c10] border-slate-800'
              }`}
            >
              <button
                type="button"
                onClick={() => togglePackingDone(p.id)}
                className="flex items-center gap-2.5 flex-1 text-left min-w-0"
              >
                {p.done ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                ) : (
                  <Circle className="w-5 h-5 text-slate-600 shrink-0" />
                )}
                <span
                  className={`text-sm ${
                    p.done ? 'line-through text-slate-400' : 'text-slate-100'
                  }`}
                >
                  {p.item}
                </span>
              </button>
              <button
                type="button"
                onClick={() => deletePacking(p.id)}
                className="p-1 text-slate-500 hover:text-rose-400 shrink-0"
                aria-label="刪除打包項目"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* 6. Tipping & Tax Refund Collapsible Card */}
      <section
        id="tool-tips"
        className="scroll-mt-20 rounded-2xl bg-[#131720] border border-slate-800 overflow-hidden"
      >
        <button
          type="button"
          onClick={() => setTipCardOpen((o) => !o)}
          className="w-full px-4 py-4 flex items-center justify-between text-left active:bg-slate-800/40 transition"
        >
          <div className="flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-amber-400" />
            <span className="text-base font-extrabold text-white">小費 ＆ 退稅速查卡</span>
          </div>
          {tipCardOpen ? (
            <ChevronUp className="w-5 h-5 text-slate-400" />
          ) : (
            <ChevronDown className="w-5 h-5 text-slate-400" />
          )}
        </button>

        {tipCardOpen && (
          <div className="px-4 pb-4 pt-1 border-t border-slate-800/80 space-y-3 text-xs leading-relaxed">
            <div className="rounded-xl bg-[#0a0c10] border border-slate-800 p-3 space-y-1.5">
              <div className="font-bold text-amber-400 text-sm">泰國給小費指南</div>
              <ul className="space-y-1 text-slate-200 list-disc list-inside">
                <li>
                  <strong>按摩店：</strong>每 1 小時給 <span className="text-amber-300 font-bold">50–100 銖</span> 紙鈔（2 小時給 100–200 銖）。
                </li>
                <li>
                  <strong>飯店房務：</strong>每日床頭放 <span className="text-amber-300 font-bold">20 銖紙鈔</span>，切記<span className="text-rose-300 font-bold">不要給硬幣</span>（泰國習俗硬幣是給乞丐）。
                </li>
                <li>
                  <strong>行李員／司機：</strong>提行李約 20 銖紙鈔；Grab / Bolt 視服務可給可不給。
                </li>
              </ul>
            </div>

            <div className="rounded-xl bg-[#0a0c10] border border-slate-800 p-3 space-y-1.5">
              <div className="font-bold text-teal-400 text-sm">泰國退稅 (VAT Refund)</div>
              <ul className="space-y-1 text-slate-200 list-disc list-inside">
                <li>
                  看到 <strong>VAT REFUND FOR TOURISTS</strong> 標誌的百貨／店家（如 Terminal 21、EMSPHERE、Siam、ICONSIAM、Donki）。
                </li>
                <li>
                  同一天、同一店家消費滿 <span className="text-teal-300 font-bold">2,000 銖</span>，結帳時出示<span className="text-amber-300 font-bold">護照</span>填寫黃色退稅單（P.P.10）。
                </li>
                <li>
                  回程在 BKK 機場辦理<strong>登機報到前</strong>，先到海關退稅櫃檯蓋章，過安檢後再到 VAT Refund 領現金或退信用卡。
                </li>
              </ul>
            </div>
          </div>
        )}
      </section>

      {/* 7. JSON Backup & Restore */}
      <section
        id="tool-backup"
        className="scroll-mt-20 rounded-2xl bg-[#131720] border border-slate-800 p-4 space-y-3"
      >
        <div>
          <h2 className="text-base font-extrabold text-white flex items-center gap-2">
            <FileJson className="w-4 h-4 text-amber-400" />
            JSON 完整備份與還原
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            包含所有行程、機位參考圖、美食按摩、記帳、清單與備忘錄
          </p>
        </div>

        {importMessage && (
          <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/40 px-3 py-2 text-xs font-bold text-emerald-300">
            {importMessage}
          </div>
        )}

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => exportJsonBackup(data)}
            className="inline-flex items-center justify-center gap-1.5 py-3 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs active:scale-95 transition"
          >
            <Download className="w-4 h-4" />
            匯出 JSON 備份
          </button>

          <button
            type="button"
            onClick={() => jsonInputRef.current?.click()}
            className="inline-flex items-center justify-center gap-1.5 py-3 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 font-bold text-xs active:scale-95 transition"
          >
            <Upload className="w-4 h-4 text-teal-400" />
            匯入還原 JSON
          </button>
          <input
            ref={jsonInputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={handleImportJson}
          />
        </div>

        <button
          type="button"
          onClick={() => {
            if (window.confirm('確定要清除本機修改並重設回 initialData.json 的預設資料嗎？建議先匯出備份！')) {
              onResetAllData();
              setRateInput('0.95');
            }
          }}
          className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-300 text-xs font-semibold active:scale-95"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          重設回預設資料
        </button>
      </section>

      {/* Add / Edit Shopping Modal */}
      <Modal
        isOpen={Boolean(shopModal)}
        onClose={() => setShopModal(null)}
        title={shopModal?.mode === 'add' ? '新增採購項目' : '編輯採購項目'}
      >
        <form onSubmit={handleSaveShop} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">商場分類</label>
            <div className="flex flex-wrap gap-1.5">
              {MALL_TAGS.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setShopForm((f) => ({ ...f, mall: tag }))}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border ${
                    shopForm.mall === tag
                      ? 'bg-amber-500 text-slate-950 border-amber-400'
                      : 'bg-[#0a0c10] text-slate-400 border-slate-700'
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">品牌／樓層／品項 *</label>
            <input
              type="text"
              required
              value={shopForm.item}
              onChange={(e) => setShopForm((f) => ({ ...f, item: e.target.value }))}
              placeholder="例：G 樓 手標泰奶鐵罐 / Gentlewoman 托特包"
              className="w-full rounded-xl bg-[#0a0c10] border border-slate-700 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">備註</label>
            <input
              type="text"
              value={shopForm.note}
              onChange={(e) => setShopForm((f) => ({ ...f, note: e.target.value }))}
              placeholder="價格、數量、樓層位置..."
              className="w-full rounded-xl bg-[#0a0c10] border border-slate-700 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500"
            />
          </div>

          {/* Product Reference Image Upload */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-300">
              商品包裝參考圖（自動壓縮至 800px 內離線保存）
            </label>
            {shopForm.image ? (
              <div className="relative rounded-xl overflow-hidden border border-slate-700 bg-black">
                <img
                  src={shopForm.image}
                  alt="商品預覽"
                  className="w-full max-h-48 object-contain"
                />
                <div className="absolute top-2 right-2 flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => shopModalFileRef.current?.click()}
                    className="px-2.5 py-1.5 rounded-lg bg-black/80 text-amber-300 text-xs font-bold backdrop-blur-sm"
                  >
                    更換圖片
                  </button>
                  <button
                    type="button"
                    onClick={() => setShopForm((f) => ({ ...f, image: '' }))}
                    className="p-1.5 rounded-lg bg-rose-600/90 text-white"
                    aria-label="移除圖片"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                disabled={shopImageLoading}
                onClick={() => shopModalFileRef.current?.click()}
                className="w-full py-4 rounded-xl border border-dashed border-slate-700 bg-[#0a0c10] hover:border-amber-500/60 text-slate-300 text-xs font-bold flex items-center justify-center gap-2 active:scale-[0.98] transition"
              >
                <Camera className="w-4 h-4 text-amber-400" />
                {shopImageLoading ? '圖片壓縮中...' : '從相簿選擇／拍攝商品參考圖'}
              </button>
            )}
            <input
              ref={shopModalFileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleShopModalImageUpload}
            />
          </div>

          <div className="flex gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setShopModal(null)}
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
