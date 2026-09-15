import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/server-auth", () => ({
  getAuthedUser: vi.fn(),
}));

import { getAuthedUser } from "@/lib/server-auth";
import { GET } from "./route";

const mockedGetAuthedUser = vi.mocked(getAuthedUser);

function request() {
  return GET(
    new Request("http://localhost/api/calendar/feed-url", {
      method: "GET",
    }),
  );
}

describe("GET /api/calendar/feed-url", () => {
  beforeEach(() => {
    process.env.CALENDAR_FEED_SECRET = "feed-secret";
    process.env.NEXT_PUBLIC_APP_URL = "https://app.example.com";
    mockedGetAuthedUser.mockResolvedValue(null);
  });

  afterEach(() => {
    vi.clearAllMocks();
    delete process.env.CALENDAR_FEED_SECRET;
    delete process.env.NEXT_PUBLIC_APP_URL;
  });

  it("returns 501 without a configured secret", async () => {
    delete process.env.CALENDAR_FEED_SECRET;
    const response = await request();
    expect(response.status).toBe(501);
  });

  it("requires an authenticated user", async () => {
    const response = await request();
    expect(response.status).toBe(401);
  });

  it("returns a signed feed url for the user", async () => {
    mockedGetAuthedUser.mockResolvedValue({
      id: "user-1",
      email: "nomad@example.com",
    });
    const response = await request();
    expect(response.status).toBe(200);
    const body = (await response.json()) as {
      ok: boolean;
      url: string;
      webcalUrl: string;
    };
    expect(body.ok).toBe(true);
    expect(body.url).toContain(
      "https://app.example.com/api/calendar/feed?token=",
    );
    expect(body.webcalUrl.startsWith("webcal://app.example.com/")).toBe(true);
  });
});