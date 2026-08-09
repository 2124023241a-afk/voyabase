import { addDaysToDate } from "./residency-dates";
import { daysBetween } from "./stay-utils";
import type { Stay } from "./types";

export interface TravelDayCount {
  countryCode: string;
  countryName: string;
  actualDays: number;
  plannedDays: number;
  totalDays: number;
}

export interface FeieProgress {
  bestWindowStart: string | null;
  bestWindowEnd: string | null;
  bestDays: number;
  currentWindowDays: number;
  progressPercent: number;
  projectedCompletionDate: string | null;
}

export const FEIE_MIN_DAYS = 330;
export const FEIE_WINDOW_DAYS = 365;

export function isActualStay(stay: Stay, today: string): boolean {
  return stay.startDate <= today;
}

export function clipStayToWindow(
  stay: Pick<Stay, "startDate" | "endDate">,
  windowStart: string,
  windowEnd: string,
): { from: string; to: string } | null {
  const from = stay.startDate < windowStart ? windowStart : stay.startDate;
  const to = stay.endDate > windowEnd ? windowEnd : stay.endDate;
  if (from > to) return null;
  return { from, to };
}

export function inclusiveDays(from: string, to: string): number {
  return Math.max(0, daysBetween(from, to) + 1);
}

export function coveredDaysInWindow(
  stays: Pick<Stay, "startDate" | "endDate">[],
  windowStart: string,
  windowEnd: string,
): number {
  const intervals = stays
    .map((stay) => clipStayToWindow(stay, windowStart, windowEnd))
    .filter((item): item is { from: string; to: string } => item !== null)
    .sort((a, b) => a.from.localeCompare(b.from) || a.to.localeCompare(b.to));

  if (intervals.length === 0) return 0;

  let days = 0;
  let current = intervals[0];
  for (const next of intervals.slice(1)) {
    if (next.from <= addDaysToDate(current.to, 1)) {
      if (next.to > current.to) {
        current = { from: current.from, to: next.to };
      }
    } else {
      days += inclusiveDays(current.from, current.to);
      current = next;
    }
  }
  days += inclusiveDays(current.from, current.to);
  return days;
}

export function travelDayCounts(
  stays: Stay[],
  today: string,
  windowDays = 365,
): TravelDayCount[] {
  const windowStart = addDaysToDate(today, -(windowDays - 1));
  const plannedStart = addDaysToDate(today, 1);
  const plannedEnd = addDaysToDate(today, windowDays);
  const byCountry = new Map<string, TravelDayCount>();

  for (const stay of stays) {
    const countryCode = stay.countryCode.toUpperCase();
    let entry = byCountry.get(countryCode);
    if (!entry) {
      entry = {
        countryCode,
        countryName: stay.country || countryCode,
        actualDays: 0,
        plannedDays: 0,
        totalDays: 0,
      };
      byCountry.set(countryCode, entry);
    }

    if (isActualStay(stay, today)) {
      const clipped = clipStayToWindow(stay, windowStart, today);
      if (clipped) entry.actualDays += inclusiveDays(clipped.from, clipped.to);
    } else {
      const clipped = clipStayToWindow(stay, plannedStart, plannedEnd);
      if (clipped) entry.plannedDays += inclusiveDays(clipped.from, clipped.to);
    }
  }

  for (const entry of byCountry.values()) {
    entry.totalDays = entry.actualDays + entry.plannedDays;
  }

  return Array.from(byCountry.values()).sort(
    (a, b) =>
      b.totalDays - a.totalDays ||
      a.countryName.localeCompare(b.countryName),
  );
}

export function projectedThresholdDate(
  stays: Stay[],
  today: string,
  countryCode: string,
  thresholdDays: number,
): string | null {
  const code = countryCode.toUpperCase();
  const relevant = stays.filter(
    (stay) => stay.countryCode.toUpperCase() === code,
  );

  function daysInWindowEndingAt(endDate: string): number {
    const start = addDaysToDate(endDate, -(FEIE_WINDOW_DAYS - 1));
    const started = relevant.filter((stay) => stay.startDate <= endDate);
    return coveredDaysInWindow(started, start, endDate);
  }

  if (daysInWindowEndingAt(today) >= thresholdDays) return today;
  for (let offset = 1; offset <= FEIE_WINDOW_DAYS; offset++) {
    const candidate = addDaysToDate(today, offset);
    if (daysInWindowEndingAt(candidate) >= thresholdDays) return candidate;
  }
  return null;
}

export function feieProgress(stays: Stay[], today: string): FeieProgress {
  const abroad = stays.filter(
    (stay) => stay.countryCode.toUpperCase() !== "US",
  );
  const currentWindowStart = addDaysToDate(today, -(FEIE_WINDOW_DAYS - 1));

  let bestDays = 0;
  let bestWindowStart: string | null = null;
  let bestWindowEnd: string | null = null;
  for (let offset = 0; offset < FEIE_WINDOW_DAYS; offset++) {
    const end = addDaysToDate(today, -(FEIE_WINDOW_DAYS - 1) + offset);
    const start = addDaysToDate(end, -(FEIE_WINDOW_DAYS - 1));
    const started = abroad.filter((stay) => stay.startDate <= end);
    const days = coveredDaysInWindow(started, start, end);
    if (days > bestDays) {
      bestDays = days;
      bestWindowStart = start;
      bestWindowEnd = end;
    }
  }

  let projectedCompletionDate: string | null = null;
  const lastStayEnd =
    stays.length > 0
      ? stays.reduce((latest, stay) =>
          stay.endDate > latest ? stay.endDate : latest,
          stays[0].endDate,
        )
      : today;
  const horizon = addDaysToDate(lastStayEnd, FEIE_WINDOW_DAYS);
  const horizonDays = daysBetween(today, horizon);
  for (let offset = 0; offset <= horizonDays; offset++) {
    const end = addDaysToDate(today, offset);
    const start = addDaysToDate(end, -(FEIE_WINDOW_DAYS - 1));
    const started = abroad.filter((stay) => stay.startDate <= end);
    const days = coveredDaysInWindow(started, start, end);
    if (days >= FEIE_MIN_DAYS) {
      projectedCompletionDate = end;
      break;
    }
  }

  return {
    bestWindowStart,
    bestWindowEnd,
    bestDays,
    currentWindowDays: coveredDaysInWindow(
      abroad.filter((stay) => stay.startDate <= today),
      currentWindowStart,
      today,
    ),
    progressPercent: Math.min(100, (bestDays / FEIE_MIN_DAYS) * 100),
    projectedCompletionDate,
  };
}
