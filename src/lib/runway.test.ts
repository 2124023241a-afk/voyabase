import { describe, expect, it } from "vitest";

import { FALLBACK_USD_RATES } from "./finance";
import { addMonths, calculateRunway } from "./runway";
import type { Transaction } from "./types";

function tx(
  id: string,
  date: string,
  type: "income" | "expense",
  amount: number,
  currency: Transaction["currency"] = "USD",
): Transaction {
  return {
    id,
    stayId: "stay-1",
    type,
    amount,
    currency,
    category: type === "income" ? "Freelance" : "Accommodation",
    date,
    note: "",
  };
}

describe("calculateRunway", () => {
  it("averages expenses across months with data", () => {
    const result = calculateRunway({
      transactions: [
        tx("1", "2026-06-01", "expense", 1000),
        tx("2", "2026-07-01", "expense", 1400),
      ],
      rates: FALLBACK_USD_RATES,
      defaultCurrency: "USD",
      today: "2026-08-08",
    });
    expect(result.monthsWithData).toBe(2);
    expect(result.monthlyExpense).toBe(1200);
    expect(result.monthlyIncome).toBe(0);
  });

  it("converts transactions to the default currency", () => {
    const result = calculateRunway({
      transactions: [tx("1", "2026-07-01", "expense", 35_500, "THB")],
      rates: FALLBACK_USD_RATES,
      defaultCurrency: "USD",
      today: "2026-08-08",
    });
    expect(result.monthlyExpense).toBeCloseTo(1000, 5);
  });

  it("computes runway months and depletion date from savings", () => {
    const result = calculateRunway({
      transactions: [tx("1", "2026-07-01", "expense", 2000)],
      rates: FALLBACK_USD_RATES,
      defaultCurrency: "USD",
      savings: 5000,
      today: "2026-08-08",
    });
    expect(result.runwayMonths).toBe(2.5);
    expect(result.runwayDate).toBe("2026-10-23");
  });

  it("returns null runway when savings are missing or expense is zero", () => {
    const noSavings = calculateRunway({
      transactions: [tx("1", "2026-07-01", "expense", 1000)],
      rates: FALLBACK_USD_RATES,
      defaultCurrency: "USD",
      today: "2026-08-08",
    });
    expect(noSavings.runwayMonths).toBeNull();

    const zeroExpense = calculateRunway({
      transactions: [tx("1", "2026-07-01", "income", 1000)],
      rates: FALLBACK_USD_RATES,
      defaultCurrency: "USD",
      savings: 1000,
      today: "2026-08-08",
    });
    expect(zeroExpense.monthlyExpense).toBe(0);
    expect(zeroExpense.runwayMonths).toBeNull();
  });
});

describe("addMonths", () => {
  it("adds whole months to a date", () => {
    expect(addMonths("2026-08-08", 2)).toBe("2026-10-08");
    expect(addMonths("2026-11-15", 3)).toBe("2027-02-15");
    expect(addMonths("2026-08-08", 0)).toBe("2026-08-08");
  });
});
