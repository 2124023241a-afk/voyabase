import { addDaysToDate } from "./residency-dates";
import { todayInTimezone } from "./stay-utils";
import type { Stay } from "./types";

export interface PendingStayImport {
  city?: string;
  country?: string;
  countryCode?: string;
  startDate?: string;
  endDate?: string;
  visaType?: Stay["visaType"];
  visaDaysLeft?: number;
  budgetCurrency?: Stay["budgetCurrency"];
  budgetAmount?: number;
  notes?: string;
}

const PENDING_STAY_KEY = "voyabase:pending-stay-import:v1";

export function savePendingStay(stay: PendingStayImport): void {
  savePendingStays([stay]);
}

export function savePendingStays(stays: PendingStayImport[]): void {
  if (typeof window === "undefined") return;
  if (stays.length === 0) return;
  try {
    window.localStorage.setItem(PENDING_STAY_KEY, JSON.stringify(stays));
  } catch {
    // The workbench still works without localStorage persistence.
  }
}

export function peekPendingStays(): PendingStayImport[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(PENDING_STAY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as PendingStayImport[]) : [];
  } catch {
    return [];
  }
}

export function takePendingStay(): PendingStayImport | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(PENDING_STAY_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed) || parsed.length === 0) {
      window.localStorage.removeItem(PENDING_STAY_KEY);
      return null;
    }
    const [next, ...rest] = parsed as PendingStayImport[];
    if (rest.length > 0) {
      window.localStorage.setItem(PENDING_STAY_KEY, JSON.stringify(rest));
    } else {
      window.localStorage.removeItem(PENDING_STAY_KEY);
    }
    return next;
  } catch {
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(PENDING_STAY_KEY);
    }
    return null;
  }
}

export function defaultPlanDates(days = 30): {
  startDate: string;
  endDate: string;
} {
  const startDate = todayInTimezone("UTC");
  return {
    startDate,
    endDate: addDaysToDate(startDate, days),
  };
}
