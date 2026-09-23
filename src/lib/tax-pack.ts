import { convertWithUsdRates, type UsdRateTable } from "./finance";
import {
  COUNTRY_RESIDENCY_RULES,
  residencyRuleForCountry,
} from "./residency";
import { daysBetween } from "./stay-utils";
import { taxRuleInfo, visaRuleInfo } from "./rule-sources";
import { maxStayDays } from "./visa";
import taxRulesJson from "../data/tax-rules.json";
import visaRulesJson from "../data/visa-rules.json";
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

export type TaxPackCheckSeverity = "critical" | "warning" | "info";

export interface TaxPackCheck {
  id: string;
  severity: TaxPackCheckSeverity;
  count: number;
  refs: string[];
}

export interface TaxPackLedgerEntry {
  id: string;
  date: string;
  type: "income" | "expense";
  description: string;
  category: string;
  originalAmount: number;
  originalCurrency: CurrencyCode;
  amount: number;
  currency: CurrencyCode;
  stayId: string;
  city: string;
  country: string;
  countryCode: string;
  source: "manual" | "csv";
}

export interface TaxPackEvidenceEntry extends TaxPackVisaEntry {
  updatedAt?: string;
  visaRuleSource?: string;
  visaRuleVerified?: string;
  taxRuleSource?: string;
  taxRuleVerified?: string;
}

export interface TaxPackRules {
  visaVersion: number;
  visaUpdatedAt: string;
  taxVersion: number;
  taxUpdatedAt: string;
  nationality?: Nationality;
}

export interface TaxPack {
  year: number;
  generatedAt: string;
  totalDays: number;
  checks: TaxPackCheck[];
  countries: TaxPackCountryDays[];
  visaEntries: TaxPackVisaEntry[];
  evidence: TaxPackEvidenceEntry[];
  finance: TaxPackFinance;
  ledger: TaxPackLedgerEntry[];
  rules: TaxPackRules;
}

const visaRulesFile = visaRulesJson as {
  version: number;
  updatedAt: string;
};
const taxRulesFile = taxRulesJson as {
  version: number;
  updatedAt: string;
};
const CHECK_ORDER: Record<TaxPackCheckSeverity, number> = {
  critical: 0,
  warning: 1,
  info: 2,
};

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
  const generatedAt = input.generatedAt ?? new Date();
  const inYear = input.stays.filter(
    (stay) => stay.startDate <= end && stay.endDate >= start,
  );
  const checks = new Map<string, TaxPackCheck>();

  function addCheck(
    id: string,
    severity: TaxPackCheckSeverity,
    refs: string[],
  ) {
    if (refs.length === 0) return;
    const current = checks.get(id);
    checks.set(id, {
      id,
      severity,
      count: (current?.count ?? 0) + refs.length,
      refs: Array.from(new Set([...(current?.refs ?? []), ...refs])).sort(),
    });
  }

  const invalidStays = inYear.filter(
    (stay) => stay.startDate > stay.endDate,
  );
  addCheck(
    "invalid-stay-dates",
    "critical",
    invalidStays.map((stay) => stay.id),
  );

  const validInYear = inYear.filter(
    (stay) => stay.startDate <= stay.endDate,
  );
  const overlapRefs: string[] = [];
  const sortedStays = [...validInYear].sort(
    (a, b) => a.startDate.localeCompare(b.startDate) || a.id.localeCompare(b.id),
  );
  for (let index = 0; index < sortedStays.length; index += 1) {
    for (
      let compareIndex = index + 1;
      compareIndex < sortedStays.length;
      compareIndex += 1
    ) {
      const first = sortedStays[index];
      const second = sortedStays[compareIndex];
      if (first.startDate <= second.endDate && second.startDate <= first.endDate) {
        overlapRefs.push(`${first.id} / ${second.id}`);
      }
    }
  }
  addCheck("overlapping-stays", "warning", overlapRefs);

  const byCountry = new Map<
    string,
    { countryCode: string; countryName: string; days: number }
  >();
  for (const stay of validInYear) {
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
  addCheck(
    "tax-rule-fallback",
    "info",
    countries
      .filter((country) => !COUNTRY_RESIDENCY_RULES[country.countryCode])
      .map((country) => country.countryCode),
  );

  const visaEntries: TaxPackVisaEntry[] = validInYear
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
  addCheck(
    "missing-visa-allowance",
    "warning",
    visaEntries
      .filter((entry) => entry.allowanceDays == null)
      .map((entry) => entry.id),
  );

  const evidence: TaxPackEvidenceEntry[] = visaEntries.map((entry) => {
    const visa = visaRuleInfo(entry.countryCode);
    const tax = taxRuleInfo(entry.countryCode);
    const stay = input.stays.find((item) => item.id === entry.id);
    return {
      ...entry,
      updatedAt: stay?.updatedAt,
      visaRuleSource: visa.sourceUrl,
      visaRuleVerified: visa.lastVerified,
      taxRuleSource: tax.sourceUrl,
      taxRuleVerified: tax.lastVerified,
    };
  });

  const staysById = new Map(input.stays.map((stay) => [stay.id, stay]));
  const ledger: TaxPackLedgerEntry[] = [];

  let income = 0;
  let expense = 0;
  const categories = new Map<string, { amount: number; count: number }>();
  const missingStayRefs: string[] = [];
  const outsideStayRefs: string[] = [];
  const nonPositiveRefs: string[] = [];
  for (const transaction of input.transactions) {
    if (!transaction.date.startsWith(`${input.year}-`)) continue;
    const converted = convertWithUsdRates(
      transaction.amount,
      transaction.currency,
      input.currency,
      input.rates,
    );
    const stay = staysById.get(transaction.stayId);
    const category = transaction.category.trim() || "Other";
    if (!stay) missingStayRefs.push(transaction.id);
    if (
      stay &&
      (transaction.date < stay.startDate || transaction.date > stay.endDate)
    ) {
      outsideStayRefs.push(transaction.id);
    }
    if (transaction.amount <= 0) nonPositiveRefs.push(transaction.id);
    ledger.push({
      id: transaction.id,
      date: transaction.date,
      type: transaction.type,
      description:
        transaction.description?.trim() ||
        transaction.note.trim() ||
        category,
      category,
      originalAmount: roundMoney(transaction.amount),
      originalCurrency: transaction.currency,
      amount: roundMoney(converted),
      currency: input.currency,
      stayId: transaction.stayId,
      city: stay?.city ?? "",
      country: stay?.country ?? "",
      countryCode: stay?.countryCode.toUpperCase() ?? "",
      source: transaction.source ?? "manual",
    });
    if (transaction.type === "income") {
      income += converted;
    } else {
      expense += converted;
      const current = categories.get(category) ?? { amount: 0, count: 0 };
      categories.set(category, {
        amount: current.amount + converted,
        count: current.count + 1,
      });
    }
  }
  ledger.sort(
    (a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id),
  );
  addCheck("missing-stay", "critical", missingStayRefs);
  addCheck("transaction-outside-stay", "warning", outsideStayRefs);
  addCheck("non-positive-transaction", "critical", nonPositiveRefs);

  if (input.year >= generatedAt.getUTCFullYear()) {
    addCheck("year-in-progress", "info", [String(input.year)]);
  }

  const totalDays = countries.reduce((sum, item) => sum + item.days, 0);

  return {
    year: input.year,
    generatedAt: generatedAt.toISOString(),
    totalDays,
    checks: Array.from(checks.values()).sort(
      (a, b) =>
        CHECK_ORDER[a.severity] - CHECK_ORDER[b.severity] ||
        a.id.localeCompare(b.id),
    ),
    countries,
    visaEntries,
    evidence,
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
    ledger,
    rules: {
      visaVersion: visaRulesFile.version,
      visaUpdatedAt: visaRulesFile.updatedAt,
      taxVersion: taxRulesFile.version,
      taxUpdatedAt: taxRulesFile.updatedAt,
      nationality: input.nationality,
    },
  };
}

function csvCell(value: string | number): string {
  const text =
    typeof value === "string" && /^[=+\-@\t\r]/.test(value)
      ? `'${value}`
      : String(value);
  return `"${text.replace(/"/g, '""')}"`;
}

export function taxPackToCsv(pack: TaxPack): string {
  const lines: string[] = [];
  lines.push(csvCell("Voyabase tax pack"));
  lines.push([csvCell("year"), csvCell(pack.year)].join(","));
  lines.push([csvCell("generated"), csvCell(pack.generatedAt)].join(","));
  lines.push(
    [
      csvCell("visa rules version"),
      csvCell(pack.rules.visaVersion),
      csvCell("updated"),
      csvCell(pack.rules.visaUpdatedAt),
    ].join(","),
  );
  lines.push(
    [
      csvCell("tax rules version"),
      csvCell(pack.rules.taxVersion),
      csvCell("updated"),
      csvCell(pack.rules.taxUpdatedAt),
    ].join(","),
  );
  lines.push(
    [
      csvCell("passport"),
      csvCell(pack.rules.nationality ?? ""),
    ].join(","),
  );
  lines.push("");
  lines.push(csvCell("Integrity checks"));
  lines.push(
    ["severity", "check", "count", "references"].map(csvCell).join(","),
  );
  for (const check of pack.checks) {
    lines.push(
      [
        csvCell(check.severity),
        csvCell(check.id),
        csvCell(check.count),
        csvCell(check.refs.join(" | ")),
      ].join(","),
    );
  }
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
  lines.push(csvCell("Visa history / Stay evidence index"));
  lines.push(
    [
      "stay id",
      "city",
      "country",
      "visa type",
      "start",
      "end",
      "allowance days",
      "days in year",
      "updated at",
      "visa rule source",
      "visa verified",
      "tax rule source",
      "tax verified",
    ]
      .map(csvCell)
      .join(","),
  );
  for (const entry of pack.evidence) {
    lines.push(
      [
        csvCell(entry.id),
        csvCell(entry.city),
        csvCell(entry.country),
        csvCell(entry.visaType),
        csvCell(entry.startDate),
        csvCell(entry.endDate),
        csvCell(entry.allowanceDays ?? ""),
        csvCell(entry.daysInYear),
        csvCell(entry.updatedAt ?? ""),
        csvCell(entry.visaRuleSource ?? ""),
        csvCell(entry.visaRuleVerified ?? ""),
        csvCell(entry.taxRuleSource ?? ""),
        csvCell(entry.taxRuleVerified ?? ""),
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
  lines.push("");
  lines.push(csvCell("Transaction ledger"));
  lines.push(
    [
      "id",
      "date",
      "type",
      "description",
      "category",
      "stay id",
      "city",
      "country",
      "original amount",
      "original currency",
      "amount",
      "currency",
      "source",
    ]
      .map(csvCell)
      .join(","),
  );
  for (const entry of pack.ledger) {
    lines.push(
      [
        csvCell(entry.id),
        csvCell(entry.date),
        csvCell(entry.type),
        csvCell(entry.description),
        csvCell(entry.category),
        csvCell(entry.stayId),
        csvCell(entry.city),
        csvCell(entry.country),
        csvCell(entry.originalAmount),
        csvCell(entry.originalCurrency),
        csvCell(entry.amount),
        csvCell(entry.currency),
        csvCell(entry.source),
      ].join(","),
    );
  }
  lines.push("");
  lines.push(csvCell("Rules and sources"));
  lines.push(
    [
      "country",
      "visa rule source",
      "visa verified",
      "tax rule source",
      "tax verified",
    ]
      .map(csvCell)
      .join(","),
  );
  const evidenceByCountry = new Map(
    pack.evidence.map((entry) => [entry.countryCode, entry]),
  );
  for (const entry of evidenceByCountry.values()) {
    lines.push(
      [
        csvCell(`${entry.country} (${entry.countryCode})`),
        csvCell(entry.visaRuleSource ?? ""),
        csvCell(entry.visaRuleVerified ?? ""),
        csvCell(entry.taxRuleSource ?? ""),
        csvCell(entry.taxRuleVerified ?? ""),
      ].join(","),
    );
  }
  return `\uFEFF${lines.join("\r\n")}\r\n`;
}

export function taxPackToJson(pack: TaxPack): string {
  return `${JSON.stringify(pack, null, 2)}\n`;
}

export function taxPackCsvFileName(year: number): string {
  return `voyabase-tax-pack-${year}.csv`;
}

export function taxPackJsonFileName(year: number): string {
  return `voyabase-tax-pack-${year}.json`;
}
