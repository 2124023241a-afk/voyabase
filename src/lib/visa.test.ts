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

describe("passport-aware rules", () => {
  it("uses the default rules when no nationality is set", () => {
    expect(maxStayDays("AL", "visa-free")).toBe(90);
    expect(maxStayDays("VN", "visa-free")).toBe(45);
    expect(maxStayDays("BR", "visa-free")).toBe(90);
  });

  it("applies US overrides where rules differ", () => {
    expect(maxStayDays("AL", "visa-free", "US")).toBe(365);
    expect(maxStayDays("VN", "visa-free", "US")).toBeNull();
    expect(maxStayDays("VN", "e-visa", "US")).toBe(90);
    expect(maxStayDays("BR", "visa-free", "US")).toBeNull();
    expect(maxStayDays("BR", "e-visa", "US")).toBe(90);
  });

  it("keeps default rules for EU and UK passports", () => {
    expect(maxStayDays("AL", "visa-free", "EU")).toBe(90);
    expect(maxStayDays("VN", "visa-free", "GB")).toBe(45);
    expect(maxStayDays("BR", "visa-free", "EU")).toBe(90);
  });

  it("computes remaining days with the passport-specific limit", () => {
    const albaniaStay: Stay = {
      ...stay,
      countryCode: "AL",
      visaType: "visa-free",
    };
    expect(calculateVisaDaysLeft(albaniaStay, "2026-08-02")).toBe(90 - 13);
    expect(
      calculateVisaDaysLeft(albaniaStay, "2026-08-02", "US"),
    ).toBe(365 - 13);
  });
});
