import { describe, expect, it } from "vitest";

import {
  buildComplianceCalendar,
  urgencyFor,
} from "./compliance-calendar";
import { buildTaxChecklist } from "./tax-checklist";
import { nextTaxDeadline, taxDeadlines } from "./regional";
import { analyzeResidency } from "./residency";
import { calculateVisaDaysLeft } from "./visa";
import { daysBetween } from "./stay-utils";
import { FEIE_MIN_DAYS, feieProgress } from "./travel-days";
import { schengenToolResult, taxResidencyToolResult } from "./tool-calculators";
import type { Stay } from "./types";

function stay(overrides: Partial<Stay> = {}): Stay {
  return {
    id: "stay-1",
    city: "Lisbon",
    country: "Portugal",
    countryCode: "PT",
    startDate: "2026-08-01",
    endDate: "2026-08-31",
    visaType: "tourist",
    visaDaysLeft: 60,
    budgetCurrency: "EUR",
    budgetAmount: 0,
    notes: "",
    ...overrides,
  };
}

const TODAY = "2026-08-19";

describe("visa day boundaries", () => {
  it("returns the full allowance for an upcoming stay", () => {
    expect(
      calculateVisaDaysLeft(
        stay({ startDate: "2026-09-01", endDate: "2026-10-01" }),
        TODAY,
      ),
    ).toBe(90);
  });

  it("returns the allowance minus elapsed days for an active stay", () => {
    expect(calculateVisaDaysLeft(stay({}), TODAY)).toBe(90 - 18);
  });

  it("goes negative when the visitor overstays", () => {
    const overstay = stay({ startDate: "2026-01-01", endDate: "2026-12-31" });
    expect(calculateVisaDaysLeft(overstay, TODAY)).toBeLessThan(0);
  });
});

describe("tax deadline boundaries", () => {
  it("includes the deadline on its exact date", () => {
    expect(nextTaxDeadline("us", "2026-09-15")?.date).toBe("2026-09-15");
  });

  it("excludes deadlines already past", () => {
    expect(nextTaxDeadline("us", "2026-09-16")?.date).toBe("2027-01-15");
  });

  it("returns an empty list for the global region", () => {
    expect(taxDeadlines("global", 2026)).toEqual([]);
  });

  it("spans the year boundary for Q4 and the annual filing", () => {
    const dates = taxDeadlines("us", 2026).map((d) => d.date);
    expect(dates).toContain("2027-01-15");
    expect(dates).toContain("2027-04-15");
  });
});

describe("residency window boundaries", () => {
  it("counts a stay starting exactly at the 365-day window edge", () => {
    const analysis = analyzeResidency(
      [stay({ startDate: "2025-08-20", endDate: "2025-08-20" })],
      TODAY,
    );
    expect(analysis.totalDays).toBe(1);
  });

  it("drops stays just outside the window", () => {
    const analysis = analyzeResidency(
      [stay({ startDate: "2025-08-19", endDate: "2025-08-19" })],
      TODAY,
    );
    expect(analysis.totalDays).toBe(0);
  });

  it("reports no risk for a country under the watch ratio", () => {
    const analysis = analyzeResidency(
      [stay({ startDate: "2026-08-01", endDate: "2026-08-19" })],
      TODAY,
    );
    expect(analysis.risk).toBe("clear");
  });
});

describe("FEIE threshold boundary", () => {
  it("does not qualify at 329 days", () => {
    const progress = feieProgress(
      [
        stay({
          countryCode: "FR",
          startDate: "2025-01-01",
          endDate: "2025-11-25",
        }),
      ],
      "2026-08-19",
    );
    expect(FEIE_MIN_DAYS).toBe(330);
    expect(progress.bestDays).toBe(329);
  });

  it("qualifies with a contiguous 330-day block", () => {
    const progress = feieProgress(
      [
        stay({
          countryCode: "FR",
          startDate: "2025-01-01",
          endDate: "2025-11-27",
        }),
      ],
      "2026-08-19",
    );
    expect(progress.bestDays).toBeGreaterThanOrEqual(330);
  });
});

describe("Schengen 90/180 boundary", () => {
  it("allows exactly 90 days without flagging", () => {
    const result = schengenToolResult(
      [{ id: "s", startDate: "2026-05-01", endDate: "2026-07-29" }],
      TODAY,
    );
    expect(result.usedDays).toBe(90);
    expect(result.exceeds).toBe(false);
  });

  it("caps and flags 91 days", () => {
    const result = schengenToolResult(
      [{ id: "s", startDate: "2026-05-01", endDate: "2026-07-30" }],
      TODAY,
    );
    expect(result.usedDays).toBe(90);
    expect(result.exceeds).toBe(true);
  });
});

describe("tax residency tool boundary", () => {
  it("flags risk at 90% of the threshold", () => {
    const result = taxResidencyToolResult(
      "PT",
      [{ id: "s", startDate: "2026-02-20", endDate: "2026-08-19" }],
      TODAY,
    );
    expect(result?.risk).toBe("risk");
    expect(result?.currentDays).toBe(181);
  });
});

describe("compliance calendar consistency", () => {
  it("does not duplicate the next tax deadline", () => {
    const items = buildComplianceCalendar([], "us", TODAY);
    const taxIds = items
      .filter((item) => item.kind === "tax")
      .map((item) => item.id);
    expect(new Set(taxIds).size).toBe(taxIds.length);
  });

  it("keeps events sorted by days away", () => {
    const items = buildComplianceCalendar(
      [stay({}), stay({ id: "stay-2", countryCode: "TH", startDate: "2026-09-01", endDate: "2026-09-30", visaType: "visa-free", visaDaysLeft: 90 })],
      "us",
      TODAY,
    );
    for (let index = 1; index < items.length; index += 1) {
      expect(items[index].daysAway).toBeGreaterThanOrEqual(
        items[index - 1].daysAway,
      );
    }
  });

  it("groups urgency consistently with days away", () => {
    expect(urgencyFor(14)).toBe("urgent");
    expect(urgencyFor(45)).toBe("soon");
    expect(urgencyFor(200)).toBe("later");
  });
});

describe("tax checklist correctness", () => {
  it("uses the April 15 FBAR date for the following year", () => {
    const items = buildTaxChecklist([], "us", TODAY);
    const fbar = items.find((item) => item.kind === "fbar");
    expect(fbar).toBeDefined();
    expect(fbar?.date).toBe("2027-04-15");
  });

  it("marks past quarterly payments as done", () => {
    const items = buildTaxChecklist([], "us", TODAY);
    const q2 = items.find((item) => item.id === "tax:us:us-q2-2026");
    expect(q2?.done).toBe(true);
  });

  it("sorts deadlines chronologically", () => {
    const items = buildTaxChecklist([], "us", TODAY);
    for (let index = 1; index < items.length; index += 1) {
      expect(items[index].date >= items[index - 1].date).toBe(true);
    }
  });

  it("computes daysBetween without DST drift", () => {
    expect(daysBetween("2026-03-08", "2026-03-09")).toBe(1);
    expect(daysBetween("2026-11-01", "2026-11-02")).toBe(1);
  });
});