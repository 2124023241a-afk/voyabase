import cityMetaJson from "../data/city-meta.json";
import { getCitySnapshots } from "./location-guides";

export interface CityRankInput {
  city: string;
  country: string;
  countryCode: string;
  costIndex: number;
  internetScore: number;
  safetyIndex: number;
  bestSeason: string;
  monthlyBudgetUsd: number;
  region: string;
}

export interface CityScoreBreakdown {
  cost: number;
  internet: number;
  safety: number;
  season: number;
  total: number;
}

export interface RankedCity extends CityRankInput {
  scores: CityScoreBreakdown;
}

export interface CityFilters {
  maxBudgetUsd?: number;
  minInternetScore?: number;
  region?: string;
}

interface CityMetaEntry {
  city: string;
  latitude: number;
  longitude: number;
  safetyIndex: number;
  region: string;
  climate: string;
  trend?: CityTrend;
}

interface CityMetaFile {
  updatedAt?: string;
  cities: CityMetaEntry[];
}

export type CityTrend = "rising" | "stable" | "cooling";

const cityMeta = cityMetaJson as CityMetaFile;

const MONTHS: Record<string, number> = {
  Jan: 1,
  Feb: 2,
  Mar: 3,
  Apr: 4,
  May: 5,
  Jun: 6,
  Jul: 7,
  Aug: 8,
  Sep: 9,
  Oct: 10,
  Nov: 11,
  Dec: 12,
};

function monthInRange(month: number, range: string): boolean {
  const [fromRaw, toRaw] = range.split("-").map((part) => part.trim());
  const from = MONTHS[fromRaw];
  const to = MONTHS[toRaw];
  if (!from || !to) return false;
  if (from <= to) return month >= from && month <= to;
  return month >= from || month <= to;
}

export function seasonFit(bestSeason: string, month: number): boolean {
  return bestSeason
    .split("/")
    .map((part) => part.trim())
    .some((range) => monthInRange(month, range));
}

export function cityScore(
  input: Pick<
    CityRankInput,
    "costIndex" | "internetScore" | "safetyIndex" | "bestSeason"
  >,
  month: number,
): CityScoreBreakdown {
  const cost = Math.round(100 - input.costIndex);
  const internet = Math.round(input.internetScore);
  const safety = Math.round(input.safetyIndex);
  const season = seasonFit(input.bestSeason, month) ? 100 : 60;
  const total = Math.round(
    cost * 0.35 + internet * 0.3 + safety * 0.25 + season * 0.1,
  );
  return { cost, internet, safety, season, total };
}

export function getCityRankInputs(): CityRankInput[] {
  const snapshots = getCitySnapshots();
  const metaByCity = new Map(
    cityMeta.cities.map((city) => [city.city, city]),
  );

  return snapshots.flatMap((snapshot) => {
    const meta = metaByCity.get(snapshot.city);
    if (!meta) return [];
    return [
      {
        city: snapshot.city,
        country: snapshot.country,
        countryCode: snapshot.countryCode,
        costIndex: snapshot.costIndex,
        internetScore: snapshot.internetScore,
        safetyIndex: meta.safetyIndex,
        bestSeason: snapshot.bestSeason,
        monthlyBudgetUsd: snapshot.monthlyBudgetUsd,
        region: meta.region,
      },
    ];
  });
}

export function rankCities(
  inputs: CityRankInput[],
  month: number,
  filters: CityFilters = {},
): RankedCity[] {
  const filtered = inputs.filter((city) => {
    if (
      filters.maxBudgetUsd != null &&
      city.monthlyBudgetUsd > filters.maxBudgetUsd
    ) {
      return false;
    }
    if (
      filters.minInternetScore != null &&
      city.internetScore < filters.minInternetScore
    ) {
      return false;
    }
    if (filters.region && city.region !== filters.region) {
      return false;
    }
    return true;
  });

  return filtered
    .map((city) => ({
      ...city,
      scores: cityScore(city, month),
    }))
    .sort((a, b) => b.scores.total - a.scores.total);
}

export function getCityRegions(): string[] {
  return Array.from(
    new Set(cityMeta.cities.map((city) => city.region)),
  ).sort();
}

export function getCityCoordinates(
  city: string,
): { latitude: number; longitude: number } | null {
  const meta = cityMeta.cities.find((item) => item.city === city);
  return meta
    ? { latitude: meta.latitude, longitude: meta.longitude }
    : null;
}

export function getCityTrend(city: string): CityTrend {
  return cityMeta.cities.find((item) => item.city === city)?.trend ?? "stable";
}

export function getCityDataUpdatedAt(): string {
  return cityMeta.updatedAt ?? "";
}
