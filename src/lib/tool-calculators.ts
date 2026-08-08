import { addDaysToDate } from "./residency-dates";
import { daysBetween } from "./stay-utils";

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
] as const;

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

  usedDays = Math.min(usedDays, 90);
  return {
    usedDays,
    remainingDays: 90 - usedDays,
    percent: (usedDays / 90) * 100,
    exceeds: usedDays >= 90,
  };
}
