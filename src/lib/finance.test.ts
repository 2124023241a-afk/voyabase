import { describe, expect, it, vi } from "vitest";

import {
  FALLBACK_USD_RATES,
  convertWithUsdRates,
  fetchUsdRates,
} from "./finance";
import { calculateBudgetSummary } from "./budget";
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

describe("currency conversion", () => {
  it("converts between currencies through USD rates", () => {
    expect(
      convertWithUsdRates(100, "USD", "EUR", FALLBACK_USD_RATES),
    ).toBe(92);
    expect(
      convertWithUsdRates(100, "CNY", "USD", FALLBACK_USD_RATES),
    ).toBe(Math.round((100 / 7.2) * 100) / 100);
  });

  it("returns the same currency unchanged", () => {
    expect(
      convertWithUsdRates(250, "THB", "THB", FALLBACK_USD_RATES),
    ).toBe(250);
  });

  it("falls back to static rates when Frankfurter is unavailable", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new Error("network down")),
    );
    await expect(fetchUsdRates()).resolves.toEqual(FALLBACK_USD_RATES);
    vi.unstubAllGlobals();
  });
});

describe("budget summary", () => {
  it("converts linked transactions into the stay budget currency", () => {
    const transactions: Transaction[] = [
      {
        id: "tx-1",
        stayId: stay.id,
        type: "expense",
        amount: 100,
        currency: "USD",
        category: "accommodation",
        date: "2026-08-01",
        note: "",
      },
      {
        id: "tx-2",
        stayId: stay.id,
        type: "income",
        amount: 200,
        currency: "EUR",
        category: "freelance",
        date: "2026-08-02",
        note: "",
      },
    ];

    const summary = calculateBudgetSummary(
      stay,
      transactions,
      FALLBACK_USD_RATES,
    );
    const expectedSpent = Math.round(100 * FALLBACK_USD_RATES.THB * 100) / 100;
    const expectedIncome =
      Math.round(((200 / FALLBACK_USD_RATES.EUR) * FALLBACK_USD_RATES.THB) * 100) / 100;

    expect(summary.spent).toBeCloseTo(expectedSpent, 6);
    expect(summary.income).toBeCloseTo(expectedIncome, 6);
    expect(summary.net).toBeCloseTo(expectedIncome - expectedSpent, 6);
    expect(summary.ratio).toBeCloseTo(expectedSpent / 40_000, 6);
  });

  it("ignores transactions for other stays", () => {
    const transactions: Transaction[] = [
      {
        id: "tx-other",
        stayId: "stay-other",
        type: "expense",
        amount: 999,
        currency: "USD",
        category: "other",
        date: "2026-08-01",
        note: "",
      },
    ];
    const summary = calculateBudgetSummary(
      stay,
      transactions,
      FALLBACK_USD_RATES,
    );
    expect(summary.spent).toBe(0);
    expect(summary.ratio).toBe(0);
  });
});
