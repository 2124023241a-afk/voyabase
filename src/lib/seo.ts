import type { Metadata } from "next";

import type { Language } from "./types";

export function appBaseUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
}

export function localizedAlternates(
  canonical: string,
): Metadata["alternates"] {
  const base = appBaseUrl();
  return {
    canonical: `${base}${canonical}`,
    languages: {
      en: `${base}${canonical}`,
      "x-default": `${base}${canonical}`,
      zh: `${base}${canonical}?lang=zh`,
      ja: `${base}${canonical}?lang=ja`,
    },
  };
}

export function cityMetadata(input: {
  city: string;
  country: string;
  slug: string;
  language: Language;
}): Metadata {
  const { city, country, slug, language } = input;
  let title: string;
  let description: string;
  if (language === "zh") {
    title = `${city} 数字游民指南 | Voyabase`;
    description = `${city}（${country}）数字游民指南：生活成本、网速、安全、季节、签证与实时天气。`;
  } else if (language === "ja") {
    title = `${city} デジタルノマドガイド | Voyabase`;
    description = `${city}（${country}）デジタルノマドガイド：生活費、通信速度、安全性、季節、ビザ、リアルタイムの天気。`;
  } else {
    title = `${city} Digital Nomad Guide | Voyabase`;
    description = `Cost, internet, safety, season, visa and live weather for ${city}, ${country}.`;
  }
  return {
    title,
    description,
    alternates: localizedAlternates(`/cities/${slug}`),
  };
}

export function residencyMetadata(input: {
  country: string;
  threshold: number;
  slug: string;
  language: Language;
}): Metadata {
  const { country, threshold, slug, language } = input;
  let title: string;
  let description: string;
  if (language === "zh") {
    title = `${country} 税务居民计算器 | Voyabase`;
    description = `免费计算你在 ${country} 的累计停留天数，以及距 ${threshold} 天税务居民门槛还差多少。面向数字游民。`;
  } else if (language === "ja") {
    title = `${country} 税務居住計算ツール | Voyabase`;
    description = `${country} での累計滞在日数と、${threshold}日の税務居住基準までの残り日数を無料で計算。デジタルノマド向け。`;
  } else {
    title = `${country} Tax Residency Calculator | Voyabase`;
    description = `Check how many days you have spent in ${country} over the last 365 days and how close you are to its ${threshold}-day tax residency threshold. Free calculator for digital nomads.`;
  }
  return {
    title,
    description,
    alternates: localizedAlternates(`/residency/${slug}`),
  };
}