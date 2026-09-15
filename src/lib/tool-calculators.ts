import { addDaysToDate } from "./residency-dates";
import { daysBetween } from "./stay-utils";
import {
  coveredDaysInWindow,
  FEIE_MIN_DAYS,
  FEIE_WINDOW_DAYS,
} from "./travel-days";

export interface ToolStayInput {
  id: string;
  countryCode?: string;
  startDate: string;
  endDate: string;
}

export interface TaxResidencyToolResult {
  countryCode: string;
  countryName: string;
  thresholdDays: number;
  currentDays: number;
  remainingDays: number;
  percent: number;
  risk: "clear" | "watch" | "risk";
}

export interface SchengenToolResult {
  usedDays: number;
  remainingDays: number;
  percent: number;
  exceeds: boolean;
}

export interface FeieStayInput {
  id: string;
  startDate: string;
  endDate: string;
  inUS: boolean;
}

export interface FeieToolResult {
  bestWindowStart: string | null;
  bestWindowEnd: string | null;
  bestDays: number;
  currentWindowDays: number;
  daysRemaining: number;
  progressPercent: number;
  projectedCompletionDate: string | null;
  qualified: boolean;
}

export const TAX_RESIDENCY_COUNTRIES = [
  { code: "TH", name: "Thailand", threshold: 180 },
  { code: "MY", name: "Malaysia", threshold: 182 },
  { code: "PT", name: "Portugal", threshold: 183 },
  { code: "ES", name: "Spain", threshold: 183 },
  { code: "IT", name: "Italy", threshold: 183 },
  { code: "DE", name: "Germany", threshold: 183 },
  { code: "FR", name: "France", threshold: 183 },
  { code: "NL", name: "Netherlands", threshold: 183 },
  { code: "GB", name: "United Kingdom", threshold: 183 },
  { code: "IE", name: "Ireland", threshold: 183 },
  { code: "US", name: "United States", threshold: 183 },
  { code: "CA", name: "Canada", threshold: 183 },
  { code: "MX", name: "Mexico", threshold: 183 },
  { code: "CO", name: "Colombia", threshold: 183 },
  { code: "BR", name: "Brazil", threshold: 183 },
  { code: "TR", name: "Türkiye", threshold: 183 },
  { code: "AE", name: "United Arab Emirates", threshold: 183 },
  { code: "SG", name: "Singapore", threshold: 183 },
  { code: "ID", name: "Indonesia", threshold: 183 },
  { code: "VN", name: "Vietnam", threshold: 183 },
  { code: "KH", name: "Cambodia", threshold: 183 },
  { code: "KR", name: "South Korea", threshold: 183 },
  { code: "JP", name: "Japan", threshold: 183 },
  { code: "AU", name: "Australia", threshold: 183 },
  { code: "NZ", name: "New Zealand", threshold: 183 },
  { code: "GE", name: "Georgia", threshold: 183 },
  { code: "EE", name: "Estonia", threshold: 183 },
  { code: "BG", name: "Bulgaria", threshold: 183 },
  { code: "RO", name: "Romania", threshold: 183 },
  { code: "RS", name: "Serbia", threshold: 183 },
  { code: "HR", name: "Croatia", threshold: 183 },
  { code: "GR", name: "Greece", threshold: 183 },
  { code: "CH", name: "Switzerland", threshold: 183 },
  { code: "AT", name: "Austria", threshold: 183 },
  { code: "IN", name: "India", threshold: 182 },
  { code: "ZA", name: "South Africa", threshold: 183 },
  { code: "MA", name: "Morocco", threshold: 183 },
] as const;

export function residencyCountrySlug(countryCode: string): string {
  return countryCode.toLowerCase();
}

export function residencyCountryFromSlug(slug: string): {
  code: string;
  name: string;
  threshold: number;
} | null {
  const code = slug.toUpperCase();
  const country = TAX_RESIDENCY_COUNTRIES.find(
    (item) => item.code === code,
  );
  if (!country) return null;
  return {
    code: country.code,
    name: country.name,
    threshold: country.threshold,
  };
}

function nightsBetween(from: string, to: string): number {
  return Math.max(0, daysBetween(from, to) + 1);
}

function clipToWindow(
  startDate: string,
  endDate: string,
  windowStart: string,
  windowEnd: string,
): { from: string; to: string } | null {
  const from = startDate < windowStart ? windowStart : startDate;
  const to = endDate > windowEnd ? windowEnd : endDate;
  if (from > to) return null;
  return { from, to };
}

export function taxResidencyToolResult(
  countryCode: string,
  stays: ToolStayInput[],
  today: string,
): TaxResidencyToolResult | null {
  const country = TAX_RESIDENCY_COUNTRIES.find(
    (item) => item.code === countryCode,
  );
  if (!country) return null;

  const windowStart = addDaysToDate(today, -364);
  let currentDays = 0;
  for (const stay of stays) {
    const clipped = clipToWindow(stay.startDate, stay.endDate, windowStart, today);
    if (clipped) currentDays += nightsBetween(clipped.from, clipped.to);
  }

  const remainingDays = Math.max(0, country.threshold - currentDays);
  const percent = (currentDays / country.threshold) * 100;
  const risk =
    percent >= 90 ? "risk" : percent >= 70 ? "watch" : "clear";

  return {
    countryCode: country.code,
    countryName: country.name,
    thresholdDays: country.threshold,
    currentDays,
    remainingDays,
    percent,
    risk,
  };
}

export function schengenToolResult(
  stays: ToolStayInput[],
  today: string,
): SchengenToolResult {
  const windowStart = addDaysToDate(today, -179);
  let usedDays = 0;
  for (const stay of stays) {
    const clipped = clipToWindow(stay.startDate, stay.endDate, windowStart, today);
    if (clipped) usedDays += nightsBetween(clipped.from, clipped.to);
  }

  const rawUsed = Math.min(usedDays, 90);
  return {
    usedDays: rawUsed,
    remainingDays: 90 - rawUsed,
    percent: (rawUsed / 90) * 100,
    exceeds: usedDays > 90,
  };
}

export function feieToolResult(
  stays: FeieStayInput[],
  today: string,
): FeieToolResult {
  const abroad = stays.filter((stay) => !stay.inUS);

  let bestDays = 0;
  let bestWindowStart: string | null = null;
  let bestWindowEnd: string | null = null;
  for (let offset = 0; offset < FEIE_WINDOW_DAYS; offset++) {
    const end = addDaysToDate(today, -(FEIE_WINDOW_DAYS - 1) + offset);
    const start = addDaysToDate(end, -(FEIE_WINDOW_DAYS - 1));
    const days = coveredDaysInWindow(abroad, start, end);
    if (days > bestDays) {
      bestDays = days;
      bestWindowStart = start;
      bestWindowEnd = end;
    }
  }

  const currentWindowStart = addDaysToDate(today, -(FEIE_WINDOW_DAYS - 1));
  const currentWindowDays = coveredDaysInWindow(
    abroad.filter((stay) => stay.startDate <= today),
    currentWindowStart,
    today,
  );

  let projectedCompletionDate: string | null = null;
  const lastStayEnd = stays.reduce(
    (latest, stay) => (stay.endDate > latest ? stay.endDate : latest),
    today,
  );
  const horizon = addDaysToDate(lastStayEnd, FEIE_WINDOW_DAYS);
  const horizonDays = daysBetween(today, horizon);
  for (let offset = 0; offset <= horizonDays; offset++) {
    const end = addDaysToDate(today, offset);
    const start = addDaysToDate(end, -(FEIE_WINDOW_DAYS - 1));
    if (coveredDaysInWindow(abroad, start, end) >= FEIE_MIN_DAYS) {
      projectedCompletionDate = end;
      break;
    }
  }

  return {
    bestWindowStart,
    bestWindowEnd,
    bestDays,
    currentWindowDays,
    daysRemaining: Math.max(0, FEIE_MIN_DAYS - bestDays),
    progressPercent: Math.min(100, (bestDays / FEIE_MIN_DAYS) * 100),
    projectedCompletionDate,
    qualified: bestDays >= FEIE_MIN_DAYS,
  };
}
