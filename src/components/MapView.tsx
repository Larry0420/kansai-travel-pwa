import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import {
  MapPin,
  BedDouble,
  Navigation,
  WifiOff,
  Image as ImageIcon,
  LocateFixed,
} from 'lucide-react';
import { DayPlan, HotelBooking, LatLngPoint, OfflineAssetDoc } from '../types/trip';
import { getActiveDayContent } from '../utils/storage';

interface FocusTarget {
  dayNumber: number;
  lat: number;
  lng: number;
  eventId?: string;
  nonce: number;
}

interface MapViewProps {
  days: DayPlan[];
  selectedDayNumber: number;
  onSelectDay: (dayNum: number) => void;
  activeAlternates: Record<number, string | null>;
  pointsOfInterest: LatLngPoint[];
  hotel: HotelBooking;
  offlineMaps: OfflineAssetDoc[];
  focusTarget: FocusTarget | null;
  onOpenOfflineAsset: (path: string, title: string) => void;
  isOnline: boolean;
}

export const MapView: React.FC<MapViewProps> = ({
  days,
  selectedDayNumber,
  onSelectDay,
  activeAlternates,
  pointsOfInterest,
  hotel,
  offlineMaps,
  focusTarget,
  onOpenOfflineAsset,
  isOnline,
}) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const markersByIdRef = useRef<Record<string, L.Marker>>({});

  const [showAllPois, setShowAllPois] = useState(false);
  const [tileWarning, setTileWarning] = useState(false);

  const currentDay = days.find((d) => d.dayNumber === selectedDayNumber) ?? days[0];
  const { events, routeCoordinates, activeVariant } = getActiveDayContent(
    currentDay,
    activeAlternates[currentDay.dayNumber]
  );

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [hotel.lat, hotel.lng],
      zoom: 12,
      zoomControl: true,
    });

    const osm = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 18,
    });

    let errCount = 0;
    osm.on('tileerror', () => {
      errCount += 1;
      if (errCount >= 3) setTileWarning(true);
    });
    osm.on('tileload', () => {
      setTileWarning(false);
    });

    osm.addTo(map);
    const layerGroup = L.layerGroup().addTo(map);

    mapInstanceRef.current = map;
    layerGroupRef.current = layerGroup;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      layerGroupRef.current = null;
    };
  }, [hotel.lat, hotel.lng]);

  // Render pins & route polyline whenever day/alternate/mode changes
  useEffect(() => {
    const map = mapInstanceRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();
    markersByIdRef.current = {};

    const createPinIcon = (label: string, color: string, isHotel = false) =>
      L.divIcon({
        className: 'custom-pin-wrapper',
        html: `<div style="
          display:flex;align-items:center;justify-content:center;
          min-width:${isHotel ? '34px' : '28px'};height:${isHotel ? '34px' : '28px'};
          padding:0 6px;border-radius:9999px;
          background:${color};color:#fff;font-weight:800;font-size:12px;
          border:2.5px solid #fff;box-shadow:0 3px 8px rgba(0,0,0,0.35);
          white-space:nowrap;">${label}</div>`,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
        popupAnchor: [0, -16],
      });

    // Always render Hotel base marker
    const hotelMarker = L.marker([hotel.lat, hotel.lng], {
      icon: createPinIcon('宿', '#7C2D12', true),
      zIndexOffset: 500,
    }).bindPopup(
      `<div style="min-width:190px;font-family:sans-serif">
        <strong style="color:#7C2D12;font-size:13px">${hotel.name}</strong><br/>
        <span style="font-size:11px;color:#475569">${hotel.addressDisplay}</span><br/>
        <span style="font-size:11px;color:#1B365D;font-weight:600">日常：JR 今宮西口（3 分鐘）</span>
      </div>`
    );
    hotelMarker.addTo(group);
    markersByIdRef.current['hotel-base'] = hotelMarker;

    const boundsPoints: [number, number][] = [[hotel.lat, hotel.lng]];

    if (showAllPois) {
      pointsOfInterest.forEach((poi) => {
        if (poi.id === 'poi-hotel') return;
        const color =
          poi.category === 'station' || poi.category === 'transit'
            ? '#0F4C81'
            : poi.category === 'food'
              ? '#B45309'
              : poi.category === 'flight'
                ? '#1B365D'
                : '#2A6F4E';
        const marker = L.marker([poi.lat, poi.lng], {
          icon: createPinIcon('•', color),
        }).bindPopup(
          `<div style="min-width:180px;font-family:sans-serif">
            <strong style="font-size:13px">${poi.name}</strong><br/>
            <span style="font-size:11px;color:#475569">${poi.description || ''}</span>
            ${poi.exitHint ? `<br/><span style="font-size:11px;color:#C83E2B;font-weight:600">${poi.exitHint}</span>` : ''}
          </div>`
        );
        marker.addTo(group);
        markersByIdRef.current[poi.id] = marker;
        boundsPoints.push([poi.lat, poi.lng]);
      });
    } else {
      // Render active day's route polyline
      if (routeCoordinates.length > 1) {
        L.polyline(routeCoordinates, {
          color: activeVariant ? '#C83E2B' : currentDay.themeColor,
          weight: 4,
          opacity: 0.85,
          dashArray: '8, 6',
        }).addTo(group);
      }

      // Render active day's events
      events.forEach((ev, idx) => {
        if (typeof ev.lat !== 'number' || typeof ev.lng !== 'number') return;
        const color = activeVariant ? '#C83E2B' : currentDay.themeColor;
        const marker = L.marker([ev.lat, ev.lng], {
          icon: createPinIcon(`${idx + 1}`, color),
        }).bindPopup(
          `<div style="min-width:190px;font-family:sans-serif">
            <span style="font-size:10px;font-weight:700;color:${color}">${ev.timeWindow} ${ev.timezone || ''}</span><br/>
            <strong style="font-size:13px;color:#141E2E">${ev.title}</strong><br/>
            <span style="font-size:11px;color:#475569">${ev.locationName}</span>
            ${ev.estimatedCostJpy ? `<br/><span style="font-size:11px;color:#2A6F4E;font-weight:600">${ev.estimatedCostJpy}</span>` : ''}
          </div>`
        );
        marker.addTo(group);
        markersByIdRef.current[ev.id] = marker;
        boundsPoints.push([ev.lat, ev.lng]);
      });
    }

    if (!focusTarget && boundsPoints.length > 1) {
      map.fitBounds(boundsPoints, { padding: [36, 36], maxZoom: 14 });
    }
  }, [
    currentDay,
    events,
    routeCoordinates,
    activeVariant,
    showAllPois,
    pointsOfInterest,
    hotel,
    focusTarget,
  ]);

  // Focus specific coordinate when triggered from Itinerary or bottom strip
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !focusTarget) return;
    setShowAllPois(false);
    map.setView([focusTarget.lat, focusTarget.lng], 15, { animate: true });
    if (focusTarget.eventId) {
      setTimeout(() => {
        const m = markersByIdRef.current[focusTarget.eventId!];
        m?.openPopup();
      }, 220);
    }
  }, [focusTarget]);

  const panToPoint = (lat: number, lng: number, markerKey?: string, zoom = 15) => {
    const map = mapInstanceRef.current;
    if (!map) return;
    map.setView([lat, lng], zoom, { animate: true });
    if (markerKey) {
      setTimeout(() => markersByIdRef.current[markerKey]?.openPopup(), 180);
    }
  };

  return (
    <div className="space-y-3 pb-6">
      {/* Top Day / Mode Filter */}
      <div className="bg-white rounded-2xl border border-[#DED8CA] p-2.5 shadow-xs space-y-2">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setShowAllPois(true)}
            className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-bold border ${
              showAllPois
                ? 'bg-[#141E2E] text-white border-[#141E2E]'
                : 'bg-[#F8F6F1] text-[#334155] border-[#D8D2C5]'
            }`}
          >
            全部 23 個地標
          </button>
          {days.map((day) => {
            const active = !showAllPois && day.dayNumber === currentDay.dayNumber;
            return (
              <button
                key={day.dayNumber}
                type="button"
                onClick={() => {
                  setShowAllPois(false);
                  onSelectDay(day.dayNumber);
                }}
                className={`shrink-0 px-2.5 py-1.5 rounded-xl text-xs font-bold border ${
                  active
                    ? 'bg-[#1B365D] text-white border-[#1B365D]'
                    : 'bg-[#F8F6F1] text-[#334155] border-[#D8D2C5]'
                }`}
              >
                D{day.dayNumber} {day.displayDate.split('（')[0]}
              </button>
            );
          })}
        </div>

        {/* Quick-Center Hotel & Day Summary */}
        <div className="flex items-center justify-between gap-2 text-xs px-1">
          <div className="truncate text-[#475569] font-medium">
            {showAllPois ? (
              '顯示全部關西行程地標（大阪・京都・神戶六甲・和歌山）'
            ) : (
              <>
                <span className="font-bold text-[#141E2E]">{currentDay.title}</span>
                {activeVariant && (
                  <span className="ml-1.5 text-[#C83E2B] font-bold">
                    [{activeVariant.badge}]
                  </span>
                )}
              </>
            )}
          </div>
          <button
            type="button"
            onClick={() => panToPoint(hotel.lat, hotel.lng, 'hotel-base', 16)}
            className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FEF0E8] text-[#7C2D12] border border-[#F6C8AF] font-bold"
          >
            <BedDouble className="w-3.5 h-3.5" />
            定位酒店
          </button>
        </div>
      </div>

      {/* Offline Tile Notice if disconnected and tiles uncached */}
      {(!isOnline || tileWarning) && (
        <div className="flex items-start gap-2 bg-[#FFFBEB] border border-[#FCD34D] rounded-xl p-2.5 text-xs text-[#92400E]">
          <WifiOff className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            目前處於離線或圖磚未快取狀態：地圖上嘅路線折線與座標點仍可正常點擊，亦建議直接開啟下方**「內置離線車站步行圖」**查看出口細節。
          </span>
        </div>
      )}

      {/* Interactive Leaflet Map Container */}
      <div className="relative rounded-2xl overflow-hidden border border-[#DED8CA] shadow-sm bg-[#EAE6DC]">
        <div ref={mapContainerRef} className="w-full h-[360px] sm:h-[430px] z-10" />
        <button
          type="button"
          onClick={() => {
            const map = mapInstanceRef.current;
            if (!map) return;
            const pts: [number, number][] = showAllPois
              ? pointsOfInterest.map((p) => [p.lat, p.lng])
              : routeCoordinates.length > 0
                ? routeCoordinates
                : [[hotel.lat, hotel.lng]];
            map.fitBounds(pts, { padding: [36, 36], maxZoom: 14 });
          }}
          className="absolute bottom-3 right-3 z-20 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/95 text-[#141E2E] border border-[#D8D2C5] shadow-md text-xs font-bold hover:bg-white"
        >
          <LocateFixed className="w-3.5 h-3.5 text-[#1B365D]" />
          重設視野
        </button>
      </div>

      {/* Synced Event Pins List for Active Day */}
      {!showAllPois && (
        <div className="bg-white rounded-2xl border border-[#DED8CA] p-3 shadow-xs space-y-2">
          <h3 className="text-xs font-extrabold text-[#475569] uppercase tracking-wide flex items-center gap-1.5">
            <Navigation className="w-3.5 h-3.5 text-[#1B365D]" />
            當日站點導航（點擊定位）
          </h3>
          <div className="space-y-1.5">
            {events.map((ev, idx) => {
              const hasCoord = typeof ev.lat === 'number' && typeof ev.lng === 'number';
              return (
                <button
                  key={ev.id}
                  type="button"
                  disabled={!hasCoord}
                  onClick={() => hasCoord && panToPoint(ev.lat!, ev.lng!, ev.id, 15)}
                  className="w-full text-left flex items-center gap-2.5 p-2 rounded-xl border border-[#ECE7DC] hover:bg-[#FAF8F4] transition-colors"
                >
                  <span
                    className="w-6 h-6 rounded-full text-white text-xs font-extrabold flex items-center justify-center shrink-0"
                    style={{ backgroundColor: activeVariant ? '#C83E2B' : currentDay.themeColor }}
                  >
                    {idx + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-[#141E2E] truncate">{ev.title}</div>
                    <div className="text-[11px] text-[#546070] truncate">
                      {ev.timeWindow}・{ev.locationName}
                    </div>
                  </div>
                  <MapPin className="w-4 h-4 text-[#C83E2B] shrink-0" />
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Offline Bundled Station & Hotel Access Images */}
      <div className="bg-white rounded-2xl border border-[#DED8CA] p-3.5 shadow-xs space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-[#141E2E] flex items-center gap-1.5">
            <ImageIcon className="w-4 h-4 text-[#1B365D]" />
            內置離線交通速查圖（免上網即開）
          </h3>
          <span className="text-[11px] font-bold text-[#2A6F4E] bg-[#ECFDF5] px-2 py-0.5 rounded-full">
            已離線儲存
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {offlineMaps
            .filter((a) => a.type === 'image')
            .map((asset) => (
              <button
                key={asset.id}
                type="button"
                onClick={() => onOpenOfflineAsset(asset.path, asset.title)}
                className="flex items-center gap-2.5 p-2 rounded-xl border border-[#E2DDD2] bg-[#FAF8F4] hover:bg-[#F2EDE3] text-left transition-colors"
              >
                <img
                  src={asset.path}
                  alt={asset.title}
                  className="w-14 h-11 object-cover rounded-lg border border-[#D8D2C5] shrink-0 bg-white"
                />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#141E2E] truncate">{asset.title}</div>
                  <div className="text-[11px] text-[#546070] line-clamp-2">{asset.subtitle}</div>
                </div>
              </button>
            ))}
        </div>
      </div>
    </div>
  );
};
