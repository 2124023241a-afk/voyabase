import { describe, expect, it } from "vitest";

import { getLocationGuide } from "./location-guides";

describe("location guides", () => {
  it("returns a city-specific guide for a known city", () => {
    const guide = getLocationGuide(
      { city: "Chiang Mai", countryCode: "TH" },
      "en",
    );
    expect(guide.city).toBe("Chiang Mai");
    expect(guide.summary).toContain("digital nomad");
    expect(guide.topics.some((topic) => topic.id === "coworking")).toBe(true);
  });

  it("falls back to the global guide for unknown cities", () => {
    const guide = getLocationGuide(
      { city: "Somewhere", countryCode: "XX" },
      "zh",
    );
    expect(guide.countryCode).toBe("GLOBAL");
    expect(guide.topics.every((topic) => topic.items.length > 0)).toBe(true);
  });

  it("localizes guide content", () => {
    const en = getLocationGuide({ city: "Lisbon", countryCode: "PT" }, "en");
    const ja = getLocationGuide({ city: "Lisbon", countryCode: "PT" }, "ja");
    expect(en.summary).toContain("Lisbon");
    expect(ja.summary).toContain("リスボン");
  });
});
