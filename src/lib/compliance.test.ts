import { describe, expect, it } from "vitest";

import { complianceScore } from "./compliance";
import type { DerivedAlert } from "./types";

const alert = (
  kind: DerivedAlert["kind"],
  severity: DerivedAlert["severity"],
): DerivedAlert => ({
  id: `${kind}-${severity}`,
  stayId: "stay-1",
  kind,
  severity,
  days: 3,
});

describe("compliance score", () => {
  it("starts at 100 when nothing is at risk", () => {
    const result = complianceScore([], null, "2026-08-04");
    expect(result.score).toBe(100);
    expect(result.level).toBe("good");
    expect(result.reasons).toEqual([]);
  });

  it("deducts more for critical alerts", () => {
    const result = complianceScore(
      [alert("visa-expiring", "critical"), alert("budget-over", "warning")],
      null,
      "2026-08-04",
    );
    expect(result.score).toBe(65);
    expect(result.level).toBe("watch");
    expect(result.reasons).toContain("visa-expiring");
    expect(result.reasons).toContain("budget-over");
  });

  it("deducts for tax deadlines inside 30 and 7 days", () => {
    const far = complianceScore(
      [],
      { id: "us-q3-2026", date: "2026-08-20", kind: "quarterly-payment" },
      "2026-08-04",
    );
    const near = complianceScore(
      [],
      { id: "us-q3-2026", date: "2026-08-08", kind: "quarterly-payment" },
      "2026-08-04",
    );
    expect(far.score).toBe(90);
    expect(far.reasons).toContain("tax-deadline");
    expect(near.score).toBe(80);
  });

  it("clamps at zero and marks high risk", () => {
    const result = complianceScore(
      [
        alert("visa-expiring", "critical"),
        alert("stay-ending", "critical"),
        alert("budget-over", "critical"),
        alert("visa-expiring", "critical"),
      ],
      { id: "us-q3-2026", date: "2026-08-08", kind: "quarterly-payment" },
      "2026-08-04",
    );
    expect(result.score).toBe(0);
    expect(result.level).toBe("risk");
  });
});
