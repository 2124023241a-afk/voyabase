import { describe, expect, it } from "vitest";

import {
  isSchengenCountry,
  planTrip,
  schengenUsedDays,
  tripDays,
} from "./planner";
import type { Stay } from "./types";

const TODAY = "2026-09-15";

function stay(overrides: Partial<Stay> = {}): Stay {
  return {
    id: "stay-1",
    city: "Paris",
    country: "France",
    countryCode: "FR",
    startDate: "2026-05-01",
    endDate: "2026-07-29",
    visaType: "visa-free",
    visaDaysLeft: 0,
    budgetCurrency: "EUR",
    budgetAmount: 0,
    notes: "",
    ...overrides,
  };
}

describe("schengen helpers", () => {
  it("knows the Schengen members", () => {
    expect(isSchengenCountry("FR")).toBe(true);
    expect(isSchengenCountry("BG")).toBe(true);
    expect(isSchengenCountry("IE")).toBe(false);
    expect(isSchengenCountry("GB")).toBe(false);
  });

  it("counts days used in the window ending today", () => {
    // May 1 – Jul 29 is exactly 90 days and inside the last 180 days.
    expect(schengenUsedDays([stay()], TODAY)).toBe(90);
  });

  it("counts inclusive trip days", () => {
    expect(tripDays("2026-10-01", "2026-10-10")).toBe(10);
    expect(tripDays("2026-10-01", "2026-10-01")).toBe(1);
  });
});

describe("planTrip", () => {
  it("flags a Schengen breach and reports the first offending day", () => {
    const result = planTrip({
      existingStays: [stay()],
      draft: {
        countryCode: "ES",
        startDate: "2026-10-01",
        endDate: "2026-10-10",
        visaType: "visa-free",
      },
      today: TODAY,
    });
    const schengen = result.checks.find((check) => check.kind === "schengen");
    expect(schengen?.level).toBe("breach");
    expect(schengen?.days).toBeGreaterThan(90);
    expect(schengen?.breachDate).toBe("2026-10-01");
    expect(result.schengen.remainingDays).toBe(0);
  });

  it("passes a short Schengen trip once the window has room", () => {
    const result = planTrip({
      existingStays: [stay({ startDate: "2026-08-01", endDate: "2026-08-20" })],
      draft: {
        countryCode: "ES",
        startDate: "2026-12-01",
        endDate: "2026-12-10",
        visaType: "visa-free",
      },
      today: TODAY,
    });
    const schengen = result.checks.find((check) => check.kind === "schengen");
    expect(schengen?.level).toBe("clear");
    expect(result.schengen.remainingDays).toBe(70);
  });

  it("flags a visa allowance breach per passport", () => {
    const draft = {
      countryCode: "TH",
      startDate: "2026-11-01",
      endDate: "2026-12-10",
      visaType: "visa-free" as const,
    };
    const result = planTrip({
      existingStays: [],
      draft,
      nationality: "US",
      today: TODAY,
    });
    const visa = result.checks.find((check) => check.kind === "visa");
    expect(visa?.level).toBe("breach");
    expect(visa?.limit).toBe(30);
    expect(visa?.days).toBe(40);
  });

  it("flags residency impact for the destination country", () => {
    const result = planTrip({
      existingStays: [
        stay({
          countryCode: "PT",
          country: "Portugal",
          startDate: "2026-01-01",
          endDate: "2026-06-30",
        }),
      ],
      draft: {
        countryCode: "PT",
        startDate: "2026-10-01",
        endDate: "2026-10-30",
        visaType: "visa-free",
      },
      today: TODAY,
    });
    const residency = result.checks.find(
      (check) => check.kind === "residency",
    );
    expect(residency?.level).toBe("breach");
    expect(residency?.limit).toBe(183);
    expect(residency?.days).toBeGreaterThanOrEqual(183);
  });

  it("skips the Schengen check for non-Schengen destinations", () => {
    const result = planTrip({
      existingStays: [stay()],
      draft: {
        countryCode: "GE",
        startDate: "2026-11-01",
        endDate: "2026-11-20",
        visaType: "visa-free",
      },
      today: TODAY,
    });
    expect(result.checks.some((check) => check.kind === "schengen")).toBe(
      false,
    );
    expect(result.checks.some((check) => check.kind === "visa")).toBe(true);
    expect(result.checks.some((check) => check.kind === "residency")).toBe(
      true,
    );
  });

  it("respects passport-specific allowances", () => {
    const us = planTrip({
      existingStays: [],
      draft: {
        countryCode: "BR",
        startDate: "2026-11-01",
        endDate: "2026-11-20",
        visaType: "visa-free",
      },
      nationality: "US",
      today: TODAY,
    });
    const eu = planTrip({
      existingStays: [],
      draft: {
        countryCode: "BR",
        startDate: "2026-11-01",
        endDate: "2026-11-20",
        visaType: "visa-free",
      },
      nationality: "EU",
      today: TODAY,
    });
    // US passports have no visa-free rule for Brazil, so no allowance check.
    expect(us.checks.some((check) => check.kind === "visa")).toBe(false);
    const euVisa = eu.checks.find((check) => check.kind === "visa");
    expect(euVisa?.limit).toBe(90);
    expect(euVisa?.level).toBe("clear");
  });
});