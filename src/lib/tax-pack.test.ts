import { describe, expect, it } from "vitest";

import { FALLBACK_USD_RATES } from "./finance";
import {
  buildTaxPack,
  clippedStayDays,
  taxPackCsvFileName,
  taxPackJsonFileName,
  taxPackToCsv,
  taxPackToJson,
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
    generatedAt: new Date("2027-02-01T00:00:00.000Z"),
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

  it("builds an auditable ledger with converted amounts and stay links", () => {
    const pack = buildTaxPack(input);
    expect(pack.ledger).toHaveLength(2);
    expect(pack.ledger[0]).toMatchObject({
      id: "tx-1",
      date: "2026-03-05",
      amount: 100,
      currency: "USD",
      city: "Lisbon",
      country: "Portugal",
      stayId: "stay-1",
      source: "manual",
    });
    expect(pack.ledger[1]).toMatchObject({
      id: "tx-2",
      type: "income",
      amount: 1000,
    });
  });

  it("flags traceable data integrity issues", () => {
    const pack = buildTaxPack({
      ...input,
      stays: [
        stay({
          id: "overlap-a",
          startDate: "2026-01-01",
          endDate: "2026-01-31",
        }),
        stay({
          id: "overlap-b",
          startDate: "2026-01-20",
          endDate: "2026-02-20",
        }),
        stay({
          id: "invalid-dates",
          startDate: "2026-12-31",
          endDate: "2026-01-01",
        }),
      ],
      transactions: [
        tx({
          id: "missing-stay-tx",
          stayId: "not-found",
          date: "2026-03-05",
        }),
        tx({
          id: "outside-stay-tx",
          stayId: "overlap-a",
          date: "2026-03-05",
        }),
        tx({
          id: "non-positive-tx",
          stayId: "overlap-a",
          amount: 0,
          date: "2026-01-10",
        }),
      ],
    });

    expect(pack.checks.find((check) => check.id === "overlapping-stays")).toMatchObject({
      severity: "warning",
      count: 1,
      refs: ["overlap-a / overlap-b"],
    });
    expect(pack.checks.find((check) => check.id === "invalid-stay-dates")).toMatchObject({
      severity: "critical",
      refs: ["invalid-dates"],
    });
    expect(pack.checks.find((check) => check.id === "missing-stay")).toMatchObject({
      severity: "critical",
      refs: ["missing-stay-tx"],
    });
    expect(
      pack.checks.find((check) => check.id === "transaction-outside-stay"),
    ).toMatchObject({
      severity: "warning",
      refs: ["outside-stay-tx"],
    });
    expect(
      pack.checks.find((check) => check.id === "non-positive-transaction"),
    ).toMatchObject({
      severity: "critical",
      refs: ["non-positive-tx"],
    });
  });

  it("snapshots rule versions, sources and verification dates", () => {
    const pack = buildTaxPack(input);
    expect(pack.rules.visaVersion).toBeGreaterThan(0);
    expect(pack.rules.taxVersion).toBeGreaterThan(0);
    expect(pack.rules.nationality).toBe("US");
    expect(pack.evidence[0].visaRuleSource).toBeTruthy();
    expect(pack.evidence[0].visaRuleVerified).toBeTruthy();
    expect(pack.evidence[0].taxRuleSource).toBeTruthy();
    expect(pack.evidence[0].taxRuleVerified).toBeTruthy();
  });

  it("flags reports for the current or a future year as incomplete", () => {
    const pack = buildTaxPack({
      ...input,
      generatedAt: new Date("2026-09-23T00:00:00.000Z"),
    });
    expect(pack.checks.find((check) => check.id === "year-in-progress")).toMatchObject({
      severity: "info",
      refs: ["2026"],
    });
  });
});

describe("taxPackToCsv", () => {
  const pack = buildTaxPack({
    stays: [stay()],
    transactions: [tx()],
    year: 2026,
    currency: "USD",
    rates: FALLBACK_USD_RATES,
    generatedAt: new Date("2027-02-01T00:00:00.000Z"),
  });

  it("includes all sections with a BOM", () => {
    const csv = taxPackToCsv(pack);
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain("Integrity checks");
    expect(csv).toContain("Days by country");
    expect(csv).toContain("Visa history");
    expect(csv).toContain("Stay evidence index");
    expect(csv).toContain("Finance summary");
    expect(csv).toContain("Spending by category");
    expect(csv).toContain("Transaction ledger");
    expect(csv).toContain("Rules and sources");
    expect(csv).toContain('"Portugal (PT)"');
  });

  it("neutralizes spreadsheet formulas in exported text", () => {
    const formulaPack = buildTaxPack({
      stays: [stay()],
      transactions: [tx({ description: "=HYPERLINK(\"https://example.com\")" })],
      year: 2026,
      currency: "USD",
      rates: FALLBACK_USD_RATES,
      generatedAt: new Date("2027-02-01T00:00:00.000Z"),
    });
    expect(taxPackToCsv(formulaPack)).toContain(
      '"\'=HYPERLINK(""https://example.com"")"',
    );
  });

  it("names the file by year", () => {
    expect(taxPackCsvFileName(2026)).toBe("voyabase-tax-pack-2026.csv");
  });
});

describe("taxPackToJson", () => {
  it("serializes the complete audit pack with a trailing newline", () => {
    const pack = buildTaxPack({
      stays: [stay()],
      transactions: [tx()],
      year: 2026,
      currency: "USD",
      rates: FALLBACK_USD_RATES,
      generatedAt: new Date("2027-02-01T00:00:00.000Z"),
    });
    const json = taxPackToJson(pack);
    const parsed = JSON.parse(json) as typeof pack;
    expect(json.endsWith("\n")).toBe(true);
    expect(parsed.ledger).toHaveLength(1);
    expect(parsed.evidence[0].id).toBe("stay-1");
    expect(parsed.rules.visaVersion).toBe(pack.rules.visaVersion);
  });

  it("names the JSON file by year", () => {
    expect(taxPackJsonFileName(2026)).toBe("voyabase-tax-pack-2026.json");
  });
});
