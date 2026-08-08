import type { Metadata } from "next";

import { CityCompare } from "@/components/city-compare";
import { PublicSiteShell } from "@/components/public-site-shell";
import { ToolLanguageSwitch } from "@/components/tool-language-switch";
import type { Language } from "@/lib/types";

export const metadata: Metadata = {
  title: "Nomad City Comparison | Nomad OS",
  description:
    "Compare Chiang Mai, Lisbon, Tokyo, Bangkok, Canggu, Mexico City, Bogotá, George Town and Istanbul across cost, internet, season and monthly budget.",
};

export default async function ComparePage({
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
        <ToolLanguageSwitch language={language} path="/compare" />
      </div>
      <CityCompare language={language} />
    </PublicSiteShell>
  );
}
