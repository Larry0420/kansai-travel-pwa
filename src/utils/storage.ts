import { useState, useEffect, useCallback } from 'react';
import rawTripData from '../data/tripData.json';
import { TripData, FlightBooking, HotelBooking, DayPlan } from '../types/trip';

export const tripData = rawTripData as TripData;

export interface ExpenseEntry {
  id: string;
  dayNumber: number;
  title: string;
  amount: number;
  currency: 'JPY' | 'HKD';
  category: 'food' | 'transit' | 'admission' | 'shopping' | 'other';
  createdAt: string;
}

export interface CustomChecklistItem {
  id: string;
  group: 'pretrip' | 'packing' | 'departure';
  text: string;
  detail?: string;
}

export interface UserTripState {
  // Flight overrides keyed by flight id
  flightOverrides: Record<string, Partial<FlightBooking>>;
  // Hotel overrides
  hotelOverride: Partial<HotelBooking>;
  // Active alternate route per dayNumber (null = default route)
  activeAlternates: Record<number, string | null>;
  // Whether Day 3 (12/2 Rokko) and Day 5 (12/4 Osaka) are swapped due to weather
  isRokkoOsakaSwapped: boolean;
  // Checklist checked status by item id
  checkedItems: Record<string, boolean>;
  // User-added checklist items
  customChecklistItems: CustomChecklistItem[];
  // Exchange rate HKD per 1 JPY (default 0.05 -> ¥100 = HK$5)
  exchangeRate: number;
  // Personal expense tracker entries
  expenses: ExpenseEntry[];
}

const STORAGE_KEY = 'kansai_pwa_state_v1';

const getInitialState = (): UserTripState => {
  const defaultChecked: Record<string, boolean> = {};
  tripData.checklists.forEach((item) => {
    if (item.defaultChecked) defaultChecked[item.id] = true;
  });

  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved) as Partial<UserTripState>;
      return {
        flightOverrides: parsed.flightOverrides ?? {},
        hotelOverride: parsed.hotelOverride ?? {},
        activeAlternates: parsed.activeAlternates ?? {},
        isRokkoOsakaSwapped: parsed.isRokkoOsakaSwapped ?? false,
        checkedItems: { ...defaultChecked, ...(parsed.checkedItems ?? {}) },
        customChecklistItems: parsed.customChecklistItems ?? [],
        exchangeRate: parsed.exchangeRate ?? tripData.meta.defaultExchangeRate,
        expenses: parsed.expenses ?? [],
      };
    }
  } catch {
    // Ignore storage read failure in restricted environments
  }

  return {
    flightOverrides: {},
    hotelOverride: {},
    activeAlternates: {},
    isRokkoOsakaSwapped: false,
    checkedItems: defaultChecked,
    customChecklistItems: [],
    exchangeRate: tripData.meta.defaultExchangeRate,
    expenses: [],
  };
};

export function useTripState() {
  const [state, setState] = useState<UserTripState>(getInitialState);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }, [state]);

  const updateFlight = useCallback((id: string, patch: Partial<FlightBooking>) => {
    setState((prev) => ({
      ...prev,
      flightOverrides: {
        ...prev.flightOverrides,
        [id]: { ...(prev.flightOverrides[id] ?? {}), ...patch },
      },
    }));
  }, []);

  const updateHotel = useCallback((patch: Partial<HotelBooking>) => {
    setState((prev) => ({
      ...prev,
      hotelOverride: { ...prev.hotelOverride, ...patch },
    }));
  }, []);

  const setDayAlternate = useCallback((dayNumber: number, altId: string | null) => {
    setState((prev) => ({
      ...prev,
      activeAlternates: {
        ...prev.activeAlternates,
        [dayNumber]: altId,
      },
    }));
  }, []);

  const toggleRokkoOsakaSwap = useCallback(() => {
    setState((prev) => ({
      ...prev,
      isRokkoOsakaSwapped: !prev.isRokkoOsakaSwapped,
    }));
  }, []);

  const toggleChecklistItem = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      checkedItems: {
        ...prev.checkedItems,
        [id]: !prev.checkedItems[id],
      },
    }));
  }, []);

  const addCustomChecklistItem = useCallback(
    (group: 'pretrip' | 'packing' | 'departure', text: string, detail?: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      const newItem: CustomChecklistItem = {
        id: `custom-${Date.now()}`,
        group,
        text: trimmed,
        detail: detail?.trim() || undefined,
      };
      setState((prev) => ({
        ...prev,
        customChecklistItems: [...prev.customChecklistItems, newItem],
      }));
    },
    []
  );

  const removeCustomChecklistItem = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      customChecklistItems: prev.customChecklistItems.filter((i) => i.id !== id),
    }));
  }, []);

  const setExchangeRate = useCallback((rate: number) => {
    if (Number.isFinite(rate) && rate > 0) {
      setState((prev) => ({ ...prev, exchangeRate: rate }));
    }
  }, []);

  const addExpense = useCallback((entry: Omit<ExpenseEntry, 'id' | 'createdAt'>) => {
    const newEntry: ExpenseEntry = {
      ...entry,
      id: `exp-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      expenses: [newEntry, ...prev.expenses],
    }));
  }, []);

  const removeExpense = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      expenses: prev.expenses.filter((e) => e.id !== id),
    }));
  }, []);

  const resetAll = useCallback(() => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    setState(getInitialState());
  }, []);

  return {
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
    resetAll,
  };
}

/**
 * Resolve effective days array taking Rokko (Day 3) <-> Osaka (Day 5) weather swap into account.
 * Note: Date & displayDate stay attached to the calendar day, while title/region/events/routes swap cleanly.
 */
export function getEffectiveDays(isSwapped: boolean): DayPlan[] {
  const days = tripData.days;
  if (!isSwapped) return days;

  const d3 = days.find((d) => d.dayNumber === 3)!;
  const d5 = days.find((d) => d.dayNumber === 5)!;

  return days.map((day) => {
    if (day.dayNumber === 3) {
      return {
        ...d5,
        dayNumber: 3,
        date: d3.date,
        displayDate: d3.displayDate,
        swappableWithDay: 5,
        swapHint: '已啟用天氣對調：今日改行大阪市區，12/4 才上六甲山（再按一次可還原）',
      };
    }
    if (day.dayNumber === 5) {
      return {
        ...d3,
        dayNumber: 5,
        date: d5.date,
        displayDate: d5.displayDate,
        swappableWithDay: 3,
        swapHint: '已啟用天氣對調：今日補行神戶六甲山（再按一次可還原）',
      };
    }
    return day;
  });
}

export function getActiveDayContent(day: DayPlan, activeAlternateId: string | null | undefined) {
  if (activeAlternateId && day.alternates) {
    const found = day.alternates.find((a) => a.id === activeAlternateId);
    if (found) {
      return {
        events: found.events,
        routeCoordinates: found.routeCoordinates,
        activeVariant: found,
      };
    }
  }
  return {
    events: day.defaultEvents,
    routeCoordinates: day.defaultRouteCoordinates,
    activeVariant: null,
  };
}
