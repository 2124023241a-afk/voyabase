import { describe, expect, it } from "vitest";

import { migrateState } from "./local";
import type { NomadState } from "./types";

const v5State = {
  version: 5,
  updatedAt: "2026-08-10T00:00:00.000Z",
  stays: [],
  transactions: [],
  deletedStayIds: [],
  deletedTransactionIds: [],
  settings: {
    defaultCurrency: "USD",
    displayTimezone: "UTC",
    language: "en",
    region: "global",
    updatedAt: "2026-08-10T00:00:00.000Z",
  },
  organization: {
    id: "org-1",
    name: "Remote Co",
    ownerEmail: "owner@example.com",
    billingPlan: "demo" as const,
    monthlyPricePerSeat: 19,
    updatedAt: "2026-08-10T00:00:00.000Z",
  },
  teamMembers: [
    {
      id: "member-1",
      name: "Aiko",
      email: "aiko@example.com",
      role: "member" as const,
      status: "active" as const,
      timezone: "Asia/Tokyo",
      region: "jp" as const,
      workingDays: [1, 2, 3, 4, 5],
      workingHoursStart: "09:00",
      workingHoursEnd: "18:00",
      stays: [],
    },
  ],
} as unknown as NomadState;

describe("schema v5 -> v6 migration", () => {
  it("adds organizationId and default consent to existing team members", () => {
    const migrated = migrateState(v5State);

    expect(migrated.version).toBe(6);
    expect(migrated.teamMembers?.[0].organizationId).toBe("org-1");
    expect(migrated.teamMembers?.[0].consent?.sharedFields).toContain(
      "timezone",
    );
    expect(migrated.teamMembers?.[0].consent?.updatedAt).toBeTruthy();
    expect(migrated.teamMembers?.[0].stays).toEqual([]);
  });
});
