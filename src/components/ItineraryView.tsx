import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  MapPin,
  AlertTriangle,
  Utensils,
  Train,
  ArrowLeftRight,
  Copy,
  Check,
  Image as ImageIcon,
  CloudSun,
  Sparkles,
  Ticket,
} from 'lucide-react';
import { DayPlan, FlightBooking, HotelBooking, TimelineEvent } from '../types/trip';
import { CategoryBadge, CategoryIcon } from './CategoryBadge';
import { getActiveDayContent } from '../utils/storage';

interface ItineraryViewProps {
  days: DayPlan[];
  selectedDayNumber: number;
  onSelectDay: (dayNum: number) => void;
  activeAlternates: Record<number, string | null>;
  onSelectAlternate: (dayNum: number, altId: string | null) => void;
  isRokkoOsakaSwapped: boolean;
  onToggleSwap: () => void;
  flights: FlightBooking[];
  hotel: HotelBooking;
  onFocusLocationOnMap: (dayNumber: number, lat: number, lng: number, eventId: string) => void;
  onOpenOfflineAsset: (path: string, title: string) => void;
}

export const ItineraryView: React.FC<ItineraryViewProps> = ({
  days,
  selectedDayNumber,
  onSelectDay,
  activeAlternates,
  onSelectAlternate,
  isRokkoOsakaSwapped,
  onToggleSwap,
  flights,
  hotel,
  onFocusLocationOnMap,
  onOpenOfflineAsset,
}) => {
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({
    'd1-e1': true,
    'd1-e2': true,
  });
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const currentDay = days.find((d) => d.dayNumber === selectedDayNumber) ?? days[0];
  const activeAltId = activeAlternates[currentDay.dayNumber] ?? null;
  const { events, activeVariant } = getActiveDayContent(currentDay, activeAltId);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const expandAllInDay = () => {
    const next: Record<string, boolean> = { ...expandedIds };
    const allOpen = events.every((e) => expandedIds[e.id]);
    events.forEach((e) => {
      next[e.id] = !allOpen;
    });
    setExpandedIds(next);
  };

  const copyText = (id: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  const getBookingChip = (event: TimelineEvent) => {
    if (!event.bookingRefId) return null;
    if (event.bookingRefId.startsWith('flight-')) {
      const f = flights.find((fl) => fl.id === event.bookingRefId);
      if (!f) return null;
      const pnr = f.pnrCode.trim();
      return {
        label: pnr ? `PNR: ${pnr}` : `${f.flightNumber}・待填確認碼`,
        copyValue: pnr || f.flightNumber,
        confirmed: Boolean(pnr),
      };
    }
    if (event.bookingRefId === hotel.id) {
      const code = hotel.confirmationCode.trim();
      return {
        label: code ? `訂房確認碼: ${code}` : 'Hotel Arashi・待填確認碼',
        copyValue: code || hotel.name,
        confirmed: Boolean(code),
      };
    }
    return null;
  };

  const allExpanded = events.length > 0 && events.every((e) => expandedIds[e.id]);

  return (
    <div className="space-y-4 pb-6">
      {/* Horizontal Day Tabs */}
      <div className="sticky top-[57px] z-20 bg-[#F8F6F1]/95 backdrop-blur-sm border-b border-[#E2DDD2] -mx-4 px-4 py-2.5">
        <div className="flex gap-2 overflow-x-auto no-scrollbar">
          {days.map((day) => {
            const active = day.dayNumber === currentDay.dayNumber;
            const hasAlt = Boolean(activeAlternates[day.dayNumber]);
            return (
              <button
                key={day.dayNumber}
                type="button"
                onClick={() => onSelectDay(day.dayNumber)}
                className={`shrink-0 px-3 py-2 rounded-xl border text-left transition-all ${
                  active
                    ? 'bg-[#1B365D] text-white border-[#1B365D] shadow-sm'
                    : 'bg-white text-[#141E2E] border-[#D8D2C5] hover:border-[#1B365D]/50'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-bold uppercase tracking-wide opacity-80">
                    Day {day.dayNumber}
                  </span>
                  {hasAlt && (
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        active ? 'bg-amber-300' : 'bg-[#C83E2B]'
                      }`}
                      title="已切換替代路線"
                    />
                  )}
                </div>
                <div className="text-xs font-extrabold whitespace-nowrap">{day.displayDate}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Day Header Card */}
      <div className="bg-white rounded-2xl border border-[#DED8CA] p-4 shadow-xs space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className="px-2.5 py-0.5 rounded-full text-xs font-bold text-white"
                style={{ backgroundColor: currentDay.themeColor }}
              >
                Day {currentDay.dayNumber}・{currentDay.displayDate}
              </span>
              <span className="text-xs font-medium text-[#546070]">{currentDay.region}</span>
            </div>
            <h2 className="text-lg font-extrabold text-[#141E2E] mt-1.5">{currentDay.title}</h2>
          </div>

          <button
            type="button"
            onClick={expandAllInDay}
            className="shrink-0 text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-[#F3EFE6] text-[#1B365D] hover:bg-[#E7E0D1]"
          >
            {allExpanded ? '全部收起' : '全部展開'}
          </button>
        </div>

        {/* Weather bar */}
        <div className="flex items-start gap-2 text-xs bg-[#F5F7FA] border border-[#DCE4F0] rounded-xl px-3 py-2 text-[#1E3A5F]">
          <CloudSun className="w-4 h-4 shrink-0 mt-0.5 text-[#2C5E8A]" />
          <span>{currentDay.weatherSummary}</span>
        </div>

        {/* Weather Swap Banner for Day 3 & Day 5 */}
        {currentDay.swappableWithDay && (
          <div className="flex items-center justify-between gap-3 bg-[#FFF7ED] border border-[#FED7AA] rounded-xl px-3 py-2.5">
            <div className="text-xs text-[#9A3412] leading-relaxed">
              <span className="font-bold block">
                {isRokkoOsakaSwapped ? '已啟用天氣對調（12/2 ↔ 12/4）' : '天氣緩衝對調選項'}
              </span>
              {currentDay.swapHint}
            </div>
            <button
              type="button"
              onClick={onToggleSwap}
              className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-colors ${
                isRokkoOsakaSwapped
                  ? 'bg-[#9A3412] text-white'
                  : 'bg-white text-[#9A3412] border border-[#FDBA74] hover:bg-[#FFEDD5]'
              }`}
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              {isRokkoOsakaSwapped ? '還原原訂日' : '對調 12/2↔12/4'}
            </button>
          </div>
        )}

        {/* Alternate Route Switcher */}
        {currentDay.alternates && currentDay.alternates.length > 0 && (
          <div className="pt-1 border-t border-[#EEE9DF] space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#475569]">
              <Sparkles className="w-3.5 h-3.5 text-[#C83E2B]" />
              路線模式切換（同步更新地圖）：
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onSelectAlternate(currentDay.dayNumber, null)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                  !activeAltId
                    ? 'bg-[#1B365D] text-white border-[#1B365D]'
                    : 'bg-[#F8F6F1] text-[#334155] border-[#D8D2C5] hover:bg-[#EFECE4]'
                }`}
              >
                預設主線行程
              </button>
              {currentDay.alternates.map((alt) => {
                const isSelected = activeAltId === alt.id;
                return (
                  <button
                    key={alt.id}
                    type="button"
                    onClick={() => onSelectAlternate(currentDay.dayNumber, isSelected ? null : alt.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                      isSelected
                        ? 'bg-[#C83E2B] text-white border-[#C83E2B]'
                        : 'bg-[#FFF5F3] text-[#9F2D1D] border-[#F4C2BA] hover:bg-[#FCE8E4]'
                    }`}
                  >
                    {alt.badge}：{alt.label.split('：')[1] || alt.label}
                  </button>
                );
              })}
            </div>
            {activeVariant && (
              <p className="text-xs text-[#7F1D1D] bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-2.5 py-1.5">
                {activeVariant.description}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Timeline Events */}
      <div className="relative pl-4 space-y-3 before:content-[''] before:absolute before:left-[15px] before:top-4 before:bottom-4 before:w-0.5 before:bg-[#D5CEC0]">
        {events.map((ev) => {
          const isOpen = Boolean(expandedIds[ev.id]);
          const bookingChip = getBookingChip(ev);

          return (
            <div key={ev.id} className="relative pl-4">
              {/* Timeline dot */}
              <span
                className={`absolute -left-[9px] top-4 w-4 h-4 rounded-full border-2 border-[#F8F6F1] shadow-xs flex items-center justify-center ${
                  ev.warning ? 'bg-[#C83E2B]' : 'bg-[#1B365D]'
                }`}
              />

              <div className="bg-white rounded-2xl border border-[#DED8CA] shadow-xs overflow-hidden">
                <button
                  type="button"
                  onClick={() => toggleExpand(ev.id)}
                  className="w-full text-left p-3.5 flex items-start justify-between gap-2 hover:bg-[#FAF8F4] transition-colors"
                >
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-extrabold px-2 py-0.5 rounded-md bg-[#141E2E] text-white tabular-nums">
                        {ev.timeWindow}
                        {ev.timezone ? ` ${ev.timezone}` : ''}
                      </span>
                      <CategoryBadge category={ev.category} />
                      {ev.estimatedCostJpy && (
                        <span className="text-[11px] font-semibold text-[#2A6F4E] bg-[#ECFDF5] border border-[#A7F3D0] px-2 py-0.5 rounded-full">
                          {ev.estimatedCostJpy}
                        </span>
                      )}
                    </div>

                    <h3 className="text-[15px] font-extrabold text-[#141E2E] leading-snug">
                      {ev.title}
                    </h3>

                    <p className="text-xs text-[#546070] flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 shrink-0 text-[#C83E2B]" />
                      <span className="truncate">{ev.locationName}</span>
                    </p>
                  </div>

                  <span className="shrink-0 p-1 rounded-lg text-[#546070] mt-0.5">
                    {isOpen ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                  </span>
                </button>

                {/* Expandable Details */}
                {isOpen && (
                  <div className="px-3.5 pb-3.5 pt-1 border-t border-[#F0ECE3] space-y-2.5 text-sm">
                    <p className="text-[#273244] leading-relaxed text-[13px]">{ev.summary}</p>

                    {ev.transitDetail && (
                      <div className="flex items-start gap-2 bg-[#EFF6FF] border border-[#BFDBFE] rounded-xl p-2.5 text-xs text-[#1E3A8A]">
                        <Train className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>{ev.transitDetail}</span>
                      </div>
                    )}

                    {ev.foodNotes && (
                      <div className="flex items-start gap-2 bg-[#FFF7ED] border border-[#FED7AA] rounded-xl p-2.5 text-xs text-[#9A3412]">
                        <Utensils className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>{ev.foodNotes}</span>
                      </div>
                    )}

                    {ev.warning && (
                      <div className="flex items-start gap-2 bg-[#FEF2F2] border border-[#FECACA] rounded-xl p-2.5 text-xs text-[#991B1B] font-medium">
                        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#DC2626]" />
                        <span>{ev.warning}</span>
                      </div>
                    )}

                    {ev.tips && ev.tips.length > 0 && (
                      <ul className="space-y-1 text-xs text-[#475569] pl-1">
                        {ev.tips.map((tip, idx) => (
                          <li key={idx} className="flex items-start gap-1.5">
                            <span className="text-[#2A6F4E] font-bold">•</span>
                            <span>{tip}</span>
                          </li>
                        ))}
                      </ul>
                    )}

                    {/* Action Bar: Booking Copy / Offline Map / View on Interactive Map */}
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {bookingChip && (
                        <button
                          type="button"
                          onClick={() => copyText(ev.id, bookingChip.copyValue)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold border ${
                            bookingChip.confirmed
                              ? 'bg-[#ECFDF5] text-[#065F46] border-[#6EE7B7]'
                              : 'bg-[#FFFBEB] text-[#92400E] border-[#FCD34D]'
                          }`}
                        >
                          <Ticket className="w-3.5 h-3.5" />
                          {bookingChip.label}
                          {copiedId === ev.id ? (
                            <Check className="w-3.5 h-3.5 text-emerald-700" />
                          ) : (
                            <Copy className="w-3 h-3 opacity-70" />
                          )}
                        </button>
                      )}

                      {ev.offlineMapAsset && (
                        <button
                          type="button"
                          onClick={() =>
                            onOpenOfflineAsset(ev.offlineMapAsset!, `${ev.locationName}・離線交通圖`)
                          }
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-[#F3EFE6] text-[#1B365D] border border-[#D8D2C5] hover:bg-[#E7E0D1]"
                        >
                          <ImageIcon className="w-3.5 h-3.5" />
                          離線交通圖
                        </button>
                      )}

                      {typeof ev.lat === 'number' && typeof ev.lng === 'number' && (
                        <button
                          type="button"
                          onClick={() =>
                            onFocusLocationOnMap(currentDay.dayNumber, ev.lat!, ev.lng!, ev.id)
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-[#1B365D] text-white hover:bg-[#132847] ml-auto"
                        >
                          <CategoryIcon category={ev.category} className="w-3.5 h-3.5" />
                          喺地圖睇
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
