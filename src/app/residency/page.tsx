import type { Metadata } from "next";

import { CountryResidencyIndex } from "@/components/country-residency-index";
import { PublicSiteShell } from "@/components/public-site-shell";
import { TaxResidencyCalculator } from "@/components/tax-residency-calculator";
import { ToolLanguageSwitch } from "@/components/tool-language-switch";
import { messages } from "@/lib/i18n";
import type { Language } from "@/lib/types";

export const metadata: Metadata = {
  title: "Tax Residency Calculators by Country | Voyabase",
  description:
    "Free 365-day rolling tax residency calculators for Thailand, Portugal, Spain, Japan and 25+ countries. See how close your travel plan gets to each country's residency threshold.",
  alternates: {
    canonical: "/residency",
  },
};

export default async function ResidencyIndexPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}) {
  const { lang } = await searchParams;
  const language: Language =
    lang === "zh" || lang === "ja" ? lang : "en";
  const ui = messages(language);

  return (
    <PublicSiteShell language={language}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-muted-foreground">
            {ui.navTools}
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight">
            {ui.residencyTitle}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            {ui.toolsResidencyDesc}
          </p>
        </div>
        <ToolLanguageSwitch language={language} path="/residency" />
      </div>

      <div className="mt-10">
        <TaxResidencyCalculator language={language} />
      </div>

      <CountryResidencyIndex language={language} />
    </PublicSiteShell>
  );
}