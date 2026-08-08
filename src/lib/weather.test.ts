import { describe, expect, it } from "vitest";

import {
  airQualityLabel,
  parseForecastPayload,
  weatherLabel,
} from "./weather";

describe("weather labels", () => {
  it("maps common WMO codes in all languages", () => {
    expect(weatherLabel(0, "en")).toBe("Clear sky");
    expect(weatherLabel(63, "zh")).toBe("雨");
    expect(weatherLabel(95, "ja")).toBe("雷雨");
    expect(weatherLabel(999, "en")).toBeNull();
  });

  it("maps AQI to localized labels and tones", () => {
    expect(airQualityLabel(30, "en")).toEqual({
      label: "Air good",
      tone: "good",
    });
    expect(airQualityLabel(80, "zh")).toEqual({
      label: "空气良",
      tone: "moderate",
    });
    expect(airQualityLabel(200, "ja")).toEqual({
      label: "空気 悪い",
      tone: "unhealthy",
    });
    expect(airQualityLabel(null, "en")).toBeNull();
  });

  it("parses a seven-day forecast payload", () => {
    const days = parseForecastPayload({
      daily: {
        time: ["2026-08-08", "2026-08-09"],
        temperature_2m_max: [30, 31],
        temperature_2m_min: [22, 23],
        weather_code: [1, 3],
      },
    });
    expect(days).toHaveLength(2);
    expect(days[0]).toEqual({
      date: "2026-08-08",
      temperatureMaxC: 30,
      temperatureMinC: 22,
      weatherCode: 1,
    });
  });

  it("returns an empty array for malformed forecast payloads", () => {
    expect(parseForecastPayload({})).toEqual([]);
    expect(parseForecastPayload({ daily: { time: [] } })).toEqual([]);
  });
});
