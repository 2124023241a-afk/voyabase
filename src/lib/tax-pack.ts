import { convertWithUsdRates, type UsdRateTable } from "./finance";
import { residencyRuleForCountry } from "./residency";
import { daysBetween } from "./stay-utils";
import { maxStayDays } from "./visa";
import type {
  CurrencyCode,
  Nationality,
  Stay,
  Transaction,
  VisaType,
} from "./types";

export interface TaxPackCountryDays {
  countryCode: string;
  countryName: string;
  days: number;
  thresholdDays: number;
  thresholdPercent: number;
  crossed: boolean;
}

export interface TaxPackVisaEntry {
  id: string;
  city: string;
  country: string;
  countryCode: string;
  visaType: VisaType;
  startDate: string;
  endDate: string;
  allowanceDays: number | null;
  daysInYear: number;
}

export interface TaxPackFinance {
  currency: CurrencyCode;
  income: number;
  expense: number;
  net: number;
  byCategory: Array<{ category: string; amount: number; count: number }>;
}

export interface TaxPack {
  year: number;
  generatedAt: string;
  totalDays: number;
  countries: TaxPackCountryDays[];
  visaEntries: TaxPackVisaEntry[];
  finance: TaxPackFinance;
}

export function yearWindow(year: number): { start: string; end: string } {
  return { start: `${year}-01-01`, end: `${year}-12-31` };
}

export function clippedStayDays(
  stay: Pick<Stay, "startDate" | "endDate">,
  windowStart: string,
  windowEnd: string,
): number {
  const from = stay.startDate < windowStart ? windowStart : stay.startDate;
  const to = stay.endDate > windowEnd ? windowEnd : stay.endDate;
  if (from > to) return 0;
  return daysBetween(from, to) + 1;
}

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

export function buildTaxPack(input: {
  stays: Stay[];
  transactions: Transaction[];
  year: number;
  currency: CurrencyCode;
  rates: UsdRateTable;
  nationality?: Nationality;
  generatedAt?: Date;
}): TaxPack {
  const { start, end } = yearWindow(input.year);
  const inYear = input.stays.filter(
    (stay) => stay.startDate <= end && stay.endDate >= start,
  );

  const byCountry = new Map<
    string,
    { countryCode: string; countryName: string; days: number }
  >();
  for (const stay of inYear) {
    const days = clippedStayDays(stay, start, end);
    if (days <= 0) continue;
    const code = stay.countryCode.toUpperCase();
    const entry = byCountry.get(code) ?? {
      countryCode: code,
      countryName: stay.country || code,
      days: 0,
    };
    entry.days += days;
    byCountry.set(code, entry);
  }

  const countries: TaxPackCountryDays[] = Array.from(byCountry.values())
    .map((entry) => {
      const thresholdDays = residencyRuleForCountry(entry.countryCode).days;
      const thresholdPercent = (entry.days / thresholdDays) * 100;
      return {
        ...entry,
        thresholdDays,
        thresholdPercent,
        crossed: entry.days >= thresholdDays,
      };
    })
    .sort((a, b) => b.days - a.days || a.countryCode.localeCompare(b.countryCode));

  const visaEntries: TaxPackVisaEntry[] = inYear
    .map((stay) => ({
      id: stay.id,
      city: stay.city,
      country: stay.country,
      countryCode: stay.countryCode.toUpperCase(),
      visaType: stay.visaType,
      startDate: stay.startDate,
      endDate: stay.endDate,
      allowanceDays: maxStayDays(
        stay.countryCode,
        stay.visaType,
        input.nationality,
      ),
      daysInYear: clippedStayDays(stay, start, end),
    }))
    .sort((a, b) => a.startDate.localeCompare(b.startDate));

  let income = 0;
  let expense = 0;
  const categories = new Map<string, { amount: number; count: number }>();
  for (const transaction of input.transactions) {
    if (!transaction.date.startsWith(`${input.year}-`)) continue;
    const converted = convertWithUsdRates(
      transaction.amount,
      transaction.currency,
      input.currency,
      input.rates,
    );
    if (transaction.type === "income") {
      income += converted;
    } else {
      expense += converted;
      const category = transaction.category.trim() || "Other";
      const current = categories.get(category) ?? { amount: 0, count: 0 };
      categories.set(category, {
        amount: current.amount + converted,
        count: current.count + 1,
      });
    }
  }

  const totalDays = countries.reduce((sum, item) => sum + item.days, 0);

  return {
    year: input.year,
    generatedAt: (input.generatedAt ?? new Date()).toISOString(),
    totalDays,
    countries,
    visaEntries,
    finance: {
      currency: input.currency,
      income: roundMoney(income),
      expense: roundMoney(expense),
      net: roundMoney(income - expense),
      byCategory: Array.from(categories.entries())
        .map(([category, value]) => ({
          category,
          amount: roundMoney(value.amount),
          count: value.count,
        }))
        .sort((a, b) => b.amount - a.amount),
    },
  };
}

function csvCell(value: string | number): string {
  return `"${String(value).replace(/"/g, '""')}"`;
}

export function taxPackToCsv(pack: TaxPack): string {
  const lines: string[] = [];
  lines.push(csvCell("Voyabase tax pack"));
  lines.push([csvCell("year"), csvCell(pack.year)].join(","));
  lines.push([csvCell("generated"), csvCell(pack.generatedAt)].join(","));
  lines.push("");
  lines.push(csvCell("Days by country"));
  lines.push(
    ["country", "days", "threshold", "percent", "crossed"]
      .map(csvCell)
      .join(","),
  );
  for (const country of pack.countries) {
    lines.push(
      [
        csvCell(`${country.countryName} (${country.countryCode})`),
        csvCell(country.days),
        csvCell(country.thresholdDays),
        csvCell(Math.round(country.thresholdPercent)),
        csvCell(country.crossed ? "yes" : "no"),
      ].join(","),
    );
  }
  lines.push("");
  lines.push(csvCell("Visa history"));
  lines.push(
    [
      "city",
      "country",
      "visa type",
      "start",
      "end",
      "allowance days",
      "days in year",
    ]
      .map(csvCell)
      .join(","),
  );
  for (const entry of pack.visaEntries) {
    lines.push(
      [
        csvCell(entry.city),
        csvCell(entry.country),
        csvCell(entry.visaType),
        csvCell(entry.startDate),
        csvCell(entry.endDate),
        csvCell(entry.allowanceDays ?? ""),
        csvCell(entry.daysInYear),
      ].join(","),
    );
  }
  lines.push("");
  lines.push(csvCell("Finance summary"));
  lines.push(
    [csvCell("currency"), csvCell(pack.finance.currency)]
      .map(csvCell)
      .join(","),
  );
  lines.push(
    [
      csvCell("income"),
      csvCell(pack.finance.income),
      csvCell("expense"),
      csvCell(pack.finance.expense),
      csvCell("net"),
      csvCell(pack.finance.net),
    ]
      .map(csvCell)
      .join(","),
  );
  lines.push("");
  lines.push(csvCell("Spending by category"));
  lines.push(["category", "amount", "count"].map(csvCell).join(","));
  for (const item of pack.finance.byCategory) {
    lines.push(
      [
        csvCell(item.category),
        csvCell(item.amount),
        csvCell(item.count),
      ].join(","),
    );
  }
  return `\uFEFF${lines.join("\r\n")}\r\n`;
}

export function taxPackCsvFileName(year: number): string {
  return `voyabase-tax-pack-${year}.csv`;
}