import { describe, expect, it } from "vitest";

import {
  buildComplianceCalendar,
  urgencyFor,
} from "./compliance-calendar";
import type { Stay } from "./types";

function stay(overrides: Partial<Stay>): Stay {
  return {
    id: "stay-1",
    city: "Lisbon",
    country: "Portugal",
    countryCode: "PT",
    startDate: "2026-08-01",
    endDate: "2026-09-15",
    visaType: "tourist",
    visaDaysLeft: 30,
    budgetCurrency: "EUR",
    budgetAmount: 0,
    notes: "",
    ...overrides,
  };
}

describe("urgencyFor", () => {
  it("groups by days away", () => {
    expect(urgencyFor(0)).toBe("urgent");
    expect(urgencyFor(30)).toBe("urgent");
    expect(urgencyFor(31)).toBe("soon");
    expect(urgencyFor(90)).toBe("soon");
    expect(urgencyFor(91)).toBe("later");
    expect(urgencyFor(365)).toBe("later");
  });
});

describe("buildComplianceCalendar", () => {
  const today = "2026-08-19";

  it("returns an empty list for empty stays", () => {
    expect(buildComplianceCalendar([], "global", today)).toEqual([]);
  });

  it("includes visa expiries from stays", () => {
    const events = buildComplianceCalendar([stay({})], "global", today);
    const visa = events.find((event) => event.kind === "visa");
    expect(visa).toBeDefined();
    expect(visa?.daysAway).toBe(72);
    expect(visa?.countryCode).toBe("PT");
  });

  it("includes tax deadlines for the region", () => {
    const events = buildComplianceCalendar([], "us", today);
    const tax = events.find((event) => event.kind === "tax");
    expect(tax).toBeDefined();
    expect(tax?.countryName).toBe("United States");
  });

  it("sorts events by urgency", () => {
    const events = buildComplianceCalendar([stay({})], "us", today);
    for (let index = 1; index < events.length; index += 1) {
      expect(events[index].daysAway).toBeGreaterThanOrEqual(
        events[index - 1].daysAway,
      );
    }
  });

  it("skips expired visa stays", () => {
    const events = buildComplianceCalendar(
      [stay({ startDate: "2026-01-01", endDate: "2026-02-01" })],
      "global",
      today,
    );
    expect(events.some((event) => event.kind === "visa")).toBe(false);
  });
});