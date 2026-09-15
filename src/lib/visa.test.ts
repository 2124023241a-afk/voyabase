import { describe, expect, it } from "vitest";

import { calculateVisaDaysLeft, maxStayDays } from "./visa";
import type { Stay } from "./types";

const stay: Stay = {
  id: "stay-1",
  city: "Chiang Mai",
  country: "Thailand",
  countryCode: "TH",
  startDate: "2026-07-20",
  endDate: "2026-08-20",
  visaType: "visa-free",
  visaDaysLeft: 7,
  budgetCurrency: "THB",
  budgetAmount: 40_000,
  notes: "",
};

describe("visa rules engine", () => {
  it("returns max stay days for known country and visa type", () => {
    expect(maxStayDays("TH", "visa-free")).toBe(30);
    expect(maxStayDays("TH", "digital-nomad")).toBe(180);
    expect(maxStayDays("PT", "digital-nomad")).toBe(365);
    expect(maxStayDays("XX", "tourist")).toBeNull();
  });

  it("calculates remaining visa days from the stay start date", () => {
    expect(calculateVisaDaysLeft(stay, "2026-08-02")).toBe(17);
    expect(calculateVisaDaysLeft(stay, "2026-07-20")).toBe(30);
  });

  it("keeps the manual value when no rule exists", () => {
    expect(
      calculateVisaDaysLeft({ ...stay, countryCode: "XX" }, "2026-08-02"),
    ).toBeNull();
  });

  it("reports negative days when the stay already exceeds the limit", () => {
    expect(
      calculateVisaDaysLeft({ ...stay, startDate: "2026-05-01" }, "2026-08-02"),
    ).toBeLessThan(0);
  });
});
