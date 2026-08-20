import { safeGet, safeSet } from "./storage";
import type { TransactionType } from "./types";

export interface CategoryRule {
  category: string;
  keywords: string[];
}

export const DEFAULT_CATEGORY_RULES: CategoryRule[] = [
  {
    category: "Accommodation",
    keywords: [
      "airbnb",
      "booking.com",
      "booking",
      "agoda",
      "hotels.com",
      "expedia",
      "vrbo",
      "hostelworld",
      "hostel",
      "hotel",
      "rent",
      "apartment",
      "airbnb",
      "misterb&b",
      "民宿",
      "宿泊",
      "住宿",
    ],
  },
  {
    category: "Food",
    keywords: [
      "restaurant",
      "coffee",
      "cafe",
      "starbucks",
      "dunkin",
      "tim hortons",
      "supermarket",
      "grocery",
      "whole foods",
      "trader joe",
      "walmart",
      "costco",
      "aldi",
      "lidl",
      "tesco",
      "carrefour",
      "7-eleven",
      "lawson",
      "family mart",
      "mcdonald",
      "burger king",
      "kfc",
      "subway",
      "domino",
      "chipotle",
      "taco bell",
      "wendy",
      "food",
      "groceries",
      "食事",
      "スーパー",
      "餐饮",
      "超市",
    ],
  },
  {
    category: "Transport",
    keywords: [
      "uber",
      "lyft",
      "bolt",
      "grab",
      "taxi",
      "train",
      "metro",
      "bus",
      "bike",
      "scooter",
      "lime",
      "bird",
      "flixbus",
      "regiojet",
      "citymapper",
      "flights",
      "交通",
      "電車",
    ],
  },
  {
    category: "Flights",
    keywords: [
      "airline",
      "flight",
      "ryanair",
      "easyjet",
      "wizz",
      "skyscanner",
      "ana",
      "jal",
      "delta",
      "united",
      "lufthansa",
      "air france",
      "klm",
      "british airways",
      "emirates",
      "qatar",
      "swiss",
      "finnair",
      "turkish airlines",
      "southwest",
      "jetblue",
      "spirit",
      "airport",
      "航空",
      "机票",
      "フライト",
    ],
  },
  {
    category: "Coworking",
    keywords: [
      "cowork",
      "co-working",
      "we work",
      "wework",
      "regus",
      "impact hub",
      "shared office",
      "office",
      "desk",
      "コワーキング",
      "共享办公",
    ],
  },
  {
    category: "Insurance",
    keywords: [
      "insurance",
      "safetywing",
      "world nomads",
      "true traveller",
      "generali",
      "axa",
      "allianz",
      "insurance",
      "保険",
      "保险",
    ],
  },
  {
    category: "Income",
    keywords: [
      "salary",
      "freelance",
      "invoice",
      "upwork",
      "fiverr",
      "paypal",
      "stripe",
      "wise",
      "revolut",
      "transferwise",
      "contract",
      "client",
      "consulting",
      "dividend",
      "interest",
      "収入",
      "收入",
    ],
  },
];

const OVERRIDES_KEY = "voyabase:category-overrides:v1";

export function normalizeKeyword(text: string): string {
  return text.toLowerCase().trim().replace(/\s+/g, " ");
}

export function readCategoryOverrides(): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    const raw = safeGet(OVERRIDES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === "object") return parsed as Record<string, string>;
    return {};
  } catch {
    return {};
  }
}

export function rememberCategory(description: string, category: string): void {
  const keyword = normalizeKeyword(description || "");
  if (!keyword || !category) return;
  const current = readCategoryOverrides();
  current[keyword] = category;
  try {
    safeSet(OVERRIDES_KEY, JSON.stringify(current));
  } catch {
    // Storage unavailable; the override simply is not remembered.
  }
}

export function categorizeDescription(
  description: string,
  type: TransactionType,
  overrides: Record<string, string> = readCategoryOverrides(),
): string {
  const text = normalizeKeyword(description);
  if (!text) return type === "income" ? "Income" : "Other";

  for (const [keyword, category] of Object.entries(overrides)) {
    if (text.includes(keyword)) return category;
  }
  for (const rule of DEFAULT_CATEGORY_RULES) {
    if (rule.keywords.some((keyword) => text.includes(keyword))) {
      return rule.category;
    }
  }
  return type === "income" ? "Income" : "Other";
}