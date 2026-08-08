import type { Language } from "./types";

export interface CityWeather {
  temperatureC: number | null;
  weatherCode: number | null;
  usAqi: number | null;
  fetchedAt: string | null;
}

export interface ForecastDay {
  date: string;
  temperatureMaxC: number;
  temperatureMinC: number;
  weatherCode: number;
}

export type AirTone = "good" | "moderate" | "unhealthy";

interface WeatherCodeLabels {
  en: string;
  zh: string;
  ja: string;
}

const WEATHER_CODES: Record<number, WeatherCodeLabels> = {
  0: { en: "Clear sky", zh: "晴", ja: "快晴" },
  1: { en: "Mainly clear", zh: "大致晴朗", ja: "おおむね晴れ" },
  2: { en: "Partly cloudy", zh: "局部多云", ja: "一部曇り" },
  3: { en: "Overcast", zh: "阴天", ja: "曇り" },
  45: { en: "Fog", zh: "雾", ja: "霧" },
  48: { en: "Rime fog", zh: "雾凇", ja: "着氷霧" },
  51: { en: "Light drizzle", zh: "小毛毛雨", ja: "弱い霧雨" },
  53: { en: "Drizzle", zh: "毛毛雨", ja: "霧雨" },
  55: { en: "Dense drizzle", zh: "浓毛毛雨", ja: "濃い霧雨" },
  56: { en: "Freezing drizzle", zh: "冻毛毛雨", ja: "着氷性霧雨" },
  57: { en: "Dense freezing drizzle", zh: "浓冻毛毛雨", ja: "強い着氷性霧雨" },
  61: { en: "Light rain", zh: "小雨", ja: "弱い雨" },
  63: { en: "Rain", zh: "雨", ja: "雨" },
  65: { en: "Heavy rain", zh: "大雨", ja: "強い雨" },
  66: { en: "Freezing rain", zh: "冻雨", ja: "着氷性の雨" },
  67: { en: "Heavy freezing rain", zh: "强冻雨", ja: "強い着氷性の雨" },
  71: { en: "Light snow", zh: "小雪", ja: "弱い雪" },
  73: { en: "Snow", zh: "雪", ja: "雪" },
  75: { en: "Heavy snow", zh: "大雪", ja: "強い雪" },
  77: { en: "Snow grains", zh: "米雪", ja: "霧雪" },
  80: { en: "Light showers", zh: "小阵雨", ja: "弱いにわか雨" },
  81: { en: "Rain showers", zh: "阵雨", ja: "にわか雨" },
  82: { en: "Violent showers", zh: "强阵雨", ja: "激しいにわか雨" },
  85: { en: "Snow showers", zh: "阵雪", ja: "にわか雪" },
  86: { en: "Heavy snow showers", zh: "强阵雪", ja: "強いにわか雪" },
  95: { en: "Thunderstorm", zh: "雷暴", ja: "雷雨" },
  96: { en: "Thunderstorm with hail", zh: "雷暴伴冰雹", ja: "雹を伴う雷雨" },
  99: { en: "Severe thunderstorm with hail", zh: "强雷暴伴冰雹", ja: "激しい雹を伴う雷雨" },
};

export function weatherLabel(
  code: number | null,
  language: Language,
): string | null {
  if (code == null) return null;
  return WEATHER_CODES[code]?.[language] ?? null;
}

export function airQualityLabel(
  aqi: number | null,
  language: Language,
): { label: string; tone: AirTone } | null {
  if (aqi == null) return null;
  if (aqi <= 50) {
    return {
      label: language === "zh" ? "空气优" : language === "ja" ? "空気 良い" : "Air good",
      tone: "good",
    };
  }
  if (aqi <= 100) {
    return {
      label: language === "zh" ? "空气良" : language === "ja" ? "空気 普通" : "Air moderate",
      tone: "moderate",
    };
  }
  if (aqi <= 150) {
    return {
      label:
        language === "zh"
          ? "轻度污染"
          : language === "ja"
            ? "敏感な人は注意"
            : "Sensitive groups",
      tone: "moderate",
    };
  }
  return {
    label: language === "zh" ? "空气不佳" : language === "ja" ? "空気 悪い" : "Air unhealthy",
    tone: "unhealthy",
  };
}

async function fetchJson(url: string, signal: AbortSignal): Promise<unknown> {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`weather request failed: ${response.status}`);
  return response.json() as Promise<unknown>;
}

export async function fetchCityWeather(
  latitude: number,
  longitude: number,
  signal?: AbortSignal,
): Promise<CityWeather> {
  const timeout = signal ?? AbortSignal.timeout(8_000);
  const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,weather_code&timezone=auto`;
  const airUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${latitude}&longitude=${longitude}&current=us_aqi`;

  const [weatherResult, airResult] = await Promise.allSettled([
    fetchJson(weatherUrl, timeout),
    fetchJson(airUrl, timeout),
  ]);

  let temperatureC: number | null = null;
  let weatherCode: number | null = null;
  let usAqi: number | null = null;

  if (weatherResult.status === "fulfilled") {
    const payload = weatherResult.value as {
      current?: { temperature_2m?: number; weather_code?: number };
    };
    temperatureC = payload.current?.temperature_2m ?? null;
    weatherCode = payload.current?.weather_code ?? null;
  }

  if (airResult.status === "fulfilled") {
    const payload = airResult.value as {
      current?: { us_aqi?: number };
    };
    usAqi = payload.current?.us_aqi ?? null;
  }

  return {
    temperatureC,
    weatherCode,
    usAqi,
    fetchedAt: new Date().toISOString(),
  };
}

export function parseForecastPayload(payload: unknown): ForecastDay[] {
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

export async function fetchCityForecast(
  latitude: number,
  longitude: number,
  signal?: AbortSignal,
): Promise<ForecastDay[]> {
  const timeout = signal ?? AbortSignal.timeout(8_000);
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&daily=temperature_2m_max,temperature_2m_min,weather_code&timezone=auto&forecast_days=7`;
  try {
    const payload = await fetchJson(url, timeout);
    return parseForecastPayload(payload);
  } catch {
    return [];
  }
}
