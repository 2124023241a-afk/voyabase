import locationGuidesJson from "../data/location-guides.json";
import type { Language, Stay } from "./types";

export type LocationTopicId =
  | "accommodation"
  | "coworking"
  | "connectivity"
  | "transport"
  | "food"
  | "healthSafety"
  | "moneyTips";

interface LocalizedText {
  en: string;
  zh: string;
  ja: string;
}

interface LocationTopicData {
  [language: string]: string[];
}

interface LocationSnapshotData {
  costIndex: number;
  internetScore: number;
  bestSeason: string;
  monthlyBudgetUsd: number;
  timezone: string;
  vibe: LocalizedText;
  recommendedStay: LocalizedText;
}

interface LocationCityData {
  city: string;
  country: string;
  countryCode: string;
  summary: LocalizedText;
  topics: Record<LocationTopicId, LocationTopicData>;
  snapshot?: LocationSnapshotData;
}

interface LocationGuidesFile {
  version: number;
  updatedAt: string;
  disclaimer: string;
  cities: LocationCityData[];
}

export interface LocationGuideTopic {
  id: LocationTopicId;
  title: string;
  items: string[];
}

export interface LocationGuide {
  city: string;
  country: string;
  countryCode: string;
  summary: string;
  topics: LocationGuideTopic[];
  snapshot?: {
    costIndex: number;
    internetScore: number;
    bestSeason: string;
    monthlyBudgetUsd: number;
    timezone: string;
    vibe: string;
    recommendedStay: string;
  };
  updatedAt: string;
  disclaimer: string;
}

const locationGuides = locationGuidesJson as LocationGuidesFile;

export const LOCATION_TOPICS: Record<
  LocationTopicId,
  LocalizedText
> = {
  accommodation: {
    en: "Where to stay",
    zh: "住宿建议",
    ja: "滞在先",
  },
  coworking: {
    en: "Work spaces",
    zh: "办公空间",
    ja: "仕事場",
  },
  connectivity: {
    en: "Internet & SIM",
    zh: "网络与 SIM",
    ja: "通信環境",
  },
  transport: {
    en: "Getting around",
    zh: "交通出行",
    ja: "移動手段",
  },
  food: {
    en: "Food & budget",
    zh: "饮食与预算",
    ja: "食事",
  },
  healthSafety: {
    en: "Health & safety",
    zh: "健康与安全",
    ja: "健康・安全",
  },
  moneyTips: {
    en: "Money tips",
    zh: "省钱贴士",
    ja: "お金のコツ",
  },
};

export const LOCATION_TOPIC_IDS = Object.keys(
  LOCATION_TOPICS,
) as LocationTopicId[];

export interface CitySnapshot {
  city: string;
  country: string;
  countryCode: string;
  summary: LocalizedText;
  costIndex: number;
  internetScore: number;
  bestSeason: string;
  monthlyBudgetUsd: number;
  timezone: string;
  vibe: LocalizedText;
  recommendedStay: LocalizedText;
}

export function getCitySnapshots(): CitySnapshot[] {
  return locationGuides.cities
    .filter((city) => city.countryCode !== "GLOBAL" && city.snapshot)
    .map((city) => ({
      city: city.city,
      country: city.country,
      countryCode: city.countryCode,
      summary: city.summary,
      costIndex: city.snapshot!.costIndex,
      internetScore: city.snapshot!.internetScore,
      bestSeason: city.snapshot!.bestSeason,
      monthlyBudgetUsd: city.snapshot!.monthlyBudgetUsd,
      timezone: city.snapshot!.timezone,
      vibe: city.snapshot!.vibe,
      recommendedStay: city.snapshot!.recommendedStay,
    }));
}

export function getLocationGuide(
  stay: Pick<Stay, "city" | "countryCode">,
  language: Language,
): LocationGuide {
  const countryCode = stay.countryCode.toUpperCase();
  const cityKey = stay.city.trim().toLowerCase();
  const cityGuide =
    locationGuides.cities.find(
      (city) =>
        city.countryCode === countryCode &&
        city.city.trim().toLowerCase() === cityKey,
    ) ??
    locationGuides.cities.find((city) => city.countryCode === "GLOBAL")!;
  const globalGuide = locationGuides.cities.find(
    (city) => city.countryCode === "GLOBAL",
  )!;

  return {
    city: cityGuide.city || stay.city,
    country: cityGuide.country,
    countryCode: cityGuide.countryCode,
    summary: cityGuide.summary[language],
    updatedAt: locationGuides.updatedAt,
    disclaimer: locationGuides.disclaimer,
    snapshot: cityGuide.snapshot
      ? {
          costIndex: cityGuide.snapshot.costIndex,
          internetScore: cityGuide.snapshot.internetScore,
          bestSeason: cityGuide.snapshot.bestSeason,
          monthlyBudgetUsd: cityGuide.snapshot.monthlyBudgetUsd,
          timezone: cityGuide.snapshot.timezone,
          vibe: cityGuide.snapshot.vibe[language],
          recommendedStay: cityGuide.snapshot.recommendedStay[language],
        }
      : undefined,
    topics: LOCATION_TOPIC_IDS.map((id) => ({
      id,
      title: LOCATION_TOPICS[id][language],
      items:
        cityGuide.topics[id]?.[language] ??
        globalGuide.topics[id]?.[language] ??
        [],
    })),
  };
}

export function citySlug(city: string): string {
  return city
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, "-");
}

export function findCityBySlug(
  slug: string,
): { city: string; countryCode: string } | null {
  const target = slug.toLowerCase();
  const match = locationGuides.cities.find(
    (city) =>
      city.countryCode !== "GLOBAL" && citySlug(city.city) === target,
  );
  return match ? { city: match.city, countryCode: match.countryCode } : null;
}
