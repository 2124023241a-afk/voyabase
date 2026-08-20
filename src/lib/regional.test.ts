import { describe, expect, it } from "vitest";

import {
  REGION_PRESETS,
  nextTaxDeadline,
  taxDeadlines,
} from "./regional";

describe("regional templates", () => {
  it("maps each region to currency, timezone and language defaults", () => {
    expect(REGION_PRESETS.us).toEqual({
      defaultCurrency: "USD",
      displayTimezone: "America/New_York",
      defaultLanguage: "en",
    });
    expect(REGION_PRESETS.eu.defaultCurrency).toBe("EUR");
    expect(REGION_PRESETS.jp.defaultCurrency).toBe("JPY");
    expect(REGION_PRESETS.jp.defaultLanguage).toBe("ja");
    expect(REGION_PRESETS.global.displayTimezone).toBe("UTC");
  });
});

describe("tax deadlines", () => {
  it("returns US quarterly estimated tax dates and annual filing", () => {
    const deadlines = taxDeadlines("us", 2026);
    expect(deadlines.map((deadline) => deadline.date)).toEqual([
      "2026-04-15",
      "2026-06-15",
      "2026-09-15",
      "2027-01-15",
      "2027-04-15",
    ]);
  });

  it("returns the next upcoming deadline", () => {
    expect(nextTaxDeadline("us", "2026-08-03")?.date).toBe("2026-09-15");
    expect(nextTaxDeadline("jp", "2026-08-03")?.date).toBe("2027-03-15");
    expect(nextTaxDeadline("jp", "2026-08-03")?.windowStart).toBe(
      "2027-02-16",
    );
    expect(nextTaxDeadline("eu", "2026-08-03")?.date).toBe("2027-05-31");
    expect(nextTaxDeadline("global", "2026-08-03")).toBeNull();
  });
});
