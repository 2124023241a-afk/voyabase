import { describe, expect, it } from "vitest";

import { mergeStates, type NomadState } from "./data-store";

function state(overrides: Partial<NomadState> = {}): NomadState {
  return {
    version: 4,
    updatedAt: "2026-08-07T00:00:00.000Z",
    stays: [],
    transactions: [],
    settings: {
      defaultCurrency: "USD",
      displayTimezone: "UTC",
      language: "en",
      region: "global",
      updatedAt: "2026-08-07T00:00:00.000Z",
    },
    ...overrides,
  };
}

describe("mergeStates", () => {
  it("keeps the newer stay when both sides edited the same stay", () => {
    const local = state({
      updatedAt: "2026-08-07T08:00:00.000Z",
      stays: [
        {
          id: "stay-1",
          city: "Old",
          country: "Old",
          countryCode: "TH",
          startDate: "2026-08-01",
          endDate: "2026-08-31",
          visaType: "visa-free",
          visaDaysLeft: 30,
          budgetCurrency: "THB",
          budgetAmount: 10_000,
          notes: "",
          updatedAt: "2026-08-07T08:00:00.000Z",
        },
      ],
    });
    const remote = state({
      updatedAt: "2026-08-07T09:00:00.000Z",
      stays: [
        {
          id: "stay-1",
          city: "New",
          country: "Thailand",
          countryCode: "TH",
          startDate: "2026-08-01",
          endDate: "2026-08-31",
          visaType: "visa-free",
          visaDaysLeft: 30,
          budgetCurrency: "THB",
          budgetAmount: 12_000,
          notes: "",
          updatedAt: "2026-08-07T09:00:00.000Z",
        },
      ],
    });

    const merged = mergeStates(local, remote);
    expect(merged.stays).toHaveLength(1);
    expect(merged.stays[0].city).toBe("New");
    expect(merged.stays[0].budgetAmount).toBe(12_000);
  });

  it("unions independent stays and transactions from both sides", () => {
    const local = state({
      stays: [
        {
          id: "stay-local",
          city: "Bangkok",
          country: "Thailand",
          countryCode: "TH",
          startDate: "2026-08-01",
          endDate: "2026-08-31",
          visaType: "visa-free",
          visaDaysLeft: 30,
          budgetCurrency: "THB",
          budgetAmount: 10_000,
          notes: "",
          updatedAt: "2026-08-07T08:00:00.000Z",
        },
      ],
    });
    const remote = state({
      transactions: [
        {
          id: "tx-remote",
          stayId: "stay-remote",
          type: "income",
          amount: 500,
          currency: "USD",
          category: "Freelance",
          date: "2026-08-05",
          note: "",
          updatedAt: "2026-08-07T09:00:00.000Z",
        },
      ],
    });

    const merged = mergeStates(local, remote);
    expect(merged.stays).toHaveLength(1);
    expect(merged.transactions).toHaveLength(1);
    expect(merged.transactions[0].id).toBe("tx-remote");
  });

  it("prefers the newer settings object", () => {
    const local = state({
      settings: {
        defaultCurrency: "USD",
        displayTimezone: "UTC",
        language: "en",
        region: "global",
        updatedAt: "2026-08-07T08:00:00.000Z",
      },
    });
    const remote = state({
      settings: {
        defaultCurrency: "JPY",
        displayTimezone: "Asia/Tokyo",
        language: "ja",
        region: "jp",
        updatedAt: "2026-08-07T10:00:00.000Z",
      },
    });

    expect(mergeStates(local, remote).settings.language).toBe("ja");
  });

  it("honors deletions with tombstones instead of resurrecting entities", () => {
    const local = state({
      stays: [
        {
          id: "stay-deleted",
          city: "Deleted",
          country: "Thailand",
          countryCode: "TH",
          startDate: "2026-08-01",
          endDate: "2026-08-31",
          visaType: "visa-free",
          visaDaysLeft: 30,
          budgetCurrency: "THB",
          budgetAmount: 10_000,
          notes: "",
          updatedAt: "2026-08-07T11:00:00.000Z",
        },
      ],
      deletedStayIds: ["stay-deleted"],
    });
    const remote = state({
      stays: [
        {
          id: "stay-deleted",
          city: "Should not return",
          country: "Thailand",
          countryCode: "TH",
          startDate: "2026-08-01",
          endDate: "2026-08-31",
          visaType: "visa-free",
          visaDaysLeft: 30,
          budgetCurrency: "THB",
          budgetAmount: 10_000,
          notes: "",
          updatedAt: "2026-08-07T12:00:00.000Z",
        },
      ],
    });

    expect(mergeStates(local, remote).stays).toHaveLength(0);
  });
});
