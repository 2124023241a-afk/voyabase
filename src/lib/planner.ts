import { addDaysToDate } from "./residency-dates";
import { analyzeResidency } from "./residency";
import { daysBetween } from "./stay-utils";
import { coveredDaysInWindow } from "./travel-days";
import { maxStayDays } from "./visa";
import type { Nationality, Stay, VisaType } from "./types";

export const SCHENGEN_CODES = new Set([
  "AT",
  "BE",
  "BG",
  "CH",
  "CZ",
  "DE",
  "DK",
  "EE",
  "ES",
  "FI",
  "FR",
  "GR",
  "HR",
  "HU",
  "IS",
  "IT",
  "LI",
  "LT",
  "LU",
  "LV",
  "MT",
  "NL",
  "NO",
  "PL",
  "PT",
  "RO",
  "SE",
  "SI",
  "SK",
]);

export const SCHENGEN_WINDOW_DAYS = 180;
export const SCHENGEN_LIMIT_DAYS = 90;

export type PlannerLevel = "clear" | "watch" | "breach";
export type PlannerCheckKind = "schengen" | "visa" | "residency";

export interface PlannerCheck {
  kind: PlannerCheckKind;
  level: PlannerLevel;
  countryCode?: string;
  days: number;
  limit: number;
  breachDate?: string | null;
}

export interface PlannerResult {
  checks: PlannerCheck[];
  schengen: {
    usedDays: number;
    limit: number;
    remainingDays: number;
  };
}

export function isSchengenCountry(countryCode: string): boolean {
  return SCHENGEN_CODES.has(countryCode.toUpperCase());
}

function levelFor(days: number, limit: number): PlannerLevel {
  if (limit <= 0) return "clear";
  if (days > limit) return "breach";
  if (days >= limit * 0.85) return "watch";
  return "clear";
}

function inclusiveDays(from: string, to: string): number {
  return Math.max(0, daysBetween(from, to) + 1);
}

function schengenUsageEndingAt(
  stays: Stay[],
  endDate: string,
): number {
  const windowStart = addDaysToDate(endDate, -(SCHENGEN_WINDOW_DAYS - 1));
  const relevant = stays.filter((stay) => isSchengenCountry(stay.countryCode));
  return coveredDaysInWindow(relevant, windowStart, endDate);
}

export function schengenUsedDays(stays: Stay[], today: string): number {
  return schengenUsageEndingAt(stays, today);
}

export function planTrip(input: {
  existingStays: Stay[];
  draft: {
    countryCode: string;
    startDate: string;
    endDate: string;
    visaType: VisaType;
  };
  nationality?: Nationality;
  today: string;
}): PlannerResult {
  const { existingStays, draft, today } = input;
  const code = draft.countryCode.toUpperCase();
  const draftStay: Stay = {
    id: "planner-draft",
    city: "",
    country: code,
    countryCode: code,
    startDate: draft.startDate,
    endDate: draft.endDate,
    visaType: draft.visaType,
    visaDaysLeft: 0,
    budgetCurrency: "USD",
    budgetAmount: 0,
    notes: "",
  };
  const combined = [...existingStays, draftStay];
  const checks: PlannerCheck[] = [];

  // Schengen 90/180: walk every day of the draft and find the peak usage in
  // the 180-day window ending on that day.
  if (isSchengenCountry(code)) {
    let peakDays = 0;
    let breachDate: string | null = null;
    const span = Math.max(0, daysBetween(draft.startDate, draft.endDate));
    const step = span > 400 ? Math.ceil(span / 400) : 1;
    for (let offset = 0; offset <= span; offset += step) {
      const endDate = addDaysToDate(draft.startDate, offset);
      const used = schengenUsageEndingAt(combined, endDate);
      if (used > peakDays) peakDays = used;
      if (used > SCHENGEN_LIMIT_DAYS && !breachDate) breachDate = endDate;
    }
    checks.push({
      kind: "schengen",
      level: levelFor(peakDays, SCHENGEN_LIMIT_DAYS),
      days: peakDays,
      limit: SCHENGEN_LIMIT_DAYS,
      breachDate,
    });
  }

  // Country visa allowance for the trip itself.
  const allowance = maxStayDays(code, draft.visaType, input.nationality);
  if (allowance != null) {
    const tripDays = inclusiveDays(draft.startDate, draft.endDate);
    checks.push({
      kind: "visa",
      level: levelFor(tripDays, allowance),
      countryCode: code,
      days: tripDays,
      limit: allowance,
    });
  }

  // Residency threshold impact for the destination country.
  const analysis = analyzeResidency(combined, today);
  const country = analysis.countries.find(
    (item) => item.countryCode === code,
  );
  if (country && country.thresholdDays != null) {
    const projected = country.projectedDays;
    const threshold = country.thresholdDays;
    checks.push({
      kind: "residency",
      level:
        projected >= threshold
          ? "breach"
          : projected >= threshold * 0.7
            ? "watch"
            : "clear",
      countryCode: code,
      days: projected,
      limit: threshold,
      breachDate: country.thresholdDate,
    });
  }

  const used = schengenUsedDays(existingStays, today);
  return {
    checks,
    schengen: {
      usedDays: used,
      limit: SCHENGEN_LIMIT_DAYS,
      remainingDays: Math.max(0, SCHENGEN_LIMIT_DAYS - used),
    },
  };
}

export function tripDays(startDate: string, endDate: string): number {
  return inclusiveDays(startDate, endDate);
}