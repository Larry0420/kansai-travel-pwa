import React, { useEffect, useState } from 'react';
import {
  CalendarDays,
  Map as MapIcon,
  Ticket,
  Wrench,
  Wifi,
  WifiOff,
  Download,
} from 'lucide-react';
import { ItineraryView } from './components/ItineraryView';
import { MapView } from './components/MapView';
import { BookingsView } from './components/BookingsView';
import { ToolsView } from './components/ToolsView';
import { OfflineImageModal } from './components/OfflineImageModal';
import { getEffectiveDays, tripData, useTripState } from './utils/storage';

type BottomTab = 'itinerary' | 'map' | 'bookings' | 'tools';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function App() {
  const [activeTab, setActiveTab] = useState<BottomTab>('itinerary');
  const [selectedDayNumber, setSelectedDayNumber] = useState<number>(1);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [modalAsset, setModalAsset] = useState<{ path: string; title: string } | null>(null);
  const [mapFocus, setMapFocus] = useState<{
    dayNumber: number;
    lat: number;
    lng: number;
    eventId?: string;
    nonce: number;
  } | null>(null);

  const {
    state,
    updateFlight,
    updateHotel,
    setDayAlternate,
    toggleRokkoOsakaSwap,
    toggleChecklistItem,
    addCustomChecklistItem,
    removeCustomChecklistItem,
    setExchangeRate,
    addExpense,
    removeExpense,
  } = useTripState();

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
    };
  }, []);

  const effectiveDays = getEffectiveDays(state.isRokkoOsakaSwapped);

  const effectiveFlights = tripData.flights.map((f) => ({
    ...f,
    ...(state.flightOverrides[f.id] ?? {}),
  }));

  const effectiveHotel = {
    ...tripData.hotel,
    ...state.hotelOverride,
  };

  const handleFocusLocationOnMap = (
    dayNumber: number,
    lat: number,
    lng: number,
    eventId: string
  ) => {
    setSelectedDayNumber(dayNumber);
    setMapFocus({ dayNumber, lat, lng, eventId, nonce: Date.now() });
    setActiveTab('map');
  };

  const handleLocateHotelOnMap = () => {
    setMapFocus({
      dayNumber: selectedDayNumber,
      lat: effectiveHotel.lat,
      lng: effectiveHotel.lng,
      eventId: 'hotel-base',
      nonce: Date.now(),
    });
    setActiveTab('map');
  };

  const handleInstallClick = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  };

  const navTabs: { id: BottomTab; label: string; icon: React.ComponentType<{ className?: string }> }[] =
    [
      { id: 'itinerary', label: '行程', icon: CalendarDays },
      { id: 'map', label: '地圖', icon: MapIcon },
      { id: 'bookings', label: '預訂', icon: Ticket },
      { id: 'tools', label: '工具', icon: Wrench },
    ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F6F1] text-[#141E2E]">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-30 bg-[#1B365D] text-white border-b border-white/15 shadow-sm">
        <div className="max-w-2xl mx-auto px-4 py-2.5 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-black tracking-tight truncate">
              {tripData.meta.title}
            </h1>
            <p className="text-[11px] text-blue-100/90 truncate">{tripData.meta.dateRange}</p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {installPrompt && (
              <button
                type="button"
                onClick={handleInstallClick}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#C83E2B] hover:bg-[#B23322] text-white text-[11px] font-bold shadow-xs"
              >
                <Download className="w-3 h-3" />
                安裝 App
              </button>
            )}
            <span
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-bold ${
                isOnline
                  ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/30'
                  : 'bg-amber-500/25 text-amber-200 border border-amber-400/40'
              }`}
              title={isOnline ? '在線・地圖與資料可即時更新' : '離線模式・全部行程與預訂可離線查閱'}
            >
              {isOnline ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
              {isOnline ? '在線' : '離線'}
            </span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-2xl w-full mx-auto px-4 pt-3 pb-24">
        {activeTab === 'itinerary' && (
          <ItineraryView
            days={effectiveDays}
            selectedDayNumber={selectedDayNumber}
            onSelectDay={setSelectedDayNumber}
            activeAlternates={state.activeAlternates}
            onSelectAlternate={setDayAlternate}
            isRokkoOsakaSwapped={state.isRokkoOsakaSwapped}
            onToggleSwap={toggleRokkoOsakaSwap}
            flights={effectiveFlights}
            hotel={effectiveHotel}
            onFocusLocationOnMap={handleFocusLocationOnMap}
            onOpenOfflineAsset={(path, title) => setModalAsset({ path, title })}
          />
        )}

        {activeTab === 'map' && (
          <MapView
            days={effectiveDays}
            selectedDayNumber={selectedDayNumber}
            onSelectDay={setSelectedDayNumber}
            activeAlternates={state.activeAlternates}
            pointsOfInterest={tripData.pointsOfInterest}
            hotel={effectiveHotel}
            offlineMaps={tripData.offlineAssets}
            focusTarget={mapFocus}
            onOpenOfflineAsset={(path, title) => setModalAsset({ path, title })}
            isOnline={isOnline}
          />
        )}

        {activeTab === 'bookings' && (
          <BookingsView
            flights={effectiveFlights}
            hotel={effectiveHotel}
            simStatus={tripData.meta.simStatus}
            offlineAssets={tripData.offlineAssets}
            onUpdateFlight={updateFlight}
            onUpdateHotel={updateHotel}
            onOpenOfflineAsset={(path, title) => setModalAsset({ path, title })}
            onLocateHotelOnMap={handleLocateHotelOnMap}
          />
        )}

        {activeTab === 'tools' && (
          <ToolsView
            checklists={tripData.checklists}
            customChecklists={state.customChecklistItems}
            checkedItems={state.checkedItems}
            onToggleChecklist={toggleChecklistItem}
            onAddChecklist={addCustomChecklistItem}
            onRemoveCustomChecklist={removeCustomChecklistItem}
            budgetItems={tripData.budget.items}
            budgetSummaryNote={tripData.budget.summaryNote}
            passRecommendations={tripData.budget.passRecommendations}
            flights={effectiveFlights}
            hotel={effectiveHotel}
            exchangeRate={state.exchangeRate}
            onChangeExchangeRate={setExchangeRate}
            expenses={state.expenses}
            onAddExpense={addExpense}
            onRemoveExpense={removeExpense}
            weather={tripData.weather}
            emergencyContacts={tripData.emergencyContacts}
          />
        )}
      </main>

      {/* Bottom Tab Navigation */}
      <nav
        aria-label="主要導航"
        className="fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#DED8CA] shadow-[0_-4px_16px_rgba(20,30,46,0.06)] safe-area-pb"
      >
        <div className="max-w-2xl mx-auto grid grid-cols-4 px-2 pt-1.5 pb-1">
          {navTabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex flex-col items-center justify-center py-1.5 rounded-xl transition-colors ${
                  active
                    ? 'text-[#C83E2B] bg-[#FFF5F3]'
                    : 'text-[#546070] hover:text-[#141E2E] hover:bg-[#FAF8F4]'
                }`}
              >
                <Icon className={`w-5 h-5 ${active ? 'stroke-[2.5]' : 'stroke-[1.8]'}`} />
                <span className={`text-[11px] mt-0.5 ${active ? 'font-black' : 'font-semibold'}`}>
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Offline Map & PDF Modal */}
      <OfflineImageModal
        assetPath={modalAsset?.path ?? null}
        title={modalAsset?.title}
        onClose={() => setModalAsset(null)}
      />
    </div>
  );
}

export default App;
