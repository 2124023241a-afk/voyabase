import { describe, expect, it } from "vitest";

import type { NomadState } from "./data-store";
import {
  canAddStay,
  canAddTransaction,
  FREE_STAY_LIMIT,
  FREE_TRANSACTION_LIMIT,
  formatPlanUsage,
  remainingTransactionQuota,
} from "./plan-limits";

function state(stays: number, transactions: number): NomadState {
  return {
    version: 4,
    stays: Array.from({ length: stays }, (_, index) => ({
      id: `stay-${index}`,
      city: "City",
      country: "Country",
      countryCode: "TH",
      startDate: "2026-08-01",
      endDate: "2026-08-31",
      visaType: "visa-free" as const,
      visaDaysLeft: 30,
      budgetCurrency: "USD" as const,
      budgetAmount: 1000,
      notes: "",
    })),
    transactions: Array.from({ length: transactions }, (_, index) => ({
      id: `tx-${index}`,
      stayId: "stay-0",
      type: "expense" as const,
      amount: 10,
      currency: "USD" as const,
      category: "Food",
      date: "2026-08-01",
      note: "",
    })),
    settings: {
      defaultCurrency: "USD",
      displayTimezone: "UTC",
      language: "en",
      region: "global",
    },
  };
}

describe("plan limits", () => {
  it("allows free users to add stays and transactions under the limit", () => {
    expect(canAddStay(state(0, 0), "free").allowed).toBe(true);
    expect(canAddTransaction(state(0, 0), "free").allowed).toBe(true);
  });

  it("blocks free users at the stay and transaction limits", () => {
    expect(canAddStay(state(FREE_STAY_LIMIT, 0), "free").reason).toBe(
      "stay-limit",
    );
    expect(
      canAddTransaction(state(0, FREE_TRANSACTION_LIMIT), "free").reason,
    ).toBe("transaction-limit");
  });

  it("always allows pro users", () => {
    expect(canAddStay(state(FREE_STAY_LIMIT, 0), "pro").allowed).toBe(true);
    expect(
      canAddTransaction(state(0, FREE_TRANSACTION_LIMIT), "pro").allowed,
    ).toBe(true);
  });

  it("does not count sample data against the free quota", () => {
    const withSamples = state(FREE_STAY_LIMIT + 2, 0);
    withSamples.stays = withSamples.stays.map((stay, index) => ({
      ...stay,
      sample: index < FREE_STAY_LIMIT + 1,
    }));
    expect(canAddStay(withSamples, "free").allowed).toBe(true);
  });

  it("caps CSV imports to the remaining free transaction quota", () => {
    const existing = state(0, FREE_TRANSACTION_LIMIT - 5).transactions;
    expect(remainingTransactionQuota(existing, "free")).toBe(5);
    expect(remainingTransactionQuota(existing, "pro")).toBe(Infinity);
  });

  it("formats remaining quota in the selected language", () => {
    expect(formatPlanUsage(state(1, 2), "en")).toContain("1/2 stays");
    expect(formatPlanUsage(state(1, 2), "zh")).toContain("1/2 停留");
  });
});
