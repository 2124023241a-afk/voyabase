import { describe, expect, it } from "vitest";

import {
  backupFileName,
  parseBackup,
  serializeBackup,
} from "./backup";
import type { NomadState } from "./data-store";

const state: NomadState = {
  version: 3,
  stays: [],
  transactions: [],
  settings: {
    defaultCurrency: "USD",
    displayTimezone: "UTC",
    language: "en",
    region: "global",
  },
  organization: {
    id: "org-1",
    name: "Nomad OS Team",
    ownerEmail: "owner@example.com",
    billingPlan: "demo",
    monthlyPricePerSeat: 9,
  },
  teamMembers: [
    {
      id: "member-1",
      organizationId: "org-1",
      name: "Aiko",
      email: "aiko@example.com",
      role: "member",
      status: "active",
      timezone: "Asia/Tokyo",
      region: "jp",
      workingDays: [1, 2, 3, 4, 5],
      workingHoursStart: "09:00",
      workingHoursEnd: "18:00",
      stays: [],
    },
  ],
};

describe("backup utilities", () => {
  it("serializes and restores state", () => {
    const text = serializeBackup(state);
    const restored = parseBackup(text);
    expect(restored).toEqual(state);
  });

  it("generates a dated backup filename", () => {
    expect(backupFileName()).toMatch(/^nomad-os-backup-\d{4}-\d{2}-\d{2}\.json$/);
  });

  it("rejects malformed backup files", () => {
    expect(() => parseBackup("not json")).toThrow();
    expect(() => parseBackup('{"stays":[]}')).toThrow();
  });
});
