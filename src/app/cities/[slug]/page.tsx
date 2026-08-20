import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CityDetail } from "@/components/city-detail";
import { PublicSiteShell } from "@/components/public-site-shell";
import { ToolLanguageSwitch } from "@/components/tool-language-switch";
import { findCityBySlug } from "@/lib/location-guides";
import { countryName } from "@/lib/localize";
import { cityMetadata } from "@/lib/seo";
import type { Language } from "@/lib/types";

interface CityPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ lang?: string }>;
}

export async function generateMetadata({
  params,
  searchParams,
}: CityPageProps): Promise<Metadata> {
  const { slug } = await params;
  const { lang } = await searchParams;
  const language: Language =
    lang === "zh" || lang === "ja" ? lang : "en";
  const found = findCityBySlug(slug);
  if (!found) return { title: "City guide | Voyabase" };
  return cityMetadata({
    city: found.city,
    country: countryName(found.countryCode, "en"),
    slug,
    language,
  });
}

export default async function CityPage({
  params,
  searchParams,
}: CityPageProps) {
  const { slug } = await params;
  const found = findCityBySlug(slug);
  if (!found) notFound();

  const { lang } = await searchParams;
  const language: Language =
    lang === "zh" || lang === "ja" ? lang : "en";

  return (
    <PublicSiteShell language={language}>
      <div className="flex items-center justify-end gap-2">
        <ToolLanguageSwitch language={language} path={`/cities/${slug}`} />
      </div>
      <CityDetail slug={slug} language={language} />
    </PublicSiteShell>
  );
}
