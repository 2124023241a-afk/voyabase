import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/http-security", () => ({
  clientIp: vi.fn(() => "203.0.113.9"),
  rateLimit: vi.fn(() => true),
  readJson: vi.fn(),
}));

vi.mock("@supabase/supabase-js", () => ({
  createClient: vi.fn(() => ({
    from: () => ({
      insert: vi.fn().mockResolvedValue({ error: null }),
    }),
  })),
}));

import { clientIp, rateLimit, readJson } from "@/lib/http-security";
import { POST } from "./route";

const mockedClientIp = vi.mocked(clientIp);
const mockedRateLimit = vi.mocked(rateLimit);
const mockedReadJson = vi.mocked(readJson);

function post(body: unknown) {
  return POST(
    new Request("http://localhost/api/telemetry/error", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  );
}

describe("POST /api/telemetry/error", () => {
  beforeEach(() => {
    mockedClientIp.mockReturnValue("203.0.113.9");
    mockedRateLimit.mockReturnValue(true);
    mockedReadJson.mockResolvedValue({
      message: "Something broke",
      stack: "at render (app.js:1)",
    });
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "service-key";
  });

  afterEach(() => {
    vi.clearAllMocks();
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  });

  it("accepts a client error report", async () => {
    const response = await post({ message: "boom" });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
  });

  it("rejects an empty message", async () => {
    mockedReadJson.mockResolvedValue({ message: "" });
    const response = await post({ message: "" });
    expect(response.status).toBe(400);
  });

  it("rate limits per IP", async () => {
    mockedRateLimit.mockReturnValue(false);
    const response = await post({ message: "boom" });
    expect(response.status).toBe(429);
  });

  it("degrades silently without Supabase", async () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    const response = await post({ message: "boom" });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
  });
});