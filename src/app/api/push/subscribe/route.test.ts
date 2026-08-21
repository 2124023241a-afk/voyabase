import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/http-security", () => ({
  clientIp: vi.fn(() => "127.0.0.1"),
  rateLimit: vi.fn(() => true),
  readJson: vi.fn(),
}));

vi.mock("@/lib/server-auth", () => ({
  getAuthedUser: vi.fn(),
}));

vi.mock("@/lib/web-push", () => ({
  isValidPushSubscription: vi.fn(),
}));

vi.mock("@supabase/supabase-js", () => ({
  createClient: vi.fn(() => ({
    from: () => ({
      upsert: vi.fn().mockResolvedValue({ error: null }),
    }),
  })),
}));

import { clientIp, rateLimit, readJson } from "@/lib/http-security";
import { getAuthedUser } from "@/lib/server-auth";
import { isValidPushSubscription } from "@/lib/web-push";
import { POST } from "./route";

const mockedClientIp = vi.mocked(clientIp);
const mockedRateLimit = vi.mocked(rateLimit);
const mockedReadJson = vi.mocked(readJson);
const mockedGetAuthedUser = vi.mocked(getAuthedUser);
const mockedIsValidPushSubscription = vi.mocked(isValidPushSubscription);

function post(body: unknown) {
  return POST(
    new Request("http://localhost/api/push/subscribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  );
}

const SUBSCRIPTION = {
  endpoint: "https://fcm.googleapis.com/fcm/send/abc",
  keys: { p256dh: "p256", auth: "auth" },
};

describe("POST /api/push/subscribe", () => {
  beforeEach(() => {
    mockedClientIp.mockReturnValue("127.0.0.1");
    mockedRateLimit.mockReturnValue(true);
    mockedReadJson.mockResolvedValue({ subscription: SUBSCRIPTION });
    mockedIsValidPushSubscription.mockReturnValue(true);
    mockedGetAuthedUser.mockResolvedValue(null);
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "service-key";
  });

  afterEach(() => {
    vi.clearAllMocks();
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  });

  it("stores a valid subscription", async () => {
    const response = await post({ subscription: SUBSCRIPTION });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
  });

  it("rejects an invalid subscription", async () => {
    mockedIsValidPushSubscription.mockReturnValue(false);
    const response = await post({ subscription: {} });
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      ok: false,
      code: "INVALID_SUBSCRIPTION",
    });
  });

  it("rate limits per IP", async () => {
    mockedRateLimit.mockReturnValue(false);
    const response = await post({ subscription: SUBSCRIPTION });
    expect(response.status).toBe(429);
  });

  it("returns 501 when Supabase is not configured", async () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    const response = await post({ subscription: SUBSCRIPTION });
    expect(response.status).toBe(501);
  });
});