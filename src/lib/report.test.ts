import { describe, expect, it } from "vitest";

import { FALLBACK_USD_RATES } from "./finance";
import {
  buildMonthReport,
  monthKey,
  shiftMonth,
  transactionsToCsv,
} from "./report";
import type { Stay, Transaction } from "./types";

const stay: Stay = {
  id: "stay-1",
  city: "Chiang Mai",
  country: "Thailand",
  countryCode: "TH",
  startDate: "2026-07-20",
  endDate: "2026-08-20",
  visaType: "visa-free",
  visaDaysLeft: 90,
  budgetCurrency: "THB",
  budgetAmount: 40_000,
  notes: "",
};

const transactions: Transaction[] = [
  {
    id: "tx-1",
    stayId: stay.id,
    type: "income",
    amount: 1000,
    currency: "USD",
    category: "Freelance",
    date: "2026-08-02",
    note: "Client A",
  },
  {
    id: "tx-2",
    stayId: stay.id,
    type: "expense",
    amount: 200,
    currency: "EUR",
    category: "Accommodation",
    date: "2026-08-03",
    note: "",
  },
  {
    id: "tx-3",
    stayId: stay.id,
    type: "expense",
    amount: 500,
    currency: "THB",
    category: "Accommodation",
    date: "2026-07-30",
    note: "",
  },
];

describe("monthly finance report", () => {
  it("filters by month and converts into the target currency", () => {
    const report = buildMonthReport(
      transactions,
      "2026-08",
      "USD",
      FALLBACK_USD_RATES,
    );
    expect(report.transactionCount).toBe(2);
    expect(report.income).toBe(1000);
    expect(report.expense).toBe(Math.round((200 / 0.92) * 100) / 100);
    expect(report.net).toBeCloseTo(report.income - report.expense, 6);
    expect(report.byCategory[0].category).toBe("Accommodation");
  });

  it("shifts months across a year boundary", () => {
    expect(shiftMonth("2026-01", -1)).toBe("2025-12");
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
  });

  it("returns an empty report for months without transactions", () => {
    const report = buildMonthReport(
      transactions,
      "2026-09",
      "USD",
      FALLBACK_USD_RATES,
    );
    expect(report.transactionCount).toBe(0);
    expect(report.byCategory).toEqual([]);
  });
});

describe("CSV export", () => {
  it("includes bilingual headers and escapes quoted values", () => {
    const csv = transactionsToCsv(transactions, [stay], "zh");
    expect(csv.startsWith("\uFEFF\"日期\"")).toBe(true);
    expect(csv).toContain('"Client A"');
    expect(csv).toContain('"Accommodation"');
    expect(monthKey("2026-08-02")).toBe("2026-08");
  });

  it("neutralizes spreadsheet formula injection in exported cells", () => {
    const csv = transactionsToCsv(
      [
        {
          ...transactions[0],
          category: "=1+1",
          note: "+malicious",
        },
      ],
      [stay],
      "en",
    );
    expect(csv).toContain('"\'=1+1"');
    expect(csv).toContain('"\'+malicious"');
  });
});
