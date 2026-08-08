import { describe, expect, it } from "vitest";

import {
  schengenToolResult,
  taxResidencyToolResult,
  type ToolStayInput,
} from "./tool-calculators";

const today = "2026-08-08";

function stay(id: string, startDate: string, endDate: string): ToolStayInput {
  return { id, startDate, endDate };
}

describe("tax residency tool", () => {
  it("counts inclusive nights inside the last 365 days", () => {
    const result = taxResidencyToolResult(
      "TH",
      [stay("s1", "2026-01-01", "2026-02-01")],
      today,
    );
    expect(result?.currentDays).toBe(32);
    expect(result?.thresholdDays).toBe(180);
    expect(result?.remainingDays).toBe(148);
  });

  it("clips stays older than the window", () => {
    const result = taxResidencyToolResult(
      "PT",
      [stay("s1", "2025-07-01", "2025-07-20")],
      today,
    );
    expect(result?.currentDays).toBe(0);
  });

  it("escalates risk near the threshold", () => {
    const result = taxResidencyToolResult(
      "TH",
      [stay("s1", "2026-01-01", "2026-07-01")],
      today,
    );
    expect(result?.currentDays).toBe(182);
    expect(result?.risk).toBe("risk");
  });
});

describe("schengen tool", () => {
  it("counts stays inside the rolling 180-day window", () => {
    const result = schengenToolResult(
      [stay("s1", "2026-06-01", "2026-06-30")],
      today,
    );
    expect(result.usedDays).toBe(30);
    expect(result.remainingDays).toBe(60);
  });

  it("clips stays outside the window", () => {
    const result = schengenToolResult(
      [stay("s1", "2025-10-01", "2025-10-10")],
      today,
    );
    expect(result.usedDays).toBe(0);
  });

  it("caps days at 90 and flags the limit", () => {
    const result = schengenToolResult(
      [stay("s1", "2026-01-01", "2026-05-31")],
      today,
    );
    expect(result.usedDays).toBe(90);
    expect(result.remainingDays).toBe(0);
    expect(result.exceeds).toBe(true);
  });
});
