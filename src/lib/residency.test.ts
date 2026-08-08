import { describe, expect, it } from "vitest";

import {
  analyzeResidency,
  COUNTRY_RESIDENCY_RULES,
  DEFAULT_RESIDENCY_THRESHOLD_DAYS,
  residencyRuleForCountry,
} from "./residency";
import type { Stay } from "./types";

const baseStay: Stay = {
  id: "stay-1",
  city: "Chiang Mai",
  country: "Thailand",
  countryCode: "TH",
  startDate: "2026-07-20",
  endDate: "2026-08-12",
  visaType: "visa-free",
  visaDaysLeft: 90,
  budgetCurrency: "THB",
  budgetAmount: 40_000,
  notes: "",
};

function stay(
  id: string,
  countryCode: string,
  country: string,
  startDate: string,
  endDate: string,
): Stay {
  return { ...baseStay, id, countryCode, country, startDate, endDate };
}

describe("residency rules", () => {
  it("uses country-specific thresholds and a conservative default", () => {
    expect(COUNTRY_RESIDENCY_RULES.TH.days).toBe(180);
    expect(COUNTRY_RESIDENCY_RULES.PT.days).toBe(183);
    expect(residencyRuleForCountry("pt").days).toBe(183);
    expect(residencyRuleForCountry("XX").days).toBe(
      DEFAULT_RESIDENCY_THRESHOLD_DAYS,
    );
  });
});

describe("analyzeResidency", () => {
  const today = "2026-08-08";

  it("counts inclusive nights inside the rolling 365-day window", () => {
    const result = analyzeResidency(
      [
        stay("s1", "TH", "Thailand", "2025-08-09", "2025-08-18"),
        stay("s2", "TH", "Thailand", "2026-08-01", "2026-08-08"),
      ],
      today,
    );

    expect(result.totalDays).toBe(18);
    expect(result.countries).toHaveLength(1);
    expect(result.countries[0].currentDays).toBe(18);
    expect(result.countries[0].countryCode).toBe("TH");
  });

  it("clips stays that cross the window boundary", () => {
    const result = analyzeResidency(
      [
        stay(
          "s1",
          "PT",
          "Portugal",
          "2025-07-30",
          "2025-08-12",
        ),
      ],
      today,
    );

    expect(result.windowStart).toBe("2025-08-09");
    expect(result.countries[0].currentDays).toBe(4);
  });

  it("aggregates multiple stays in the same country", () => {
    const result = analyzeResidency(
      [
        stay("s1", "TH", "Thailand", "2025-12-01", "2025-12-31"),
        stay("s2", "TH", "Thailand", "2026-01-01", "2026-01-31"),
      ],
      today,
    );

    expect(result.countries[0].currentDays).toBe(62);
    expect(result.primaryCountry?.countryCode).toBe("TH");
  });

  it("ranks countries by current days and computes threshold percent", () => {
    const result = analyzeResidency(
      [
        stay("s1", "TH", "Thailand", "2026-01-01", "2026-04-01"),
        stay("s2", "JP", "Japan", "2026-04-02", "2026-05-01"),
      ],
      today,
    );

    expect(result.countries[0].countryCode).toBe("TH");
    expect(result.countries[1].countryCode).toBe("JP");
    expect(result.countries[0].currentDays).toBe(91);
    expect(result.countries[0].thresholdDays).toBe(180);
    expect(result.countries[0].thresholdPercent).toBeCloseTo(50.56, 1);
  });

  it("projects upcoming stays inside the next 365 days", () => {
    const result = analyzeResidency(
      [
        stay("s1", "PT", "Portugal", "2026-09-01", "2027-01-31"),
      ],
      today,
    );

    expect(result.countries[0].currentDays).toBe(0);
    expect(result.countries[0].upcomingDays).toBe(153);
    expect(result.countries[0].projectedThresholdPercent).toBeCloseTo(83.61, 1);
    expect(result.primaryCountry).toBeNull();
    expect(result.projectedPrimaryCountry?.countryCode).toBe("PT");
  });

  it("escalates watch and risk based on current days", () => {
    const watch = analyzeResidency(
      [
        stay(
          "s1",
          "TH",
          "Thailand",
          "2026-01-01",
          "2026-06-01",
        ),
      ],
      today,
    );
    const risk = analyzeResidency(
      [
        stay(
          "s1",
          "TH",
          "Thailand",
          "2025-12-01",
          "2026-08-08",
        ),
      ],
      today,
    );

    expect(watch.risk).toBe("watch");
    expect(risk.risk).toBe("risk");
    expect(risk.countries[0].currentDays).toBeGreaterThan(180);
  });

  it("returns a clear, empty analysis for no stays", () => {
    const result = analyzeResidency([], today);
    expect(result.totalDays).toBe(0);
    expect(result.primaryCountry).toBeNull();
    expect(result.risk).toBe("clear");
  });
});
