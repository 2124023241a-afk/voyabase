import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@supabase/supabase-js", () => ({
  createClient: vi.fn(() => ({
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: vi.fn().mockResolvedValue({
            data: {
              state: {
                stays: [
                  {
                    id: "stay-1",
                    city: "Lisbon",
                    country: "Portugal",
                    countryCode: "PT",
                    startDate: "2026-08-01",
                    endDate: "2026-09-15",
                    visaType: "tourist",
                    visaDaysLeft: 60,
                    budgetCurrency: "EUR",
                    budgetAmount: 0,
                    notes: "",
                  },
                ],
                settings: {
                  region: "eu",
                  language: "en",
                  displayTimezone: "Europe/Lisbon",
                  nationality: "EU",
                },
              },
            },
            error: null,
          }),
        }),
      }),
    }),
  })),
}));

import { signCalendarToken } from "@/lib/calendar-feed";
import { GET } from "./route";

const SECRET = "feed-secret";

function feed(token: string) {
  return GET(
    new Request(
      `http://localhost/api/calendar/feed?token=${encodeURIComponent(token)}`,
      { method: "GET" },
    ),
  );
}

describe("GET /api/calendar/feed", () => {
  beforeEach(() => {
    process.env.CALENDAR_FEED_SECRET = SECRET;
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "service-key";
  });

  afterEach(() => {
    vi.clearAllMocks();
    delete process.env.CALENDAR_FEED_SECRET;
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  });

  it("returns 501 without a configured secret", async () => {
    delete process.env.CALENDAR_FEED_SECRET;
    const response = await feed("whatever");
    expect(response.status).toBe(501);
  });

  it("rejects an invalid token", async () => {
    const response = await feed("forged.token");
    expect(response.status).toBe(401);
  });

  it("returns a calendar feed for a signed token", async () => {
    const token = signCalendarToken("user-1", SECRET);
    const response = await feed(token);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("text/calendar");
    const body = await response.text();
    expect(body).toContain("BEGIN:VCALENDAR");
    expect(body).toContain("BEGIN:VEVENT");
    expect(body).toContain("END:VCALENDAR");
  });
});