import { describe, expect, it } from "vitest";

import {
  buildAppNotifications,
  unreadNotifications,
} from "./notifications";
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

const today = "2026-08-19";

describe("buildAppNotifications", () => {
  it("returns visa events for stays", () => {
    const items = buildAppNotifications([stay({})], "global", today);
    expect(items.some((item) => item.kind === "visa")).toBe(true);
    expect(items.some((item) => item.countryName.includes("Portugal"))).toBe(
      true,
    );
  });

  it("includes tax deadlines for the region", () => {
    const items = buildAppNotifications([], "us", today);
    expect(items.some((item) => item.kind === "tax")).toBe(true);
  });

  it("sorts by days away", () => {
    const items = buildAppNotifications([stay({})], "us", today);
    for (let index = 1; index < items.length; index += 1) {
      expect(items[index].daysAway).toBeGreaterThanOrEqual(
        items[index - 1].daysAway,
      );
    }
  });
});

describe("unreadNotifications", () => {
  it("filters out seen ids", () => {
    const items = buildAppNotifications([stay({})], "us", today);
    const first = items[0];
    const unread = unreadNotifications(items, new Set([first.id]));
    expect(unread.some((item) => item.id === first.id)).toBe(false);
    expect(unread.length).toBe(items.length - 1);
  });
});