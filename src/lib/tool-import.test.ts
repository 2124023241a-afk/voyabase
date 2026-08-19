import { afterEach, describe, expect, it, vi } from "vitest";

import {
  defaultPlanDates,
  savePendingStay,
  savePendingStays,
  takePendingStay,
} from "./tool-import";

function storageMock() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
    removeItem: (key: string) => values.delete(key),
  };
}

describe("tool import", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("stores and consumes one pending stay", () => {
    vi.stubGlobal("window", { localStorage: storageMock() });
    savePendingStay({
      city: "Chiang Mai",
      country: "Thailand",
      countryCode: "TH",
    });

    expect(takePendingStay()).toEqual({
      city: "Chiang Mai",
      country: "Thailand",
      countryCode: "TH",
    });
    expect(takePendingStay()).toBeNull();
  });

  it("returns null for an invalid pending payload", () => {
    const storage = storageMock();
    storage.setItem(
      "voyabase:pending-stay-import:v1",
      "not-json",
    );
    vi.stubGlobal("window", { localStorage: storage });

    expect(takePendingStay()).toBeNull();
  });

  it("consumes a queued multi-city plan one stay at a time", () => {
    vi.stubGlobal("window", { localStorage: storageMock() });
    savePendingStays([
      { city: "Chiang Mai", countryCode: "TH" },
      { city: "Lisbon", countryCode: "PT" },
    ]);

    expect(takePendingStay()).toMatchObject({ city: "Chiang Mai" });
    expect(takePendingStay()).toMatchObject({ city: "Lisbon" });
    expect(takePendingStay()).toBeNull();
  });

  it("builds a default 30 day planning window", () => {
    const dates = defaultPlanDates(30);
    expect(dates.startDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(dates.endDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(dates.endDate >= dates.startDate).toBe(true);
  });
});
