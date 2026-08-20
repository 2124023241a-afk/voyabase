import { describe, expect, it } from "vitest";

import {
  createMemberShareToken,
  teamAvailability,
  teamBilling,
  teamComplianceHealth,
  teamComplianceRows,
  teamTaxCalendar,
} from "./team";
import type { Organization, TeamMember } from "./types";

const organization: Organization = {
  id: "org-1",
  name: "Remote Co",
  ownerEmail: "owner@example.com",
  billingPlan: "employer",
  monthlyPricePerSeat: 19,
};

function member(overrides: Partial<TeamMember> = {}): TeamMember {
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
    stays: [
      {
        id: "stay-1",
        city: "Tokyo",
        country: "Japan",
        countryCode: "JP",
        startDate: "2026-07-20",
        endDate: "2026-08-25",
        visaType: "work",
        visaDaysLeft: 15,
        budgetCurrency: "JPY",
        budgetAmount: 0,
        notes: "",
      },
    ],
    ...overrides,
  };
}

describe("teamBilling", () => {
  it("bills only active seats and estimates monthly and yearly totals", () => {
    const active = member();
    const invited = member({
      id: "member-2",
      name: "Nora",
      email: "nora@example.com",
      status: "invited",
    });

    expect(teamBilling(organization, [active, invited])).toEqual({
      activeSeats: 1,
      invitedSeats: 1,
      monthlyTotal: 99,
      yearlyTotal: 1188,
    });
  });

  it("adds extra per-seat pricing beyond the first five seats", () => {
    const members = Array.from({ length: 7 }, (_, index) =>
      member({
        id: `member-${index}`,
        email: `member-${index}@example.com`,
      }),
    );
    expect(teamBilling(organization, members).monthlyTotal).toBe(137);
  });
});

describe("teamComplianceRows", () => {
  it("returns a row per member with stay, visa and tax context", () => {
    const rows = teamComplianceRows(
      [member()],
      "2026-08-10",
    );

    expect(rows[0].memberName).toBe("Aiko");
    expect(rows[0].stay?.city).toBe("Tokyo");
    expect(rows[0].stayStatus).toBe("active");
    expect(rows[0].visaDaysLeft).toBeGreaterThan(0);
    expect(rows[0].nextTaxDeadline?.date).toBe("2027-03-15");
  });

  it("flags late visa, ending stays and near tax deadlines as risks", () => {
    const risky = member({
      stays: [
        {
          id: "stay-risky",
          city: "Tokyo",
          country: "Japan",
          countryCode: "JP",
          startDate: "2026-07-20",
          endDate: "2026-08-15",
          visaType: "work",
          visaDaysLeft: 5,
          budgetCurrency: "JPY",
          budgetAmount: 0,
          notes: "",
        },
      ],
    });

    const rows = teamComplianceRows([risky], "2026-08-10");
    expect(rows[0].daysUntilEnd).toBe(5);
    expect(rows[0].visaDaysLeft).toBeLessThanOrEqual(14);
    expect(rows[0].riskCount).toBeGreaterThan(0);
  });
});

describe("teamTaxCalendar", () => {
  it("lists member deadlines for a year sorted by date", () => {
    const events = teamTaxCalendar([member({ region: "us" })], 2026);
    expect(events.length).toBe(5);
    expect(events[0].date).toBe("2026-04-15");
    expect(events[3].date).toBe("2027-01-15");
  });
});

describe("teamAvailability", () => {
  it("detects weekday working hours in the member timezone", () => {
    const date = new Date("2026-08-11T09:30:00.000Z");
    const availability = teamAvailability(member(), date);

    expect(availability.localTime).toBe("18:30");
    expect(availability.available).toBe(false);
  });

  it("returns available inside the working window", () => {
    const date = new Date("2026-08-11T01:30:00.000Z");
    const availability = teamAvailability(member(), date);

    expect(availability.localTime).toBe("10:30");
    expect(availability.available).toBe(true);
  });
});

describe("teamComplianceHealth", () => {
  it("reports active, at-risk and critical members", () => {
    const healthy = member({
      id: "member-healthy",
      name: "Healthy",
      region: "global",
      stays: [],
      workingDays: [1, 2, 3, 4, 5],
      workingHoursStart: "00:00",
      workingHoursEnd: "23:59",
    });
    const risky = member({
      id: "member-risky",
      name: "Risky",
      region: "us",
      stays: [
        {
          id: "stay-2",
          city: "Lisbon",
          country: "Portugal",
          countryCode: "PT",
          startDate: "2026-08-01",
          endDate: "2026-08-28",
          visaType: "tourist",
          visaDaysLeft: 5,
          budgetCurrency: "EUR",
          budgetAmount: 0,
          notes: "",
        },
      ],
    });
    const health = teamComplianceHealth(
      [healthy, risky],
      "2026-08-19",
      new Date("2026-08-11T01:30:00.000Z"),
    );
    expect(health.totalMembers).toBe(2);
    expect(health.activeMembers).toBe(2);
    expect(health.atRiskMembers).toBeGreaterThanOrEqual(1);
    expect(health.criticalMembers).toBeGreaterThanOrEqual(1);
    expect(health.deadlinesNext30).toBeGreaterThan(0);
  });

  it("counts members available now by working hours", () => {
    const availability = teamAvailability(
      member({
        workingDays: [1, 2, 3, 4, 5],
        workingHoursStart: "09:00",
        workingHoursEnd: "18:00",
      }),
      new Date("2026-08-11T01:30:00.000Z"),
    );
    expect(availability.available).toBe(true);
  });
});

describe("member share token", () => {
  it("generates opaque, unguessable share tokens", () => {
    const first = createMemberShareToken();
    const second = createMemberShareToken();

    expect(first).not.toBe(second);
    expect(first.length).toBeGreaterThanOrEqual(16);
  });

  it("does not embed member data in the share token", () => {
    const token = createMemberShareToken();
    expect(token).not.toContain("Aiko");
    expect(token).not.toContain("Asia/Tokyo");
  });
});
