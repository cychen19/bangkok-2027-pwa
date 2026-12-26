import React, { useState } from 'react';
import {
  CalendarDays,
  Camera,
  Utensils,
  TrainFront,
  Wrench,
  WifiOff,
  AlertTriangle,
} from 'lucide-react';
import { useAppData } from './hooks/useAppData';
import ItineraryTab from './components/ItineraryTab';
import PhotoSpotsTab from './components/PhotoSpotsTab';
import FoodMassageTab from './components/FoodMassageTab';
import TransitTab from './components/TransitTab';
import ToolsTab from './components/ToolsTab';
import { PhotoSpotModal, ImageLightbox } from './components/Modal';

const TABS = [
  { key: 'itinerary', label: '行程', icon: CalendarDays },
  { key: 'spots', label: '機位', icon: Camera },
  { key: 'food', label: '美食', icon: Utensils },
  { key: 'transit', label: '交通', icon: TrainFront },
  { key: 'tools', label: '工具', icon: Wrench },
];

export default function App() {
  const { data, updateData, resetAllData, importFullData, storageError } = useAppData();
  const [activeTab, setActiveTab] = useState('itinerary');
  const [modalSpotId, setModalSpotId] = useState(null);
  const [lightbox, setLightbox] = useState({ src: '', title: '' });
  const [isOffline, setIsOffline] = useState(!navigator.onLine);

  React.useEffect(() => {
    const goOnline = () => setIsOffline(false);
    const goOffline = () => setIsOffline(true);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  const handleToggleSpotDone = (spotId) => {
    updateData((prev) => ({
      ...prev,
      photoSpots: prev.photoSpots.map((s) => (s.id === spotId ? { ...s, done: !s.done } : s)),
    }));
  };

  const handleUpdateSpotImage = (spotId, base64) => {
    updateData((prev) => ({
      ...prev,
      photoSpots: prev.photoSpots.map((s) =>
        s.id === spotId ? { ...s, refImage: base64 } : s
      ),
    }));
  };

  const activeModalSpot =
    modalSpotId !== null ? data.photoSpots.find((s) => s.id === modalSpotId) || null : null;

  return (
    <div className="min-h-screen bg-[#0a0c10] text-slate-100 flex flex-col">
      {/* Compact Sticky Top Header */}
      <header className="sticky top-0 z-30 bg-[#0a0c10]/90 backdrop-blur-md border-b border-slate-800/80 pt-safe">
        <div className="max-w-lg mx-auto px-4 py-3 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h1 className="text-base font-black tracking-tight text-white truncate flex items-center gap-2">
              <span className="inline-block w-2 h-2 rounded-full bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.9)]" />
              {data.tripInfo.title}
            </h1>
            <p className="text-[11px] font-mono text-slate-400 mt-0.5">{data.tripInfo.dates}</p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {isOffline ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 text-[11px] font-bold">
                <WifiOff className="w-3 h-3" />
                離線模式
              </span>
            ) : (
              <span className="px-2.5 py-1 rounded-full bg-[#131720] border border-slate-800 text-teal-400 text-[11px] font-mono font-bold">
                1฿ ≈ {data.exchangeRate}NT
              </span>
            )}
          </div>
        </div>
      </header>

      {/* Storage Quota Warning if triggered */}
      {storageError && (
        <div className="max-w-lg mx-auto w-full px-4 pt-3">
          <div className="rounded-xl bg-rose-500/15 border border-rose-500/40 px-3.5 py-2.5 text-xs text-rose-200 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <span>{storageError}</span>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 max-w-lg w-full mx-auto px-4 pt-4 pb-nav-safe">
        {activeTab === 'itinerary' && (
          <ItineraryTab
            itinerary={data.itinerary}
            photoSpots={data.photoSpots}
            onUpdateItinerary={(updater) =>
              updateData((prev) => ({
                ...prev,
                itinerary: typeof updater === 'function' ? updater(prev.itinerary) : updater,
              }))
            }
            onOpenSpotModal={(spotId) => setModalSpotId(spotId)}
          />
        )}

        {activeTab === 'spots' && (
          <PhotoSpotsTab
            photoSpots={data.photoSpots}
            onToggleSpotDone={handleToggleSpotDone}
            onUpdateSpotImage={handleUpdateSpotImage}
            onPreviewImage={(src, title) => setLightbox({ src, title })}
          />
        )}

        {activeTab === 'food' && (
          <FoodMassageTab
            foodList={data.foodList}
            massageList={data.massageList}
            thaiCards={data.thaiCards}
            onUpdateFoodList={(updater) =>
              updateData((prev) => ({
                ...prev,
                foodList: typeof updater === 'function' ? updater(prev.foodList) : updater,
              }))
            }
            onUpdateMassageList={(updater) =>
              updateData((prev) => ({
                ...prev,
                massageList:
                  typeof updater === 'function' ? updater(prev.massageList) : updater,
              }))
            }
          />
        )}

        {activeTab === 'transit' && <TransitTab tripInfo={data.tripInfo} />}

        {activeTab === 'tools' && (
          <ToolsTab
            data={data}
            onUpdateData={updateData}
            onImportFullData={importFullData}
            onResetAllData={resetAllData}
            onPreviewImage={(src, title) => setLightbox({ src, title })}
          />
        )}
      </main>

      {/* Fixed 5-Tab Bottom Navigation Bar */}
      <nav
        aria-label="主導覽列"
        className="fixed bottom-0 left-0 right-0 z-40 bg-[#0e1118]/95 backdrop-blur-lg border-t border-slate-800/90 pb-safe"
      >
        <div className="max-w-lg mx-auto grid grid-cols-5 px-1.5 pt-1.5 pb-1">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setActiveTab(tab.key);
                  window.scrollTo({ top: 0, behavior: 'instant' });
                }}
                className={`flex flex-col items-center justify-center py-1.5 rounded-2xl transition active:scale-95 ${
                  active ? 'text-amber-400' : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                <div
                  className={`p-1.5 rounded-xl transition ${
                    active ? 'bg-amber-500/15' : 'bg-transparent'
                  }`}
                >
                  <Icon className="w-5 h-5" strokeWidth={active ? 2.4 : 1.9} />
                </div>
                <span className={`text-[11px] mt-0.5 ${active ? 'font-extrabold' : 'font-medium'}`}>
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Linked Photo Spot Detail Modal */}
      <PhotoSpotModal
        spot={activeModalSpot}
        onClose={() => setModalSpotId(null)}
        onToggleDone={handleToggleSpotDone}
        onUpdateImage={handleUpdateSpotImage}
        onPreviewImage={(src, title) => setLightbox({ src, title })}
      />

      {/* Fullscreen Image Lightbox */}
      <ImageLightbox
        src={lightbox.src}
        title={lightbox.title}
        onClose={() => setLightbox({ src: '', title: '' })}
      />
    </div>
  );
}
