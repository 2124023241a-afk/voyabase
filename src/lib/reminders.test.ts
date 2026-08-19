import { describe, expect, it } from "vitest";

import {
  isDueReminder,
  isValidReminderEmail,
  normalizeLeadDays,
  normalizeTargetDate,
  REMIND_COOLDOWN_MS,
} from "./reminders";

describe("isValidReminderEmail", () => {
  it("accepts normal addresses", () => {
    expect(isValidReminderEmail("nomad@example.com")).toBe(true);
    expect(isValidReminderEmail("  a@b.co  ")).toBe(true);
  });

  it("rejects malformed addresses", () => {
    expect(isValidReminderEmail("")).toBe(false);
    expect(isValidReminderEmail("not-an-email")).toBe(false);
    expect(isValidReminderEmail("a@")).toBe(false);
    expect(isValidReminderEmail("@b.co")).toBe(false);
  });
});

describe("normalizeTargetDate", () => {
  it("accepts a YYYY-MM-DD date", () => {
    expect(normalizeTargetDate("2026-12-01")).toBe("2026-12-01");
  });

  it("rejects malformed values", () => {
    expect(normalizeTargetDate("2026/12/01")).toBeNull();
    expect(normalizeTargetDate("2026-13-01")).toBeNull();
    expect(normalizeTargetDate(123)).toBeNull();
    expect(normalizeTargetDate(null)).toBeNull();
  });
});

describe("normalizeLeadDays", () => {
  it("accepts numbers inside the allowed range", () => {
    expect(normalizeLeadDays(30)).toBe(30);
    expect(normalizeLeadDays(7)).toBe(7);
    expect(normalizeLeadDays(60)).toBe(60);
    expect(normalizeLeadDays("14")).toBe(14);
  });

  it("rejects out-of-range or invalid values", () => {
    expect(normalizeLeadDays(6)).toBeNull();
    expect(normalizeLeadDays(61)).toBeNull();
    expect(normalizeLeadDays("abc")).toBeNull();
    expect(normalizeLeadDays(undefined)).toBeNull();
  });
});

describe("isDueReminder", () => {
  const today = "2026-08-19";

  it("skips leads without a target date", () => {
    expect(
      isDueReminder(
        { target_date: null, lead_days: 30, last_reminded_at: null },
        today,
      ),
    ).toBe(false);
  });

  it("is not due before the lead window opens", () => {
    expect(
      isDueReminder(
        { target_date: "2026-12-01", lead_days: 30, last_reminded_at: null },
        today,
      ),
    ).toBe(false);
  });

  it("is not due after the target date has passed", () => {
    expect(
      isDueReminder(
        { target_date: "2026-08-01", lead_days: 30, last_reminded_at: null },
        today,
      ),
    ).toBe(false);
  });

  it("is due inside the lead window when never reminded", () => {
    expect(
      isDueReminder(
        { target_date: "2026-09-01", lead_days: 30, last_reminded_at: null },
        today,
      ),
    ).toBe(true);
  });

  it("is not due again within the cooldown window", () => {
    expect(
      isDueReminder(
        {
          target_date: "2026-09-01",
          lead_days: 30,
          last_reminded_at: new Date(Date.now() - 1000).toISOString(),
        },
        today,
      ),
    ).toBe(false);
  });

  it("is due again after the cooldown has passed", () => {
    expect(
      isDueReminder(
        {
          target_date: "2026-09-01",
          lead_days: 30,
          last_reminded_at: new Date(
            Date.now() - REMIND_COOLDOWN_MS - 1000,
          ).toISOString(),
        },
        today,
      ),
    ).toBe(true);
  });
});