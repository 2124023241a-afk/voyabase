import { describe, expect, it } from "vitest";

import { formatTimeInTimezone, timezoneForStay } from "./timezone";
import type { Stay } from "./types";

const stay: Stay = {
  id: "stay-1",
  city: "Chiang Mai",
  country: "Thailand",
  countryCode: "TH",
  startDate: "2026-07-20",
  endDate: "2026-08-20",
  visaType: "visa-free",
  visaDaysLeft: 90,
  budgetCurrency: "THB",
  budgetAmount: 40_000,
  notes: "",
};

describe("timezone helpers", () => {
  it("maps known country codes to IANA timezones", () => {
    expect(timezoneForStay(stay, "Asia/Shanghai")).toBe("Asia/Bangkok");
    expect(
      timezoneForStay(
        { ...stay, countryCode: "PT" },
        "Asia/Shanghai",
      ),
    ).toBe("Europe/Lisbon");
  });

  it("falls back to the display timezone for unknown countries", () => {
    expect(
      timezoneForStay({ ...stay, countryCode: "XX" }, "Asia/Shanghai"),
    ).toBe("Asia/Shanghai");
  });

  it("formats local time with an explicit hour/minute unit", () => {
    const now = new Date("2026-08-02T12:34:00.000Z");
    expect(formatTimeInTimezone("UTC", now, "en")).toBe("12:34");
    expect(formatTimeInTimezone("Asia/Bangkok", now, "en")).toBe("19:34");
  });
});
