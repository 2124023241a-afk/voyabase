import type { Metadata } from "next";

import { CityRankings } from "@/components/city-rankings";
import { PublicSiteShell } from "@/components/public-site-shell";
import { ToolLanguageSwitch } from "@/components/tool-language-switch";
import type { Language } from "@/lib/types";

export const metadata: Metadata = {
  title: "Digital Nomad City Rankings | Voyabase",
  description:
    "Compare cities for digital nomads by cost, internet speed, safety and season with live weather and air quality.",
};

export default async function CitiesPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}) {
  const params = await searchParams;
  const language: Language =
    params.lang === "zh" || params.lang === "ja" ? params.lang : "en";

  return (
    <PublicSiteShell language={language}>
      <div className="flex items-center justify-end gap-2">
        <ToolLanguageSwitch language={language} path="/cities" />
      </div>
      <CityRankings language={language} />
    </PublicSiteShell>
  );
}
