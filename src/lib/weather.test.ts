import { describe, expect, it } from "vitest";

import { airQualityLabel, weatherLabel } from "./weather";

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
});
