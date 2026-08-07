import taxRulesJson from "../data/tax-rules.json";
import type { CurrencyCode, Language, Region } from "./types";

export const REGIONS: Region[] = ["global", "us", "eu", "jp"];

export const REGION_PRESETS: Record<
  Region,
  {
    defaultCurrency: CurrencyCode;
    displayTimezone: string;
    defaultLanguage: Language;
  }
> = {
  global: {
    defaultCurrency: "USD",
    displayTimezone: "UTC",
    defaultLanguage: "en",
  },
  us: {
    defaultCurrency: "USD",
    displayTimezone: "America/New_York",
    defaultLanguage: "en",
  },
  eu: {
    defaultCurrency: "EUR",
    displayTimezone: "Europe/Brussels",
    defaultLanguage: "en",
  },
  jp: {
    defaultCurrency: "JPY",
    displayTimezone: "Asia/Tokyo",
    defaultLanguage: "ja",
  },
};

export interface TaxDeadline {
  id: string;
  date: string;
  kind: "quarterly-payment" | "filing-window";
  windowStart?: string;
  windowEnd?: string;
}

interface TaxRuleWindow {
  yearOffset?: number;
  month: number;
  day: number;
}

interface TaxRuleDeadline {
  id: string;
  kind: "quarterly-payment" | "filing-window";
  yearOffset?: number;
  month: number;
  day: number;
  windowStart?: TaxRuleWindow;
  windowEnd?: TaxRuleWindow;
}

interface TaxRuleRegion {
  region: Region;
  sourceUrl: string;
  deadlines: TaxRuleDeadline[];
}

interface TaxRulesFile {
  version: number;
  updatedAt: string;
  disclaimer: string;
  regions: TaxRuleRegion[];
}

const taxRules = taxRulesJson as TaxRulesFile;

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function ruleDate(year: number, offset: number | undefined, month: number, day: number): string {
  return `${year + (offset ?? 0)}-${pad(month)}-${pad(day)}`;
}

export function taxDeadlines(region: Region, year: number): TaxDeadline[] {
  const regionRule = taxRules.regions.find((item) => item.region === region);
  if (!regionRule) return [];

  return regionRule.deadlines.map((deadline) => {
    const targetYear = year + (deadline.yearOffset ?? 0);
    return {
      id: `${region}-${deadline.id}-${targetYear}`,
      date: ruleDate(year, deadline.yearOffset, deadline.month, deadline.day),
      kind: deadline.kind,
      windowStart: deadline.windowStart
        ? ruleDate(
            year,
            deadline.windowStart.yearOffset,
            deadline.windowStart.month,
            deadline.windowStart.day,
          )
        : undefined,
      windowEnd: deadline.windowEnd
        ? ruleDate(
            year,
            deadline.windowEnd.yearOffset,
            deadline.windowEnd.month,
            deadline.windowEnd.day,
          )
        : undefined,
    };
  });
}

export function nextTaxDeadline(
  region: Region,
  today: string,
): TaxDeadline | null {
  const year = Number(today.slice(0, 4));
  if (!Number.isFinite(year)) return null;
  const candidates = [
    ...taxDeadlines(region, year),
    ...taxDeadlines(region, year + 1),
  ]
    .filter((deadline) => deadline.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date));
  return candidates[0] ?? null;
}
