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

export function taxDeadlines(region: Region, year: number): TaxDeadline[] {
  if (region === "us") {
    return [
      { id: `us-q1-${year}`, date: `${year}-04-15`, kind: "quarterly-payment" },
      { id: `us-q2-${year}`, date: `${year}-06-15`, kind: "quarterly-payment" },
      { id: `us-q3-${year}`, date: `${year}-09-15`, kind: "quarterly-payment" },
      {
        id: `us-q4-${year + 1}`,
        date: `${year + 1}-01-15`,
        kind: "quarterly-payment",
      },
    ];
  }

  if (region === "jp") {
    return [
      {
        id: `jp-filing-${year + 1}`,
        date: `${year + 1}-03-15`,
        kind: "filing-window",
        windowStart: `${year + 1}-02-16`,
        windowEnd: `${year + 1}-03-15`,
      },
    ];
  }

  if (region === "eu") {
    return [
      {
        id: `eu-filing-${year + 1}`,
        date: `${year + 1}-05-31`,
        kind: "filing-window",
        windowStart: `${year + 1}-01-01`,
        windowEnd: `${year + 1}-05-31`,
      },
    ];
  }

  return [];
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
