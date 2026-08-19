import { NextResponse } from "next/server";

import { clientIp, rateLimit } from "@/lib/http-security";
import type { ForecastDay, CityWeather } from "@/lib/weather";

interface CacheEntry {
  weather: CityWeather;
  forecast: ForecastDay[];
  expiresAt: number;
}

const cache = new Map<string, CacheEntry>();
const TTL_MS = 5 * 60 * 1000;
const CACHE_MAX = 200;

function setCached(key: string, entry: CacheEntry): void {
  if (cache.size >= CACHE_MAX) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey) cache.delete(oldestKey);
  }
  cache.set(key, entry);
}

async function fetchJson(url: string): Promise<unknown> {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(8_000),
  });
  if (!response.ok) throw new Error(`weather upstream ${response.status}`);
  return response.json() as Promise<unknown>;
}

function parseForecast(payload: unknown): ForecastDay[] {
  const daily = (payload as {
    daily?: {
      time?: string[];
      temperature_2m_max?: number[];
      temperature_2m_min?: number[];
      weather_code?: number[];
    };
  })?.daily;
  if (
    !daily?.time ||
    !daily.temperature_2m_max ||
    !daily.temperature_2m_min ||
    !daily.weather_code
  ) {
    return [];
  }
  return daily.time.map((date, index) => ({
    date,
    temperatureMaxC: daily.temperature_2m_max?.[index] ?? 0,
    temperatureMinC: daily.temperature_2m_min?.[index] ?? 0,
    weatherCode: daily.weather_code?.[index] ?? 0,
  }));
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const ip = clientIp(request);
  if (!rateLimit(`weather:${ip || "unknown"}`, 120, 60_000)) {
    return NextResponse.json(
      { ok: false, code: "RATE_LIMITED" },
      { status: 429 },
    );
  }
  const hasLat = url.searchParams.has("lat");
  const hasLon = url.searchParams.has("lon");
  const latitude = Number(url.searchParams.get("lat"));
  const longitude = Number(url.searchParams.get("lon"));
  if (
    !hasLat ||
    !hasLon ||
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude)
  ) {
    return NextResponse.json(
      { ok: false, code: "INVALID_COORDINATES" },
      { status: 400 },
    );
  }
  if (
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    return NextResponse.json(
      { ok: false, code: "INVALID_COORDINATES" },
      { status: 400 },
    );
  }

  const cacheKey = `${latitude.toFixed(4)},${longitude.toFixed(4)}`;
  const cached = cache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return NextResponse.json({
      ok: true,
      source: "cache",
      weather: cached.weather,
      forecast: cached.forecast,
    });
  }

  const [weatherResult, airResult, forecastResult] = await Promise.allSettled([
    fetchJson(
      `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,weather_code&timezone=auto`,
    ),
    fetchJson(
      `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${latitude}&longitude=${longitude}&current=us_aqi`,
    ),
    fetchJson(
      `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&daily=temperature_2m_max,temperature_2m_min,weather_code&timezone=auto&forecast_days=7`,
    ),
  ]);

  let temperatureC: number | null = null;
  let weatherCode: number | null = null;
  let usAqi: number | null = null;
  let forecast: ForecastDay[] = [];

  if (weatherResult.status === "fulfilled") {
    const payload = weatherResult.value as {
      current?: { temperature_2m?: number; weather_code?: number };
    };
    temperatureC = payload.current?.temperature_2m ?? null;
    weatherCode = payload.current?.weather_code ?? null;
  }
  if (airResult.status === "fulfilled") {
    const payload = airResult.value as { current?: { us_aqi?: number } };
    usAqi = payload.current?.us_aqi ?? null;
  }
  if (forecastResult.status === "fulfilled") {
    forecast = parseForecast(forecastResult.value);
  }

  const weather: CityWeather = {
    temperatureC,
    weatherCode,
    usAqi,
    fetchedAt: new Date().toISOString(),
  };

  setCached(cacheKey, {
    weather,
    forecast,
    expiresAt: Date.now() + TTL_MS,
  });

  return NextResponse.json({
    ok: true,
    source: "live",
    weather,
    forecast,
  });
}
