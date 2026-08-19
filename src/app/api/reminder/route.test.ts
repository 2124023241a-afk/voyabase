import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/http-security", () => ({
  clientIp: vi.fn(() => "127.0.0.1"),
  rateLimit: vi.fn(() => true),
  readJson: vi.fn(),
}));

vi.mock("@/lib/reminders", () => ({
  isValidReminderEmail: vi.fn(),
  normalizeTargetDate: vi.fn(),
  normalizeLeadDays: vi.fn(),
  registerReminder: vi.fn(),
}));

import { clientIp, rateLimit, readJson } from "@/lib/http-security";
import {
  isValidReminderEmail,
  normalizeLeadDays,
  normalizeTargetDate,
  registerReminder,
} from "@/lib/reminders";
import { POST } from "./route";

const mockedClientIp = vi.mocked(clientIp);
const mockedRateLimit = vi.mocked(rateLimit);
const mockedReadJson = vi.mocked(readJson);
const mockedIsValidReminderEmail = vi.mocked(isValidReminderEmail);
const mockedNormalizeTargetDate = vi.mocked(normalizeTargetDate);
const mockedNormalizeLeadDays = vi.mocked(normalizeLeadDays);
const mockedRegisterReminder = vi.mocked(registerReminder);

function post(body: unknown) {
  return POST(
    new Request("http://localhost/api/reminder", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  );
}

describe("POST /api/reminder", () => {
  beforeEach(() => {
    mockedClientIp.mockReturnValue("127.0.0.1");
    mockedRateLimit.mockReturnValue(true);
    mockedReadJson.mockResolvedValue({});
    mockedIsValidReminderEmail.mockReturnValue(true);
    mockedNormalizeTargetDate.mockReturnValue(null);
    mockedNormalizeLeadDays.mockReturnValue(null);
    mockedRegisterReminder.mockResolvedValue({ ok: true });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("rejects an invalid email", async () => {
    mockedIsValidReminderEmail.mockReturnValue(false);
    mockedReadJson.mockResolvedValue({ email: "bad", countryCode: "PT" });

    const response = await post({ email: "bad", countryCode: "PT" });
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      ok: false,
      code: "INVALID_EMAIL",
    });
  });

  it("rejects an unknown country", async () => {
    mockedReadJson.mockResolvedValue({
      email: "nomad@example.com",
      countryCode: "XX",
    });

    const response = await post({
      email: "nomad@example.com",
      countryCode: "XX",
    });
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      ok: false,
      code: "INVALID_COUNTRY",
    });
  });

  it("rejects a malformed target date", async () => {
    mockedReadJson.mockResolvedValue({
      email: "nomad@example.com",
      countryCode: "PT",
      targetDate: "not-a-date",
    });
    mockedNormalizeTargetDate.mockReturnValue(null);

    const response = await post({
      email: "nomad@example.com",
      countryCode: "PT",
      targetDate: "not-a-date",
    });
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      ok: false,
      code: "INVALID_TARGET_DATE",
    });
  });

  it("registers a normalized reminder", async () => {
    mockedReadJson.mockResolvedValue({
      email: "Nomad@Example.com",
      countryCode: "pt",
      targetDate: "2026-12-01",
      leadDays: 30,
    });
    mockedNormalizeTargetDate.mockReturnValue("2026-12-01");
    mockedNormalizeLeadDays.mockReturnValue(30);

    const response = await post({
      email: "Nomad@Example.com",
      countryCode: "pt",
      targetDate: "2026-12-01",
      leadDays: 30,
    });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    expect(mockedRegisterReminder).toHaveBeenCalledWith({
      email: "nomad@example.com",
      countryCode: "PT",
      targetDate: "2026-12-01",
      leadDays: 30,
      source: "tax-residency",
    });
  });

  it("returns 501 when reminders are not configured", async () => {
    mockedReadJson.mockResolvedValue({
      email: "nomad@example.com",
      countryCode: "PT",
    });
    mockedRegisterReminder.mockResolvedValue({
      ok: false,
      code: "REMINDER_NOT_CONFIGURED",
    });

    const response = await post({
      email: "nomad@example.com",
      countryCode: "PT",
    });
    expect(response.status).toBe(501);
  });

  it("rate limits per IP", async () => {
    mockedRateLimit.mockReturnValue(false);

    const response = await post({ email: "nomad@example.com" });
    expect(response.status).toBe(429);
    expect(await response.json()).toEqual({
      ok: false,
      code: "RATE_LIMITED",
    });
  });
});