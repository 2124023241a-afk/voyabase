import { describe, expect, it } from "vitest";

import {
  buildTaxChecklist,
  checklistProgress,
} from "./tax-checklist";

const today = "2026-08-20";

describe("buildTaxChecklist", () => {
  it("builds the full US tax-year checklist", () => {
    const items = buildTaxChecklist([], "us", today);
    const kinds = items.map((item) => item.kind);
    expect(kinds).toContain("quarterly");
    expect(kinds).toContain("filing");
    expect(kinds).toContain("feie");
    expect(items.length).toBeGreaterThanOrEqual(5);
  });

  it("marks past deadlines as done", () => {
    const items = buildTaxChecklist([], "us", today);
    const q1 = items.find((item) => item.id === "tax:us:us-q1-2026");
    expect(q1).toBeDefined();
    expect(q1?.done).toBe(true);
    const q3 = items.find((item) => item.id === "tax:us:us-q3-2026");
    expect(q3?.done).toBe(false);
  });

  it("counts progress", () => {
    const items = buildTaxChecklist([], "us", today);
    const progress = checklistProgress(items);
    expect(progress.total).toBe(items.length);
    expect(progress.done).toBeGreaterThan(0);
  });

  it("includes the JP filing window", () => {
    const items = buildTaxChecklist([], "jp", today);
    const filing = items.find((item) => item.id.includes("jp-filing"));
    expect(filing).toBeDefined();
    expect(filing?.kind).toBe("filing");
  });
});