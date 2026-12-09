import React, { useEffect, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';

maplibregl.setWorkerUrl(maplibreWorkerUrl);
import { Protocol } from 'pmtiles';
//import { layers, namedFlavor } from '@protomaps/basemaps';

import {
  MapPin,
  BedDouble,
  Navigation,
  WifiOff,
  Image as ImageIcon,
  LocateFixed,
  Search,
  ExternalLink,
  X,
  Layers,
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

interface SelectedPlaceInfo {
  title: string;
  subtitle?: string;
  badge: string;
  badgeColor: string;
  description?: string;
  hint?: string;
  lat: number;
  lng: number;
}

const ROUTE_SOURCE_ID = 'day-route-source';
const ROUTE_LAYER_ID = 'day-route-layer';

let pmtilesRegistered = false;
if (!pmtilesRegistered) {
  try {
    const protocol = new Protocol();
    maplibregl.addProtocol('pmtiles', protocol.tile);
    pmtilesRegistered = true;
  } catch {
    // Ignore duplicate registration during HMR
  }
}


//type OfflineFlavor = 'light' | 'dark' | 'white' | 'grayscale' | 'black';

function buildOfflineStyle(mode: 'light' | 'contrast'): maplibregl.StyleSpecification {
  const isContrast = mode === 'contrast';

  return {
    version: 8,
    sources: {
      openmaptiles: {
        type: 'vector',
        url: 'pmtiles:///map/kansai.pmtiles',
        attribution: '© OpenStreetMap contributors',
      },
    },
    layers: [
      {
        id: 'background',
        type: 'background',
        paint: { 'background-color': isContrast ? '#1E242B' : '#F4F1EA' },
      },
      {
        id: 'landcover',
        type: 'fill',
        source: 'openmaptiles',
        'source-layer': 'landcover',
        paint: { 'fill-color': isContrast ? '#243028' : '#E3EBD8', 'fill-opacity': 0.7 },
      },
      {
        id: 'park',
        type: 'fill',
        source: 'openmaptiles',
        'source-layer': 'park',
        paint: { 'fill-color': isContrast ? '#233B2D' : '#D5E6C8' },
      },
      {
        id: 'landuse',
        type: 'fill',
        source: 'openmaptiles',
        'source-layer': 'landuse',
        paint: { 'fill-color': isContrast ? '#262C34' : '#ECE7DC', 'fill-opacity': 0.6 },
      },
      {
        id: 'water',
        type: 'fill',
        source: 'openmaptiles',
        'source-layer': 'water',
        paint: { 'fill-color': isContrast ? '#1B3A57' : '#A9D3EE' },
      },
      {
        id: 'waterway',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'waterway',
        paint: { 'line-color': isContrast ? '#1B3A57' : '#96C9E8', 'line-width': 1.5 },
      },
      {
        id: 'building',
        type: 'fill',
        source: 'openmaptiles',
        'source-layer': 'building',
        minzoom: 13,
        paint: {
          'fill-color': isContrast ? '#323A45' : '#DFD9CE',
          'fill-outline-color': isContrast ? '#434E5C' : '#CEC6B8',
        },
      },
      {
        id: 'roads-minor',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'transportation',
        filter: ['in', ['get', 'class'], ['literal', ['minor', 'service', 'track', 'path']]],
        paint: {
          'line-color': isContrast ? '#4B5563' : '#FFFFFF',
          'line-width': ['interpolate', ['linear'], ['zoom'], 12, 0.5, 16, 3],
        },
      },
      {
        id: 'roads-major',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'transportation',
        filter: ['in', ['get', 'class'], ['literal', ['primary', 'secondary', 'tertiary', 'trunk']]],
        paint: {
          'line-color': isContrast ? '#F59E0B' : '#FCD98D',
          'line-width': ['interpolate', ['linear'], ['zoom'], 8, 0.8, 14, 4, 16, 7],
        },
      },
      {
        id: 'roads-motorway',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'transportation',
        filter: ['==', ['get', 'class'], 'motorway'],
        paint: {
          'line-color': isContrast ? '#FB923C' : '#F3B367',
          'line-width': ['interpolate', ['linear'], ['zoom'], 6, 1, 14, 5, 16, 9],
        },
      },
      {
        id: 'rail',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'transportation',
        filter: ['in', ['get', 'class'], ['literal', ['rail', 'transit']]],
        paint: {
          'line-color': isContrast ? '#60A5FA' : '#64748B',
          'line-width': ['interpolate', ['linear'], ['zoom'], 10, 1, 15, 2.5],
          'line-dasharray': [3, 2],
        },
      },
    ],
  };
}

const MAP_STYLES: Record<
  'offlineLight' | 'offlineContrast' | 'liberty' | 'bright' | 'positron',
  { label: string; style: string | maplibregl.StyleSpecification }
> = {
  offlineLight: {
    label: '離線標準街道',
    style: buildOfflineStyle('light'),
  },
  offlineContrast: {
    label: '離線高對比交通',
    style: buildOfflineStyle('contrast'), // 或改用 'grayscale' / 'black'
  },
  liberty: {
    label: '在線 3D 街道 (OpenFreeMap)',
    style: 'https://tiles.openfreemap.org/styles/liberty',
  },
  bright: {
    label: '在線高對比 (OpenFreeMap)',
    style: 'https://tiles.openfreemap.org/styles/bright',
  },
  positron: {
    label: '在線簡約淺色 (OpenFreeMap)',
    style: 'https://tiles.openfreemap.org/styles/positron',
  },
};

type MapStyleKey = keyof typeof MAP_STYLES;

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
  const mapInstanceRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const markersByIdRef = useRef<Record<string, maplibregl.Marker>>({});

  const [mapReady, setMapReady] = useState(false);
  const [styleKey, setStyleKey] = useState<MapStyleKey>(() =>
    isOnline ? 'liberty' : 'offlineLight'
  );
  const [showAllPois, setShowAllPois] = useState(false);
  const [poiFilter, setPoiFilter] = useState<'all' | 'station' | 'sightseeing' | 'food'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPlace, setSelectedPlace] = useState<SelectedPlaceInfo | null>(null);
  const [tileWarning, setTileWarning] = useState(false);

  const currentDay = days.find((d) => d.dayNumber === selectedDayNumber) ?? days[0];
  const { events, routeCoordinates, activeVariant } = getActiveDayContent(
    currentDay,
    activeAlternates[currentDay.dayNumber]
  );

  // Helper to ensure route GeoJSON source & layer exist after style load
  const ensureRouteLayer = (map: maplibregl.Map) => {
    if (!map.getSource(ROUTE_SOURCE_ID)) {
      map.addSource(ROUTE_SOURCE_ID, {
        type: 'geojson',
        data: {
          type: 'Feature',
          properties: {},
          geometry: { type: 'LineString', coordinates: [] },
        },
      });
    }
    if (!map.getLayer(ROUTE_LAYER_ID)) {
      map.addLayer({
        id: ROUTE_LAYER_ID,
        type: 'line',
        source: ROUTE_SOURCE_ID,
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': '#1B365D',
          'line-width': 4.5,
          'line-dasharray': [2, 1.5],
          'line-opacity': 0.9,
        },
      });
    }
  };

  // Initialize MapLibre GL JS with OpenFreeMap (Free OpenStreetMap Vector Tiles)
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style: MAP_STYLES[styleKey].style,
      center: [hotel.lng, hotel.lat],
      zoom: 13.5,
      pitch: 0,
      attributionControl: { compact: true },
    });

    map.addControl(new maplibregl.NavigationControl({ showCompass: true }), 'top-right');
    map.addControl(
      new maplibregl.GeolocateControl({
        positionOptions: { enableHighAccuracy: true },
        trackUserLocation: true,
      }),
      'top-right'
    );

    map.on('style.load', () => {
      ensureRouteLayer(map);
      setTileWarning(false);
      setMapReady(true);
    });

    map.on('error', () => {
      if (!navigator.onLine) {
        setTileWarning(true);
      }
    });

    mapInstanceRef.current = map;

    return () => {
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      map.remove();
      mapInstanceRef.current = null;
      setMapReady(false);
    };
  }, [hotel.lat, hotel.lng]);

  // Switch map style dynamically
  const handleStyleChange = (nextKey: MapStyleKey) => {
    setStyleKey(nextKey);
    const map = mapInstanceRef.current;
    if (map) {
      setMapReady(false);
      map.setStyle(MAP_STYLES[nextKey].style);
    }
  };

  // Render vector route polyline & custom Google-Maps-style pins
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];
    markersByIdRef.current = {};

    const createPinEl = (label: string, color: string, isHotel = false) => {
      const el = document.createElement('div');
      el.style.cssText = `
        display:flex;align-items:center;justify-content:center;
        min-width:${isHotel ? '36px' : '28px'};height:${isHotel ? '36px' : '28px'};
        padding:0 7px;border-radius:9999px;
        background:${color};color:#fff;font-weight:800;font-size:12px;
        border:2.5px solid #fff;box-shadow:0 3px 10px rgba(0,0,0,0.38);
        cursor:pointer;white-space:nowrap;
      `;
      el.textContent = label;
      return el;
    };

    // Always render Hotel base marker
    const hotelEl = createPinEl('宿', '#7C2D12', true);
    hotelEl.addEventListener('click', () => {
      setSelectedPlace({
        title: hotel.name,
        subtitle: hotel.nameJp,
        badge: '住宿基地',
        badgeColor: '#7C2D12',
        description: hotel.addressDisplay,
        hint: '日常：JR 今宮西口（3 分鐘）｜機場：南海新今宮（12 分鐘）',
        lat: hotel.lat,
        lng: hotel.lng,
      });
    });

    const hotelMarker = new maplibregl.Marker({ element: hotelEl })
      .setLngLat([hotel.lng, hotel.lat])
      .addTo(map);
    markersRef.current.push(hotelMarker);
    markersByIdRef.current['hotel-base'] = hotelMarker;

    const bounds = new maplibregl.LngLatBounds([hotel.lng, hotel.lat], [hotel.lng, hotel.lat]);

    const q = searchQuery.trim().toLowerCase();

    if (showAllPois || q.length > 0) {
      if (mapReady && map.getSource(ROUTE_SOURCE_ID)) {
        (map.getSource(ROUTE_SOURCE_ID) as maplibregl.GeoJSONSource).setData({
          type: 'Feature',
          properties: {},
          geometry: { type: 'LineString', coordinates: [] },
        });
      }

      const filteredPois = pointsOfInterest.filter((poi) => {
        if (poi.id === 'poi-hotel') return false;
        if (poiFilter === 'station' && poi.category !== 'station' && poi.category !== 'transit') {
          return false;
        }
        if (poiFilter === 'sightseeing' && poi.category !== 'sightseeing') return false;
        if (poiFilter === 'food' && poi.category !== 'food' && poi.category !== 'shopping') {
          return false;
        }
        if (q) {
          return `${poi.name} ${poi.nameEn || ''} ${poi.description || ''}`
            .toLowerCase()
            .includes(q);
        }
        return true;
      });

      filteredPois.forEach((poi) => {
        const color =
          poi.category === 'station' || poi.category === 'transit'
            ? '#0F4C81'
            : poi.category === 'food'
              ? '#B45309'
              : poi.category === 'flight'
                ? '#1B365D'
                : '#2A6F4E';
        const badgeLabel =
          poi.category === 'station' || poi.category === 'transit'
            ? '車站'
            : poi.category === 'food'
              ? '美食'
              : poi.category === 'flight'
                ? '機場'
                : '景點';

        const el = createPinEl(badgeLabel.slice(0, 1), color);
        el.addEventListener('click', () => {
          setSelectedPlace({
            title: poi.name,
            subtitle: poi.nameEn,
            badge: badgeLabel,
            badgeColor: color,
            description: poi.description,
            hint: poi.exitHint,
            lat: poi.lat,
            lng: poi.lng,
          });
        });

        const marker = new maplibregl.Marker({ element: el })
          .setLngLat([poi.lng, poi.lat])
          .addTo(map);
        markersRef.current.push(marker);
        markersByIdRef.current[poi.id] = marker;
        bounds.extend([poi.lng, poi.lat]);
      });

      if (!focusTarget && filteredPois.length > 0) {
        map.fitBounds(bounds, { padding: 48, maxZoom: 13.5, duration: 500 });
      }
    } else {
      const lineColor = activeVariant ? '#C83E2B' : currentDay.themeColor;

      if (mapReady && map.getSource(ROUTE_SOURCE_ID)) {
        const lngLatRoute = routeCoordinates.map(([lat, lng]) => [lng, lat] as [number, number]);
        (map.getSource(ROUTE_SOURCE_ID) as maplibregl.GeoJSONSource).setData({
          type: 'Feature',
          properties: {},
          geometry: { type: 'LineString', coordinates: lngLatRoute },
        });
        if (map.getLayer(ROUTE_LAYER_ID)) {
          map.setPaintProperty(ROUTE_LAYER_ID, 'line-color', lineColor);
        }
      }

      events.forEach((ev, idx) => {
        if (typeof ev.lat !== 'number' || typeof ev.lng !== 'number') return;
        const el = createPinEl(`${idx + 1}`, lineColor);
        el.addEventListener('click', () => {
          setSelectedPlace({
            title: ev.title,
            subtitle: `${ev.timeWindow} ${ev.timezone || ''}・${ev.locationName}`,
            badge: `第 ${idx + 1} 站`,
            badgeColor: lineColor,
            description: ev.summary,
            hint: ev.estimatedCostJpy || ev.foodNotes,
            lat: ev.lat!,
            lng: ev.lng!,
          });
        });

        const marker = new maplibregl.Marker({ element: el })
          .setLngLat([ev.lng, ev.lat])
          .addTo(map);
        markersRef.current.push(marker);
        markersByIdRef.current[ev.id] = marker;
        bounds.extend([ev.lng, ev.lat]);
      });

      if (!focusTarget && !bounds.isEmpty()) {
        map.fitBounds(bounds, { padding: 48, maxZoom: 14.5, duration: 500 });
      }
    }
  }, [
    mapReady,
    currentDay,
    events,
    routeCoordinates,
    activeVariant,
    showAllPois,
    poiFilter,
    searchQuery,
    pointsOfInterest,
    hotel,
    focusTarget,
  ]);

  // Focus specific coordinate when triggered from Itinerary
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !focusTarget) return;
    setShowAllPois(false);
    setSearchQuery('');
    map.flyTo({ center: [focusTarget.lng, focusTarget.lat], zoom: 15.5, pitch: 30, duration: 650 });

    const matchedEv = events.find((e) => e.id === focusTarget.eventId);
    if (matchedEv && typeof matchedEv.lat === 'number' && typeof matchedEv.lng === 'number') {
      setSelectedPlace({
        title: matchedEv.title,
        subtitle: `${matchedEv.timeWindow} ${matchedEv.timezone || ''}・${matchedEv.locationName}`,
        badge: currentDay.displayDate,
        badgeColor: currentDay.themeColor,
        description: matchedEv.summary,
        hint: matchedEv.estimatedCostJpy || matchedEv.foodNotes,
        lat: matchedEv.lat,
        lng: matchedEv.lng,
      });
    } else if (focusTarget.eventId === 'hotel-base') {
      setSelectedPlace({
        title: hotel.name,
        subtitle: hotel.nameJp,
        badge: '住宿基地',
        badgeColor: '#7C2D12',
        description: hotel.addressDisplay,
        hint: '日常：JR 今宮西口（3 分鐘）',
        lat: hotel.lat,
        lng: hotel.lng,
      });
    }
  }, [focusTarget]);

  const panToPoint = (lat: number, lng: number, zoom = 15.5) => {
    const map = mapInstanceRef.current;
    if (!map) return;
    map.flyTo({ center: [lng, lat], zoom, pitch: 30, duration: 550 });
  };

  return (
    <div className="space-y-3 pb-6">
      {/* Google-Maps-Style Top Search & Day Filter Card */}
      <div className="bg-white rounded-2xl border border-[#DED8CA] p-2.5 shadow-xs space-y-2">
        {/* Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="搜尋關西地點、車站、餐廳（例：清水寺、六甲、新今宮）"
            className="w-full pl-9 pr-8 py-2 rounded-xl bg-[#F8F6F1] border border-[#E2DDD2] text-xs text-[#141E2E] placeholder:text-[#94A3B8]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748B]"
              aria-label="清除搜尋"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Day / All POIs Switcher */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => {
              setShowAllPois(true);
              setSelectedPlace(null);
            }}
            className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-bold border ${
              showAllPois
                ? 'bg-[#141E2E] text-white border-[#141E2E]'
                : 'bg-[#F8F6F1] text-[#334155] border-[#D8D2C5]'
            }`}
          >
            全部地標
          </button>
          {days.map((day) => {
            const active = !showAllPois && !searchQuery && day.dayNumber === currentDay.dayNumber;
            return (
              <button
                key={day.dayNumber}
                type="button"
                onClick={() => {
                  setShowAllPois(false);
                  setSearchQuery('');
                  setSelectedPlace(null);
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

        {/* Category Filter Pills when viewing All POIs or Searching */}
        {(showAllPois || searchQuery) && (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-0.5">
            {[
              { id: 'all', label: '全部類型' },
              { id: 'station', label: '車站／交通' },
              { id: 'sightseeing', label: '景點' },
              { id: 'food', label: '美食／手信' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setPoiFilter(f.id as typeof poiFilter)}
                className={`shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                  poiFilter === f.id
                    ? 'bg-[#2A6F4E] text-white border-[#2A6F4E]'
                    : 'bg-white text-[#475569] border-[#D8D2C5]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        )}

        {/* Quick-Center Hotel & Map Style Switcher */}
        <div className="flex items-center justify-between gap-2 text-xs px-1">
          <div className="flex items-center gap-1">
            <Layers className="w-3.5 h-3.5 text-[#546070]" />
            <select
              value={styleKey}
              onChange={(e) => handleStyleChange(e.target.value as MapStyleKey)}
              className="text-[11px] font-bold text-[#141E2E] bg-[#F8F6F1] border border-[#D8D2C5] rounded-lg px-2 py-1"
              aria-label="地圖圖層風格"
            >
              {Object.entries(MAP_STYLES).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            onClick={() => {
              panToPoint(hotel.lat, hotel.lng, 16);
              setSelectedPlace({
                title: hotel.name,
                subtitle: hotel.nameJp,
                badge: '住宿基地',
                badgeColor: '#7C2D12',
                description: hotel.addressDisplay,
                hint: '日常：JR 今宮西口（3 分鐘）',
                lat: hotel.lat,
                lng: hotel.lng,
              });
            }}
            className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FEF0E8] text-[#7C2D12] border border-[#F6C8AF] font-bold"
          >
            <BedDouble className="w-3.5 h-3.5" />
            定位酒店
          </button>
        </div>
      </div>

      {/* Offline Tile Notice */}
      {(!isOnline || tileWarning) && (
        <div className="flex items-start gap-2 bg-[#FFFBEB] border border-[#FCD34D] rounded-xl p-2.5 text-xs text-[#92400E]">
          <WifiOff className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            目前處於離線或向量圖磚未快取狀態：路線與座標點仍可正常點擊，亦建議直接開啟下方**「內置離線車站步行圖」**查看出口細節。
          </span>
        </div>
      )}

      {/* Interactive MapLibre GL Vector Map Container */}
      <div className="relative rounded-2xl overflow-hidden border border-[#DED8CA] shadow-sm bg-[#EAE6DC]">
        <div ref={mapContainerRef} className="w-full h-[380px] sm:h-[440px] z-10" />

        {/* Reset Bounds Button */}
        <button
          type="button"
          onClick={() => {
            const map = mapInstanceRef.current;
            if (!map) return;
            const b = new maplibregl.LngLatBounds([hotel.lng, hotel.lat], [hotel.lng, hotel.lat]);
            if (showAllPois) {
              pointsOfInterest.forEach((p) => b.extend([p.lng, p.lat]));
            } else {
              routeCoordinates.forEach(([lat, lng]) => b.extend([lng, lat]));
            }
            map.fitBounds(b, { padding: 48, maxZoom: 14, duration: 500 });
          }}
          className="absolute bottom-3 right-3 z-20 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/95 text-[#141E2E] border border-[#D8D2C5] shadow-md text-xs font-bold hover:bg-white"
        >
          <LocateFixed className="w-3.5 h-3.5 text-[#1B365D]" />
          重設視野
        </button>

        {/* Google-Maps-Style Floating Place Detail Sheet */}
        {selectedPlace && (
          <div className="absolute bottom-3 left-3 right-28 sm:right-32 z-20 bg-white/98 backdrop-blur-md rounded-2xl border border-[#DED8CA] shadow-xl p-3 text-xs space-y-1.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <span
                  className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold text-white mb-1"
                  style={{ backgroundColor: selectedPlace.badgeColor }}
                >
                  {selectedPlace.badge}
                </span>
                <h4 className="text-sm font-extrabold text-[#141E2E] leading-tight truncate">
                  {selectedPlace.title}
                </h4>
                {selectedPlace.subtitle && (
                  <p className="text-[11px] text-[#64748B] truncate">{selectedPlace.subtitle}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSelectedPlace(null)}
                className="p-1 rounded-lg hover:bg-[#F3EFE6] text-[#64748B]"
                aria-label="關閉地點資訊"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {selectedPlace.description && (
              <p className="text-[11px] text-[#334155] line-clamp-2">{selectedPlace.description}</p>
            )}
            {selectedPlace.hint && (
              <p className="text-[11px] font-semibold text-[#2A6F4E] line-clamp-1">
                {selectedPlace.hint}
              </p>
            )}
            <div className="pt-1 flex items-center gap-2">
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${selectedPlace.lat},${selectedPlace.lng}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#1B365D] text-white font-bold text-[11px]"
              >
                <ExternalLink className="w-3 h-3" />
                Google Maps 導航
              </a>
            </div>
          </div>
        )}
      </div>

      {/* Synced Event Pins List for Active Day */}
      {!showAllPois && !searchQuery && (
        <div className="bg-white rounded-2xl border border-[#DED8CA] p-3 shadow-xs space-y-2">
          <h3 className="text-xs font-extrabold text-[#475569] uppercase tracking-wide flex items-center gap-1.5">
            <Navigation className="w-3.5 h-3.5 text-[#1B365D]" />
            當日站點導航（點擊定位並顯示詳情）
          </h3>
          <div className="space-y-1.5">
            {events.map((ev, idx) => {
              const hasCoord = typeof ev.lat === 'number' && typeof ev.lng === 'number';
              return (
                <button
                  key={ev.id}
                  type="button"
                  disabled={!hasCoord}
                  onClick={() => {
                    if (!hasCoord) return;
                    panToPoint(ev.lat!, ev.lng!, 15.5);
                    setSelectedPlace({
                      title: ev.title,
                      subtitle: `${ev.timeWindow} ${ev.timezone || ''}・${ev.locationName}`,
                      badge: `第 ${idx + 1} 站`,
                      badgeColor: activeVariant ? '#C83E2B' : currentDay.themeColor,
                      description: ev.summary,
                      hint: ev.estimatedCostJpy || ev.foodNotes,
                      lat: ev.lat!,
                      lng: ev.lng!,
                    });
                  }}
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
