import type { Metadata } from "next";

import { CountryResidencyIndex } from "@/components/country-residency-index";
import { PublicSiteShell } from "@/components/public-site-shell";
import { TaxResidencyCalculator } from "@/components/tax-residency-calculator";
import { ToolLanguageSwitch } from "@/components/tool-language-switch";
import { messages } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "183-Day Tax Residency Calculator | Voyabase",
  description:
    "Check your cumulative days in Thailand, Portugal, Spain, Mexico, Japan and 20+ countries. Free 365-day rolling tax residency calculator for digital nomads.",
};

export default async function TaxResidencyPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}) {
  const params = await searchParams;
  const language =
    params.lang === "zh" || params.lang === "ja" ? params.lang : "en";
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
        <ToolLanguageSwitch
          language={language}
          path="/tools/tax-residency"
        />
      </div>

      <div className="mt-10">
        <TaxResidencyCalculator language={language} />
      </div>

      <CountryResidencyIndex language={language} />
    </PublicSiteShell>
  );
}
