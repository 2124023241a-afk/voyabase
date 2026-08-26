import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/reminders", () => ({
  listDueReminders: vi.fn(),
  markReminded: vi.fn(),
  reminderToday: vi.fn(() => "2026-08-20"),
  sendReminderEmail: vi.fn(),
}));

import {
  listDueReminders,
  markReminded,
  sendReminderEmail,
} from "@/lib/reminders";
import { GET } from "./route";

const mockedListDueReminders = vi.mocked(listDueReminders);
const mockedMarkReminded = vi.mocked(markReminded);
const mockedSendReminderEmail = vi.mocked(sendReminderEmail);

function cronGet(secret: string | null) {
  const url = new URL("http://localhost/api/cron/reminders");
  if (secret) url.searchParams.set("secret", secret);
  return GET(new Request(url.toString(), { method: "GET" }));
}

const ROW = {
  id: "lead-1",
  email: "nomad@example.com",
  country_code: "PT",
  target_date: "2026-08-25",
  lead_days: 30,
  source: "tax-residency",
  unsub_token: "token-1",
  last_reminded_at: null,
  created_at: "2026-08-10T00:00:00.000Z",
};

describe("GET /api/cron/reminders", () => {
  beforeEach(() => {
    process.env.CRON_SECRET = "test-secret";
    mockedListDueReminders.mockResolvedValue([ROW]);
    mockedSendReminderEmail.mockResolvedValue({ ok: true });
    mockedMarkReminded.mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.clearAllMocks();
    delete process.env.CRON_SECRET;
  });

  it("returns 501 without a configured cron secret", async () => {
    delete process.env.CRON_SECRET;
    const response = await cronGet(null);
    expect(response.status).toBe(501);
  });

  it("rejects a wrong secret", async () => {
    const response = await cronGet("wrong");
    expect(response.status).toBe(401);
  });

  it("sends reminders for due leads and marks them reminded", async () => {
    const response = await cronGet("test-secret");
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true, sent: 1, failed: 0, pending: 1 });
    expect(mockedSendReminderEmail).toHaveBeenCalled();
    expect(mockedMarkReminded).toHaveBeenCalledWith(ROW.id);
  });

  it("counts failed sends without marking reminded", async () => {
    mockedSendReminderEmail.mockResolvedValue({
      ok: false,
      code: "EMAIL_SEND_FAILED",
    });
    const response = await cronGet("test-secret");
    expect(await response.json()).toEqual({ ok: true, sent: 0, failed: 1, pending: 1 });
    expect(mockedMarkReminded).not.toHaveBeenCalled();
  });
});