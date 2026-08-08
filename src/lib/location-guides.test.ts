import { describe, expect, it } from "vitest";

import {
  getCitySnapshots,
  getLocationGuide,
} from "./location-guides";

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

  it("provides city snapshots for comparison", () => {
    const snapshots = getCitySnapshots();
    expect(snapshots.length).toBeGreaterThanOrEqual(8);
    const chiangMai = snapshots.find((city) => city.city === "Chiang Mai");
    expect(chiangMai?.costIndex).toBe(38);
    expect(chiangMai?.internetScore).toBe(82);
    expect(chiangMai?.monthlyBudgetUsd).toBe(1000);
    expect(chiangMai?.timezone).toBe("Asia/Bangkok");
  });

  it("includes snapshot fields in city-specific guides but not the global fallback", () => {
    const lisbon = getLocationGuide({ city: "Lisbon", countryCode: "PT" }, "en");
    expect(lisbon.snapshot?.internetScore).toBe(88);

    const fallback = getLocationGuide(
      { city: "Elsewhere", countryCode: "XX" },
      "en",
    );
    expect(fallback.snapshot).toBeUndefined();
  });

  it("keeps all localized content free of broken question-mark placeholders", () => {
    const codes: Record<string, string> = {
      "Chiang Mai": "TH",
      Lisbon: "PT",
      Tokyo: "JP",
      Bangkok: "TH",
      Canggu: "ID",
      "Mexico City": "MX",
      Bogotá: "CO",
      "George Town": "MY",
      Istanbul: "TR",
    };
    for (const language of ["en", "zh", "ja"] as const) {
      for (const [city, code] of Object.entries(codes)) {
        const guide = getLocationGuide(
          { city, countryCode: code },
          language,
        );
        expect(guide.summary).not.toContain("?");
        expect(guide.snapshot?.vibe).not.toContain("?");
        expect(guide.snapshot?.recommendedStay).not.toContain("?");
        for (const topic of guide.topics) {
          for (const item of topic.items) {
            expect(item).not.toContain("?");
          }
        }
      }
    }
  });

  it("falls back to global topics for snapshot-only cities", () => {
    const medellin = getLocationGuide(
      { city: "Medellín", countryCode: "CO" },
      "en",
    );
    expect(medellin.snapshot?.costIndex).toBe(45);
    expect(medellin.topics.every((topic) => topic.items.length > 0)).toBe(
      true,
    );
  });
});
