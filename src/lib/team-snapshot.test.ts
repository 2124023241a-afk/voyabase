import { describe, expect, it } from "vitest";

import { buildMemberSnapshot } from "./team-snapshot";
import type { TeamMember } from "./types";

function member(
  sharedFields: TeamMember["consent"] = {
    sharedFields: [
      "timezone",
      "region",
      "stays",
      "visa",
      "tax",
      "availability",
    ],
    updatedAt: "2026-08-10T00:00:00.000Z",
  },
): TeamMember {
  return {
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
    consent: sharedFields,
  };
}

describe("member snapshots", () => {
  it("never includes transactions, budget, notes or descriptions", () => {
    const snapshot = buildMemberSnapshot({
      member: member(),
      stays: [
        {
          id: "stay-1",
          city: "Tokyo",
          country: "Japan",
          countryCode: "JP",
          startDate: "2026-08-01",
          endDate: "2026-08-31",
          visaType: "work",
          visaDaysLeft: 15,
          budgetCurrency: "JPY",
          budgetAmount: 500_000,
          notes: "private note",
        },
      ],
      today: "2026-08-10",
      now: new Date("2026-08-11T01:30:00.000Z"),
    });

    expect(snapshot.stays?.[0]).not.toHaveProperty("budgetAmount");
    expect(snapshot.stays?.[0]).not.toHaveProperty("notes");
    expect(snapshot).not.toHaveProperty("transactions");
    expect(JSON.stringify(snapshot)).not.toContain("500000");
    expect(JSON.stringify(snapshot)).not.toContain("private note");
  });

  it("only returns shared fields selected by the member", () => {
    const snapshot = buildMemberSnapshot({
      member: member({
        sharedFields: ["timezone", "region"],
        updatedAt: "2026-08-10T00:00:00.000Z",
      }),
      stays: [
        {
          id: "stay-1",
          city: "Tokyo",
          country: "Japan",
          countryCode: "JP",
          startDate: "2026-08-01",
          endDate: "2026-08-31",
          visaType: "work",
          visaDaysLeft: 15,
          budgetCurrency: "JPY",
          budgetAmount: 100,
          notes: "",
        },
      ],
      today: "2026-08-10",
    });

    expect(snapshot.timezone).toBe("Asia/Tokyo");
    expect(snapshot.region).toBe("jp");
    expect(snapshot.stays).toBeUndefined();
    expect(snapshot.nextTaxDeadline).toBeUndefined();
  });

  it("derives the next tax deadline from the member region", () => {
    const snapshot = buildMemberSnapshot({
      member: member({
        sharedFields: ["tax"],
        updatedAt: "2026-08-10T00:00:00.000Z",
      }),
      today: "2026-08-10",
    });

    expect(snapshot.nextTaxDeadline).toBe("2027-03-15");
  });
});
