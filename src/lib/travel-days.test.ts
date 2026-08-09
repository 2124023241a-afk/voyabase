import { describe, expect, it } from "vitest";

import {
  coveredDaysInWindow,
  feieProgress,
  FEIE_MIN_DAYS,
  projectedThresholdDate,
  travelDayCounts,
} from "./travel-days";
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

describe("travelDayCounts", () => {
  const today = "2026-08-08";

  it("splits actual and planned days per country", () => {
    const result = travelDayCounts(
      [
        stay("s1", "TH", "Thailand", "2026-07-20", "2026-08-08"),
        stay("s2", "PT", "Portugal", "2026-09-01", "2026-09-30"),
      ],
      today,
    );

    const thailand = result.find((item) => item.countryCode === "TH");
    const portugal = result.find((item) => item.countryCode === "PT");
    expect(thailand?.actualDays).toBe(20);
    expect(thailand?.plannedDays).toBe(0);
    expect(portugal?.actualDays).toBe(0);
    expect(portugal?.plannedDays).toBe(30);
  });

  it("counts inclusive nights and clips to the rolling window", () => {
    const result = travelDayCounts(
      [
        stay(
          "s1",
          "PT",
          "Portugal",
          "2025-08-01",
          "2025-08-12",
        ),
        stay("s2", "PT", "Portugal", "2026-08-01", "2026-08-08"),
      ],
      today,
    );

    expect(result[0].actualDays).toBe(12);
  });
});

describe("projectedThresholdDate", () => {
  const today = "2026-08-08";

  it("returns today when the rolling window already crosses the threshold", () => {
    const stays = [
      stay("s1", "TH", "Thailand", "2026-01-01", "2026-08-08"),
    ];
    expect(projectedThresholdDate(stays, today, "TH", 180)).toBe(today);
  });

  it("projects the earliest future date that crosses the threshold", () => {
    const stays = [
      stay("s1", "PT", "Portugal", "2026-09-01", "2027-03-02"),
    ];
    expect(projectedThresholdDate(stays, today, "PT", 183)).toBe(
      "2027-03-02",
    );
  });

  it("returns null when planned stays cannot cross the threshold", () => {
    const stays = [stay("s1", "PT", "Portugal", "2026-09-01", "2026-10-01")];
    expect(projectedThresholdDate(stays, today, "PT", 183)).toBeNull();
  });
});

describe("feieProgress", () => {
  const today = "2026-08-08";

  it("counts only non-US days in the best 12-month window", () => {
    const result = feieProgress(
      [
        stay("s1", "TH", "Thailand", "2026-01-01", "2026-06-30"),
        stay("s2", "US", "United States", "2026-07-01", "2026-07-31"),
        stay("s3", "JP", "Japan", "2026-08-01", "2026-08-08"),
      ],
      today,
    );

    expect(result.bestDays).toBe(189);
    expect(result.currentWindowDays).toBe(189);
  });

  it("projects the completion date when planned travel reaches 330 days", () => {
    const stays = [
      stay("s1", "TH", "Thailand", "2025-09-01", "2026-06-30"),
      stay("s2", "PT", "Portugal", "2027-01-01", "2027-12-31"),
    ];
    const result = feieProgress(stays, today);

    expect(result.projectedCompletionDate).not.toBeNull();
    expect(result.bestDays).toBeLessThan(FEIE_MIN_DAYS);
  });
});

describe("coveredDaysInWindow", () => {
  it("merges overlapping and adjacent stays without double counting", () => {
    const days = coveredDaysInWindow(
      [
        { startDate: "2026-01-01", endDate: "2026-01-10" },
        { startDate: "2026-01-08", endDate: "2026-01-20" },
      ],
      "2026-01-01",
      "2026-01-31",
    );
    expect(days).toBe(20);
  });
});
