export type CategoryType = 'flight' | 'transit' | 'hotel' | 'sightseeing' | 'food' | 'shopping' | 'alert';

export interface LatLngPoint {
  id: string;
  name: string;
  nameEn?: string;
  lat: number;
  lng: number;
  category: CategoryType | 'station';
  description?: string;
  exitHint?: string;
}

export interface TimelineEvent {
  id: string;
  timeWindow: string;
  timezone?: 'JST' | 'HKT';
  title: string;
  category: CategoryType;
  locationName: string;
  locationId?: string;
  lat?: number;
  lng?: number;
  summary: string;
  transitDetail?: string;
  estimatedCostJpy?: string;
  foodNotes?: string;
  tips?: string[];
  warning?: string;
  bookingRefId?: string;
  offlineMapAsset?: string;
}

export interface RouteVariant {
  id: string;
  label: string;
  badge: string;
  description: string;
  events: TimelineEvent[];
  routeCoordinates: [number, number][];
}

export interface DayPlan {
  dayNumber: number;
  date: string; // YYYY-MM-DD
  displayDate: string; // e.g. 11/30（一）
  title: string;
  region: string;
  themeColor: string;
  weatherSummary: string;
  swappableWithDay?: number;
  swapHint?: string;
  defaultEvents: TimelineEvent[];
  defaultRouteCoordinates: [number, number][];
  alternates?: RouteVariant[];
}

export interface FlightBooking {
  id: string;
  airline: string;
  apiSource: string;
  flightNumber: string;
  direction: 'outbound' | 'return';
  departAirport: string;
  departTerminal: string;
  departTime: string;
  departTimezone: string;
  arriveAirport: string;
  arriveTerminal: string;
  arriveTime: string;
  arriveTimezone: string;
  displayPriceHkd: number;
  actualPaidHkd: number | null;
  pnrCode: string;
  ticketNumber: string;
  baggageAllowance: string;
  seat: string;
  status: 'quote' | 'confirmed' | 'checked_in';
  notes: string[];
}

export interface HotelBooking {
  id: string;
  name: string;
  nameJp: string;
  sourcePlatform: string;
  listingId: string;
  confirmationCode: string;
  checkInDate: string;
  checkOutDate: string;
  nights: number;
  guests: number;
  roomSpec: string;
  addressDisplay: string;
  addressDiscrepancyNote: string;
  lat: number;
  lng: number;
  contactPhone: string;
  displayPriceHkd: number;
  actualPaidHkd: number | null;
  status: 'quote' | 'confirmed';
  lateCheckInConfirmed: boolean;
  luggageStorageConfirmed: boolean;
  amenities: string[];
  stationAccess: {
    station: string;
    exit: string;
    walkTime: string;
    distance: string;
    useCase: string;
    mapAsset: string;
    warning?: string;
  }[];
}

export interface BudgetLineItem {
  id: string;
  category: 'accommodation' | 'flight' | 'transit' | 'admission' | 'food';
  label: string;
  minJpy: number;
  maxJpy: number;
  fixedHkd?: number;
  notes: string;
}

export interface PassRecommendation {
  id: string;
  name: string;
  priceInfo: string;
  verdict: 'recommended' | 'conditional' | 'skip';
  verdictLabel: string;
  reason: string;
}

export interface WeatherRegionInfo {
  id: string;
  region: string;
  tempRange: string;
  elevation?: string;
  conditions: string;
  clothingAdvice: string;
}

export interface ChecklistItem {
  id: string;
  group: 'pretrip' | 'packing' | 'departure';
  text: string;
  detail?: string;
  priority?: 'high' | 'normal';
  defaultChecked?: boolean;
}

export interface EmergencyContact {
  id: string;
  label: string;
  sublabel: string;
  phone: string;
  hours: string;
  category: 'emergency' | 'travel' | 'airline' | 'hotel';
  notes?: string;
}

export interface OfflineAssetDoc {
  id: string;
  title: string;
  subtitle: string;
  type: 'image' | 'pdf';
  path: string;
}

export interface TripData {
  meta: {
    title: string;
    dateRange: string;
    travellers: string;
    baseCurrency: 'HKD';
    localCurrency: 'JPY';
    defaultExchangeRate: number; // HKD per 1 JPY (0.05 => ¥100 = HK$5)
    simStatus: string;
    lastUpdated: string;
  };
  flights: FlightBooking[];
  hotel: HotelBooking;
  pointsOfInterest: LatLngPoint[];
  days: DayPlan[];
  budget: {
    items: BudgetLineItem[];
    passRecommendations: PassRecommendation[];
    summaryNote: string;
  };
  weather: WeatherRegionInfo[];
  checklists: ChecklistItem[];
  emergencyContacts: EmergencyContact[];
  offlineAssets: OfflineAssetDoc[];
}
