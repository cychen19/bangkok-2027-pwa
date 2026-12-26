import React, { useState, useEffect } from 'react';
import {
  Hotel,
  Copy,
  Check,
  Phone,
  MapPin,
  TrainFront,
  Ship,
  Plane,
  ExternalLink,
  Maximize2,
  X,
  ArrowRight,
  Navigation,
} from 'lucide-react';
import { buildGoogleMapsUrl, copyToClipboard } from '../utils/helpers';

const MRT_ROUTES = [
  {
    id: 'r1',
    from: 'Sukhumvit',
    to: 'Huai Khwang',
    stops: '4 站',
    line: 'MRT 藍線',
    type: 'mrt',
    note: 'Day 1 匯狂夜市直達',
  },
  {
    id: 'r2',
    from: 'Sukhumvit',
    to: 'Sanam Chai',
    stops: '9 站',
    line: 'MRT 藍線',
    type: 'mrt',
    note: 'Day 4 泰興利／臥佛寺／黎明寺對岸',
  },
  {
    id: 'r3',
    from: 'Sanam Chai',
    to: 'Bang Phai',
    stops: '續搭 3 站',
    line: 'MRT 藍線',
    type: 'mrt',
    note: 'Day 4 1 號出口步行 10–15 分至水門寺',
  },
  {
    id: 'r4',
    from: 'Tha Tian Pier',
    to: '黎明寺（鄭王廟）',
    stops: '5 銖渡輪',
    line: '昭披耶河橫渡船',
    type: 'ferry',
    note: 'Day 4 過河對岸拍機位 3 藍調與機位 6 紅招牌巷口',
  },
];

export default function TransitTab({ tripInfo }) {
  const { hotel, flights } = tripInfo;
  const [copiedKey, setCopiedKey] = useState('');
  const [driverViewOpen, setDriverViewOpen] = useState(false);

  useEffect(() => {
    if (!driverViewOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') setDriverViewOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [driverViewOpen]);

  const handleCopy = async (text, key) => {
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(''), 2000);
    }
  };

  return (
    <div className="space-y-5">
      {/* Pinned Top Card: Sib Kao Hotel Return Lifeline Card */}
      <section className="rounded-3xl bg-gradient-to-br from-[#1d1912] via-[#151822] to-[#11151d] border-2 border-amber-500/70 p-5 shadow-xl shadow-amber-500/10 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2">
            <span className="p-2 rounded-xl bg-amber-500 text-slate-950">
              <Hotel className="w-4 h-4" />
            </span>
            <div>
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-400">
                置頂 · 回程救命卡
              </span>
              <h2 className="text-base font-extrabold text-white leading-tight">
                {hotel.name} 飯店
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setDriverViewOpen(true)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-300 text-xs font-bold active:scale-95"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            給司機看
          </button>
        </div>

        {/* Big Thai Hotel Name + Landmark */}
        <div className="rounded-2xl bg-[#0a0c10]/90 border border-amber-500/30 p-4 text-center space-y-1.5">
          <div className="text-3xl sm:text-4xl font-black text-amber-300 tracking-wide">
            {hotel.thaiName}
          </div>
          <div className="text-base font-bold text-teal-300">{hotel.thaiLandmark}</div>
          <div className="text-xs text-slate-400 pt-1">{hotel.area}</div>
        </div>

        {/* Thai Address */}
        <div className="rounded-2xl bg-[#0a0c10]/70 border border-slate-800 p-3.5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-400">泰文地址（給計程車／嘟嘟車司機）</span>
            <button
              type="button"
              onClick={() => handleCopy(hotel.thaiAddress, 'th')}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-teal-300 active:scale-95"
            >
              {copiedKey === 'th' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedKey === 'th' ? '已複製' : '複製泰文'}
            </button>
          </div>
          <p className="text-sm font-medium text-slate-100 leading-relaxed select-all">
            {hotel.thaiAddress}
          </p>
        </div>

        {/* English Address + One-Tap Copy for Grab / Bolt */}
        <div className="rounded-2xl bg-[#0a0c10]/70 border border-slate-800 p-3.5 space-y-2.5">
          <div className="text-[11px] font-bold text-slate-400">
            英文地址（貼給 Grab / Bolt 定位）
          </div>
          <p className="text-xs font-mono text-slate-200 leading-relaxed select-all">
            {hotel.address}
          </p>
          <button
            type="button"
            onClick={() => handleCopy(hotel.address, 'en')}
            className={`w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-extrabold transition active:scale-[0.98] ${
              copiedKey === 'en'
                ? 'bg-emerald-500 text-slate-950'
                : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
            }`}
          >
            {copiedKey === 'en' ? (
              <>
                <Check className="w-4 h-4" />
                已複製英文地址！可直接貼給 Grab / Bolt
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                一鍵複製英文地址（Grab / Bolt）
              </>
            )}
          </button>
        </div>

        {/* Phone & Google Maps Actions */}
        <div className="grid grid-cols-2 gap-2.5">
          <a
            href={`tel:${hotel.phone.replace(/\s+/g, '')}`}
            className="inline-flex items-center justify-center gap-1.5 py-3 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 text-xs font-bold active:scale-95 transition"
          >
            <Phone className="w-4 h-4 text-teal-400 shrink-0" />
            <span className="font-mono truncate">{hotel.phone}</span>
          </a>
          <a
            href={buildGoogleMapsUrl(hotel.mapsQuery)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 py-3 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-amber-500/40 text-amber-300 text-xs font-bold active:scale-95 transition"
          >
            <MapPin className="w-4 h-4 shrink-0" />
            <span>開啟 Google Maps</span>
            <ExternalLink className="w-3 h-3 shrink-0" />
          </a>
        </div>
      </section>

      {/* MRT Blue Line & Ferry Quick Reference */}
      <section className="space-y-3">
        <div className="flex items-center gap-2 px-1">
          <TrainFront className="w-5 h-5 text-sky-400" />
          <div>
            <h3 className="text-base font-extrabold text-white">MRT 藍線站數 ＆ 渡輪速查</h3>
            <p className="text-xs text-slate-400">以飯店旁 MRT Sukhumvit 站為出發基準</p>
          </div>
        </div>

        <div className="space-y-2.5">
          {MRT_ROUTES.map((route) => {
            const isFerry = route.type === 'ferry';
            return (
              <div
                key={route.id}
                className="rounded-2xl bg-[#131720] border border-slate-800 p-4 flex items-center justify-between gap-3"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold ${
                        isFerry
                          ? 'bg-teal-500/20 text-teal-300'
                          : 'bg-sky-500/20 text-sky-300'
                      }`}
                    >
                      {isFerry ? <Ship className="w-3 h-3" /> : <TrainFront className="w-3 h-3" />}
                      {route.line}
                    </span>
                  </div>
                  <div className="flex items-center flex-wrap gap-1.5 text-sm font-bold text-white">
                    <span>{route.from}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-500" />
                    <span className="text-amber-300">{route.to}</span>
                  </div>
                  <p className="text-xs text-slate-400">{route.note}</p>
                </div>

                <div
                  className={`shrink-0 px-3 py-2 rounded-xl font-extrabold text-xs text-center border ${
                    isFerry
                      ? 'bg-teal-500/15 border-teal-500/40 text-teal-300'
                      : 'bg-sky-500/15 border-sky-500/40 text-sky-300'
                  }`}
                >
                  {route.stops}
                </div>
              </div>
            );
          })}
        </div>

        <div className="rounded-xl bg-[#131720]/70 border border-slate-800/80 px-3.5 py-2.5 text-xs text-slate-400 flex items-start gap-2">
          <Navigation className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <span>
            備註：Day 3 班塔通路回程由 <strong className="text-slate-200">MRT Sam Yan</strong> 藍線直達回 Sukhumvit；Day 4 喬德夜市 <strong className="text-slate-200">Jodd Fairs Ratchada</strong> 藍線 3 站直達。
          </span>
        </div>
      </section>

      {/* Flight Info Cards */}
      <section className="space-y-3">
        <div className="flex items-center gap-2 px-1">
          <Plane className="w-5 h-5 text-amber-400" />
          <div>
            <h3 className="text-base font-extrabold text-white">長榮航空航班資訊</h3>
            <p className="text-xs text-slate-400">{tripInfo.dates}</p>
          </div>
        </div>

        <div className="space-y-3">
          {flights.map((flight, index) => {
            const isOutbound = index === 0;
            return (
              <div
                key={flight.type}
                className="rounded-2xl bg-[#131720] border border-slate-800 overflow-hidden"
              >
                <div
                  className={`px-4 py-2.5 flex items-center justify-between border-b border-slate-800 ${
                    isOutbound ? 'bg-emerald-500/10' : 'bg-amber-500/10'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded-md text-xs font-extrabold ${
                        isOutbound
                          ? 'bg-emerald-500 text-slate-950'
                          : 'bg-amber-500 text-slate-950'
                      }`}
                    >
                      {flight.type}
                    </span>
                    <span className="text-xs font-bold text-slate-200">{flight.date}</span>
                  </div>
                  <span className="text-xs font-mono font-bold text-white">{flight.flightNo}</span>
                </div>

                <div className="p-4 flex items-center justify-between gap-2">
                  <div className="flex-1">
                    <div className="text-[11px] text-slate-400 mb-0.5">起飛</div>
                    <div className="text-base font-extrabold text-white">{flight.departure}</div>
                  </div>
                  <div className="px-2 flex flex-col items-center text-slate-500">
                    <Plane className="w-4 h-4 text-amber-400" />
                    <div className="w-10 border-t border-dashed border-slate-600 mt-1" />
                  </div>
                  <div className="flex-1 text-right">
                    <div className="text-[11px] text-slate-400 mb-0.5">抵達</div>
                    <div className="text-base font-extrabold text-amber-300">{flight.arrival}</div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Full-Screen Driver Card Modal */}
      {driverViewOpen && (
        <div className="fixed inset-0 z-[80] bg-white text-slate-950 flex flex-col justify-between p-6 pt-safe pb-safe">
          <div className="flex items-center justify-between">
            <span className="px-3 py-1 rounded-full bg-amber-400 text-slate-950 text-xs font-extrabold">
              請給司機看 · Sib Kao Hotel
            </span>
            <button
              type="button"
              onClick={() => setDriverViewOpen(false)}
              className="p-2.5 rounded-full bg-slate-900 text-white"
              aria-label="關閉司機大字卡"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          <div className="flex-1 flex flex-col items-center justify-center text-center space-y-5">
            <div className="text-5xl sm:text-6xl font-black tracking-wide leading-tight">
              {hotel.thaiName}
            </div>
            <div className="text-2xl sm:text-3xl font-extrabold text-amber-700">
              {hotel.thaiLandmark}
            </div>
            <div className="w-full max-w-md rounded-2xl bg-slate-100 border border-slate-300 p-4 text-lg font-bold leading-relaxed">
              {hotel.thaiAddress}
            </div>
            <div className="text-base font-mono font-bold text-slate-700">
              TEL: {hotel.phone}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setDriverViewOpen(false)}
            className="w-full py-3.5 rounded-2xl bg-slate-900 text-white font-bold text-sm"
          >
            關閉返回
          </button>
        </div>
      )}
    </div>
  );
}
