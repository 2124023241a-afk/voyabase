import type { Stay } from "./types";
import { daysBetween } from "./stay-utils";
import { addDaysToDate } from "./residency-dates";
import taxRulesJson from "../data/tax-rules.json";
import { projectedThresholdDate } from "./travel-days";

export type ResidencyRisk = "clear" | "watch" | "risk";
export type CountryResidencyWindow =
  | "calendar-year"
  | "rolling-365"
  | "spt";

export interface CountryResidencyRule {
  days: number;
  note?: string;
  taxYearStart?: { month: number; day: number };
  window?: CountryResidencyWindow;
  sourceUrl?: string;
}

export interface ResidencyCountrySummary {
  countryCode: string;
  countryName: string;
  currentDays: number;
  upcomingDays: number;
  projectedDays: number;
  thresholdDays: number | null;
  thresholdPercent: number | null;
  projectedThresholdPercent: number | null;
  thresholdDate: string | null;
  taxYearStart?: { month: number; day: number };
  ruleWindow: CountryResidencyWindow;
  sourceUrl?: string;
}

export interface ResidencyAnalysis {
  windowStart: string;
  windowEnd: string;
  totalDays: number;
  countries: ResidencyCountrySummary[];
  primaryCountry: ResidencyCountrySummary | null;
  projectedPrimaryCountry: ResidencyCountrySummary | null;
  risk: ResidencyRisk;
  projectedRisk: ResidencyRisk;
  disclaimer: string;
}

export const RESIDENCY_WINDOW_DAYS = 365;
export const RESIDENCY_WATCH_RATIO = 0.7;
export const RESIDENCY_RISK_RATIO = 0.9;

interface TaxCountryRuleEntry {
  countryCode: string;
  thresholdDays: number;
  taxYearStart?: { month: number; day: number };
  window?: CountryResidencyWindow;
  sourceUrl: string;
  note?: string;
}

interface TaxRulesFile {
  version: number;
  updatedAt: string;
  disclaimer: string;
  countries: TaxCountryRuleEntry[];
  regions: unknown[];
}

const taxRules = taxRulesJson as TaxRulesFile;

export const COUNTRY_RESIDENCY_RULES: Record<
  string,
  CountryResidencyRule
> = Object.fromEntries(
  taxRules.countries.map((country) => [
    country.countryCode,
    {
      days: country.thresholdDays,
      note: country.note,
      taxYearStart: country.taxYearStart,
      window: country.window ?? "rolling-365",
      sourceUrl: country.sourceUrl,
    },
  ]),
);

export const DEFAULT_RESIDENCY_THRESHOLD_DAYS = 183;

const RISK_COUNTRIES: Record<string, string> = {
  TH: "Thailand",
  PT: "Portugal",
  US: "United States",
  JP: "Japan",
  ES: "Spain",
  IT: "Italy",
  DE: "Germany",
  FR: "France",
  NL: "Netherlands",
  GB: "United Kingdom",
  IE: "Ireland",
  MX: "Mexico",
  CO: "Colombia",
  BR: "Brazil",
  TR: "Türkiye",
  AE: "United Arab Emirates",
  SG: "Singapore",
  MY: "Malaysia",
  ID: "Indonesia",
  VN: "Vietnam",
  KH: "Cambodia",
  KR: "South Korea",
  AU: "Australia",
  NZ: "New Zealand",
  CA: "Canada",
};

function inclusiveNights(from: string, to: string): number {
  return Math.max(0, daysBetween(from, to) + 1);
}

function clipStayToWindow(
  stay: Pick<Stay, "startDate" | "endDate">,
  windowStart: string,
  windowEnd: string,
): { from: string; to: string } | null {
  const clippedStart = stay.startDate < windowStart ? windowStart : stay.startDate;
  const clippedEnd = stay.endDate > windowEnd ? windowEnd : stay.endDate;
  if (clippedStart > clippedEnd) return null;
  return { from: clippedStart, to: clippedEnd };
}

function riskFromPercent(percent: number | null): ResidencyRisk {
  if (percent == null) return "clear";
  if (percent >= RESIDENCY_RISK_RATIO * 100) return "risk";
  if (percent >= RESIDENCY_WATCH_RATIO * 100) return "watch";
  return "clear";
}

function countryNameForCode(countryCode: string): string {
  return RISK_COUNTRIES[countryCode] ?? countryCode;
}

export function residencyRuleForCountry(
  countryCode: string,
): CountryResidencyRule {
  return (
    COUNTRY_RESIDENCY_RULES[countryCode.toUpperCase()] ?? {
      days: DEFAULT_RESIDENCY_THRESHOLD_DAYS,
    }
  );
}

export function analyzeResidency(
  stays: Stay[],
  today: string,
  getRule: (countryCode: string) => CountryResidencyRule =
    residencyRuleForCountry,
): ResidencyAnalysis {
  const windowEnd = today;
  const windowStart = addDaysToDate(today, -(RESIDENCY_WINDOW_DAYS - 1));
  const upcomingStart = addDaysToDate(today, 1);
  const upcomingEnd = addDaysToDate(today, RESIDENCY_WINDOW_DAYS);

  const currentByCode = new Map<string, number>();
  const upcomingByCode = new Map<string, number>();
  const nameByCode = new Map<string, string>();

  for (const stay of stays) {
    const countryCode = stay.countryCode.toUpperCase();
    if (!nameByCode.has(countryCode)) {
      nameByCode.set(countryCode, stay.country || countryCode);
    }

    const current = clipStayToWindow(stay, windowStart, windowEnd);
    if (current) {
      currentByCode.set(
        countryCode,
        (currentByCode.get(countryCode) ?? 0) +
          inclusiveNights(current.from, current.to),
      );
    }

    const upcoming = clipStayToWindow(stay, upcomingStart, upcomingEnd);
    if (upcoming) {
      upcomingByCode.set(
        countryCode,
        (upcomingByCode.get(countryCode) ?? 0) +
          inclusiveNights(upcoming.from, upcoming.to),
      );
    }
  }

  const countries = Array.from(
    new Set([...currentByCode.keys(), ...upcomingByCode.keys()]),
  )
    .map((countryCode) => {
      const currentDays = currentByCode.get(countryCode) ?? 0;
      const upcomingDays = upcomingByCode.get(countryCode) ?? 0;
      const rule = getRule(countryCode);
      const thresholdDays = rule.days;
      const thresholdPercent = currentDays > 0 ? (currentDays / thresholdDays) * 100 : null;
      const projectedThresholdPercent =
        currentDays + upcomingDays > 0
          ? ((currentDays + upcomingDays) / thresholdDays) * 100
          : null;
      const thresholdDate = projectedThresholdDate(
        stays,
        today,
        countryCode,
        rule.days,
      );

      return {
        countryCode,
        countryName: nameByCode.get(countryCode) ?? countryNameForCode(countryCode),
        currentDays,
        upcomingDays,
        projectedDays: currentDays + upcomingDays,
        thresholdDays,
        thresholdPercent,
        projectedThresholdPercent,
        thresholdDate,
        taxYearStart: rule.taxYearStart,
        ruleWindow: rule.window ?? "rolling-365",
        sourceUrl: rule.sourceUrl,
      };
    })
    .sort(
      (a, b) =>
        b.currentDays - a.currentDays ||
        a.countryName.localeCompare(b.countryName),
    );

  const byProjectedDays = [...countries].sort(
    (a, b) =>
      b.projectedDays - a.projectedDays ||
      a.countryName.localeCompare(b.countryName),
  );
  const currentCountries = countries.filter((item) => item.currentDays > 0);
  const primaryCountry = currentCountries[0] ?? null;
  const projectedPrimaryCountry = byProjectedDays[0] ?? null;

  return {
    windowStart,
    windowEnd,
    totalDays: countries.reduce((sum, item) => sum + item.currentDays, 0),
    countries,
    primaryCountry,
    projectedPrimaryCountry,
    risk: primaryCountry
      ? riskFromPercent(primaryCountry.thresholdPercent)
      : "clear",
    projectedRisk: projectedPrimaryCountry
      ? riskFromPercent(projectedPrimaryCountry.projectedThresholdPercent)
      : "clear",
    disclaimer:
      "Country thresholds vary and change. This rolling-window estimate is informational only and is not tax advice.",
  };
}
