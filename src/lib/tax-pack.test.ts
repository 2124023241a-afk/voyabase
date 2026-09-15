import { describe, expect, it } from "vitest";

import { FALLBACK_USD_RATES } from "./finance";
import {
  buildTaxPack,
  clippedStayDays,
  taxPackCsvFileName,
  taxPackToCsv,
  yearWindow,
} from "./tax-pack";
import type { Stay, Transaction } from "./types";

function stay(overrides: Partial<Stay> = {}): Stay {
  return {
    id: "stay-1",
    city: "Lisbon",
    country: "Portugal",
    countryCode: "PT",
    startDate: "2026-03-01",
    endDate: "2026-03-31",
    visaType: "tourist",
    visaDaysLeft: 60,
    budgetCurrency: "EUR",
    budgetAmount: 0,
    notes: "",
    ...overrides,
  };
}

function tx(overrides: Partial<Transaction> = {}): Transaction {
  return {
    id: "tx-1",
    stayId: "stay-1",
    type: "expense",
    amount: 100,
    currency: "USD",
    category: "Accommodation",
    date: "2026-03-05",
    note: "",
    ...overrides,
  };
}

describe("yearWindow", () => {
  it("spans the full calendar year", () => {
    expect(yearWindow(2026)).toEqual({
      start: "2026-01-01",
      end: "2026-12-31",
    });
  });
});

describe("clippedStayDays", () => {
  it("counts inclusive nights inside the window", () => {
    expect(clippedStayDays(stay(), "2026-01-01", "2026-12-31")).toBe(31);
  });

  it("clips stays crossing the year boundary", () => {
    const crossing = stay({
      startDate: "2025-12-20",
      endDate: "2026-01-10",
    });
    expect(clippedStayDays(crossing, "2026-01-01", "2026-12-31")).toBe(10);
  });

  it("returns zero for stays outside the window", () => {
    expect(
      clippedStayDays(
        stay({ startDate: "2025-01-01", endDate: "2025-02-01" }),
        "2026-01-01",
        "2026-12-31",
      ),
    ).toBe(0);
  });
});

describe("buildTaxPack", () => {
  const input = {
    stays: [
      stay(),
      stay({
        id: "stay-2",
        city: "Chiang Mai",
        country: "Thailand",
        countryCode: "TH",
        startDate: "2026-06-01",
        endDate: "2026-06-30",
        visaType: "visa-free",
      }),
      stay({
        id: "stay-3",
        city: "Tbilisi",
        country: "Georgia",
        countryCode: "GE",
        startDate: "2025-11-01",
        endDate: "2025-12-01",
      }),
    ],
    transactions: [
      tx(),
      tx({
        id: "tx-2",
        type: "income",
        amount: 1000,
        date: "2026-04-01",
        currency: "USD",
      }),
      tx({ id: "tx-3", date: "2025-05-01" }),
    ],
    year: 2026,
    currency: "USD" as const,
    rates: FALLBACK_USD_RATES,
    nationality: "US" as const,
  };

  it("aggregates days per country for the selected year only", () => {
    const pack = buildTaxPack(input);
    const countries = pack.countries.map((item) => item.countryCode);
    expect(countries).toEqual(["PT", "TH"]);
    expect(pack.countries[0].days).toBe(31);
    expect(pack.countries[1].days).toBe(30);
    expect(pack.totalDays).toBe(61);
  });

  it("marks countries that cross the residency threshold", () => {
    const longStay = buildTaxPack({
      ...input,
      stays: [
        stay({ startDate: "2026-01-01", endDate: "2026-08-31" }),
      ],
    });
    expect(longStay.countries[0].thresholdDays).toBe(183);
    expect(longStay.countries[0].crossed).toBe(true);
    expect(longStay.countries[0].thresholdPercent).toBeGreaterThan(100);
  });

  it("includes the passport allowance per visa entry", () => {
    const pack = buildTaxPack({
      ...input,
      stays: [
        stay({
          countryCode: "BR",
          country: "Brazil",
          visaType: "visa-free",
          startDate: "2026-02-01",
          endDate: "2026-02-28",
        }),
      ],
    });
    expect(pack.visaEntries[0].allowanceDays).toBeNull();
    const euPack = buildTaxPack({
      ...input,
      nationality: "EU",
      stays: [
        stay({
          countryCode: "BR",
          country: "Brazil",
          visaType: "visa-free",
          startDate: "2026-02-01",
          endDate: "2026-02-28",
        }),
      ],
    });
    expect(euPack.visaEntries[0].allowanceDays).toBe(90);
  });

  it("summarizes finances for the year with rounded totals", () => {
    const pack = buildTaxPack(input);
    expect(pack.finance.income).toBe(1000);
    expect(pack.finance.expense).toBe(100);
    expect(pack.finance.net).toBe(900);
    expect(pack.finance.byCategory[0].category).toBe("Accommodation");
  });

  it("omits transactions from other years", () => {
    const pack = buildTaxPack(input);
    expect(pack.finance.expense).toBe(100);
  });
});

describe("taxPackToCsv", () => {
  const pack = buildTaxPack({
    stays: [stay()],
    transactions: [tx()],
    year: 2026,
    currency: "USD",
    rates: FALLBACK_USD_RATES,
  });

  it("includes all sections with a BOM", () => {
    const csv = taxPackToCsv(pack);
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain("Days by country");
    expect(csv).toContain("Visa history");
    expect(csv).toContain("Finance summary");
    expect(csv).toContain("Spending by category");
    expect(csv).toContain('"Portugal (PT)"');
  });

  it("names the file by year", () => {
    expect(taxPackCsvFileName(2026)).toBe("voyabase-tax-pack-2026.csv");
  });
});