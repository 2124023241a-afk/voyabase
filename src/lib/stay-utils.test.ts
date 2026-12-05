import { describe, expect, it } from "vitest";

import {
  daysBetween,
  daysUntilEnd,
  daysUntilStart,
  deriveAlerts,
  dashboardSummary,
  stayStatus,
  todayInTimezone,
} from "./stay-utils";
import type { Stay } from "./types";

const baseStay: Stay = {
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

describe("date math", () => {
  it("counts calendar days between date-only strings", () => {
    expect(daysBetween("2026-08-02", "2026-08-20")).toBe(18);
    expect(daysBetween("2026-08-02", "2026-09-02")).toBe(31);
    expect(daysBetween("2026-08-02", "2026-08-02")).toBe(0);
  });

  it("resolves today in the display timezone", () => {
    const now = new Date("2026-08-01T17:00:00.000Z");
    expect(todayInTimezone("Asia/Shanghai", now)).toBe("2026-08-02");
    expect(todayInTimezone("UTC", now)).toBe("2026-08-01");
  });
});

describe("stay status and countdowns", () => {
  const today = "2026-08-02";

  it("classifies active, upcoming and ended stays", () => {
    expect(stayStatus(baseStay, today)).toBe("active");
    expect(
      stayStatus({ ...baseStay, startDate: "2026-08-10" }, today),
    ).toBe("upcoming");
    expect(
      stayStatus({ ...baseStay, endDate: "2026-07-30" }, today),
    ).toBe("ended");
  });

  it("computes countdowns with explicit day units", () => {
    expect(daysUntilEnd(baseStay, today)).toBe(18);
    expect(
      daysUntilStart({ ...baseStay, startDate: "2026-08-10" }, today),
    ).toBe(8);
  });

  it("sorts current work before finished stays in the itinerary", async () => {
    const utils = (await import("./stay-utils")) as typeof import("./stay-utils") & {
      sortStaysForWorkbench: (stays: Stay[], today: string) => Stay[];
    };
    const ended = {
      ...baseStay,
      id: "ended",
      startDate: "2026-05-01",
      endDate: "2026-05-31",
    };
    const active = {
      ...baseStay,
      id: "active",
      startDate: "2026-08-01",
      endDate: "2026-08-20",
    };
    const upcoming = {
      ...baseStay,
      id: "upcoming",
      startDate: "2026-09-01",
      endDate: "2026-09-20",
    };

    expect(
      utils
        .sortStaysForWorkbench([ended, upcoming, active], today)
        .map((stay) => stay.id),
    ).toEqual(["active", "upcoming", "ended"]);
  });
});

describe("derived alerts", () => {
  const today = "2026-08-02";

  it("flags stays ending within 14 days as warnings", () => {
    const alerts = deriveAlerts(
      [{ ...baseStay, endDate: "2026-08-12", visaDaysLeft: 90 }],
      today,
    );
    expect(alerts).toHaveLength(1);
    expect(alerts[0].kind).toBe("stay-ending");
    expect(alerts[0].severity).toBe("warning");
    expect(alerts[0].days).toBe(10);
  });

  it("escalates to critical when fewer than 3 days remain", () => {
    const alerts = deriveAlerts(
      [{ ...baseStay, endDate: "2026-08-04", visaDaysLeft: 90 }],
      today,
    );
    expect(alerts[0].severity).toBe("critical");
  });

  it("flags expiring visas for active and upcoming stays only", () => {
    const active = deriveAlerts(
      [{ ...baseStay, visaDaysLeft: 5 }],
      today,
    );
    const upcoming = deriveAlerts(
      [
        {
          ...baseStay,
          startDate: "2026-08-10",
          endDate: "2026-08-30",
          visaDaysLeft: 2,
        },
      ],
      today,
    );
    const ended = deriveAlerts(
      [
        {
          ...baseStay,
          startDate: "2026-06-01",
          endDate: "2026-06-30",
          visaDaysLeft: 0,
        },
      ],
      today,
    );

    expect(active[0].kind).toBe("visa-expiring");
    expect(active[0].severity).toBe("warning");
    expect(upcoming[0].severity).toBe("critical");
    expect(ended).toHaveLength(0);
  });

  it("returns no alerts for safe stays", () => {
    const alerts = deriveAlerts(
      [{ ...baseStay, endDate: "2026-12-01", visaDaysLeft: 90 }],
      today,
    );
    expect(alerts).toHaveLength(0);
  });
});

describe("dashboard summary", () => {
  const today = "2026-08-02";

  it("counts stays and picks active and next stays", () => {
    const stays: Stay[] = [
      baseStay,
      {
        ...baseStay,
        id: "stay-2",
        city: "Lisbon",
        startDate: "2026-09-01",
        endDate: "2026-10-15",
      },
      {
        ...baseStay,
        id: "stay-3",
        city: "Tokyo",
        startDate: "2026-05-10",
        endDate: "2026-06-05",
      },
    ];

    const summary = dashboardSummary(stays, today);
    expect(summary.total).toBe(3);
    expect(summary.activeCount).toBe(1);
    expect(summary.upcomingCount).toBe(1);
    expect(summary.endedCount).toBe(1);
    expect(summary.activeStay?.city).toBe("Chiang Mai");
    expect(summary.nextStay?.city).toBe("Lisbon");
  });
});
