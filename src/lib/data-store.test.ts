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

  it("keeps a remote tombstone even when the local entity is newer", () => {
    const local = state({
      stays: [
        {
          id: "stay-deleted",
          city: "Locally edited",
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
    const remote = state({
      updatedAt: "2026-08-07T11:00:00.000Z",
      deletedStayIds: ["stay-deleted"],
    });

    expect(mergeStates(local, remote).stays).toHaveLength(0);
  });

  it("merges team members and keeps the newer organization", () => {
    const local = state({
      updatedAt: "2026-08-07T08:00:00.000Z",
      organization: {
        id: "org-1",
        name: "Local Co",
        ownerEmail: "owner@example.com",
        billingPlan: "demo",
        monthlyPricePerSeat: 9,
        updatedAt: "2026-08-07T08:00:00.000Z",
      },
      teamMembers: [
        {
          id: "member-1",
          organizationId: "org-1",
          name: "Local Aiko",
          email: "aiko@example.com",
          role: "member",
          status: "active",
          timezone: "Asia/Tokyo",
          region: "jp",
          workingDays: [1, 2, 3, 4, 5],
          workingHoursStart: "09:00",
          workingHoursEnd: "18:00",
          stays: [],
          updatedAt: "2026-08-07T08:00:00.000Z",
        },
      ],
    });
    const remote = state({
      updatedAt: "2026-08-07T09:00:00.000Z",
      organization: {
        id: "org-1",
        name: "Remote Co",
        ownerEmail: "owner@example.com",
        billingPlan: "employer",
        monthlyPricePerSeat: 12,
        updatedAt: "2026-08-07T09:00:00.000Z",
      },
      teamMembers: [
        {
          id: "member-1",
          organizationId: "org-1",
          name: "Remote Aiko",
          email: "aiko@example.com",
          role: "member",
          status: "active",
          timezone: "Asia/Tokyo",
          region: "jp",
          workingDays: [1, 2, 3, 4, 5],
          workingHoursStart: "09:00",
          workingHoursEnd: "18:00",
          stays: [],
          updatedAt: "2026-08-07T09:00:00.000Z",
        },
      ],
    });

    const merged = mergeStates(local, remote);
    expect(merged.organization?.name).toBe("Remote Co");
    expect(merged.teamMembers?.[0].name).toBe("Remote Aiko");
  });

  it("honors team member tombstones", () => {
    const local = state({
      deletedMemberIds: ["member-removed"],
    });
    const remote = state({
      teamMembers: [
        {
          id: "member-removed",
          organizationId: "org-1",
          name: "Should not return",
          email: "gone@example.com",
          role: "member",
          status: "active",
          timezone: "UTC",
          region: "global",
          workingDays: [1, 2, 3, 4, 5],
          workingHoursStart: "09:00",
          workingHoursEnd: "17:00",
          stays: [],
        },
      ],
    });

    expect(mergeStates(local, remote).teamMembers).toEqual([]);
  });
});
