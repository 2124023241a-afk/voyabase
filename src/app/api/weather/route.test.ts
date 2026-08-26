import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/http-security", () => ({
  clientIp: vi.fn(() => "203.0.113.7"),
  rateLimit: vi.fn(() => true),
}));

import { clientIp, rateLimit } from "@/lib/http-security";
import { GET } from "./route";

const mockedClientIp = vi.mocked(clientIp);
const mockedRateLimit = vi.mocked(rateLimit);

function jsonResponse(payload: unknown): Response {
  return new Response(JSON.stringify(payload), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}

function weatherGet(coords: string) {
  return GET(
    new Request(`http://localhost/api/weather?${coords}`, {
      method: "GET",
    }),
  );
}

describe("GET /api/weather", () => {
  beforeEach(() => {
    mockedClientIp.mockReturnValue("203.0.113.7");
    mockedRateLimit.mockReturnValue(true);
    vi.stubGlobal(
      "fetch",
      vi.fn((url: string) => {
        if (String(url).includes("air-quality")) {
          return Promise.resolve(jsonResponse({ current: { us_aqi: 42 } }));
        }
        if (String(url).includes("daily=")) {
          return Promise.resolve(
            jsonResponse({
              daily: {
                time: ["2026-08-20"],
                temperature_2m_max: [30],
                temperature_2m_min: [20],
                weather_code: [1],
              },
            }),
          );
        }
        return Promise.resolve(
          jsonResponse({ current: { temperature_2m: 26.5, weather_code: 2 } }),
        );
      }),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it("requires explicit lat and lon", async () => {
    const response = await weatherGet("");
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      ok: false,
      code: "INVALID_COORDINATES",
    });
  });

  it("rejects coordinates out of range", async () => {
    const response = await weatherGet("lat=99&lon=10");
    expect(response.status).toBe(400);
  });

  it("returns live weather for valid coordinates", async () => {
    const response = await weatherGet("lat=35.68&lon=139.69");
    expect(response.status).toBe(200);
    const body = (await response.json()) as {
      ok: boolean;
      weather: { temperatureC: number; usAqi: number };
    };
    expect(body.ok).toBe(true);
    expect(body.weather.temperatureC).toBe(26.5);
    expect(body.weather.usAqi).toBe(42);
  });

  it("rate limits per IP", async () => {
    mockedRateLimit.mockReturnValue(false);
    const response = await weatherGet("lat=35.68&lon=139.69");
    expect(response.status).toBe(429);
  });
});