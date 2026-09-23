import type { Metadata } from "next";

import { CountryResidencyIndex } from "@/components/country-residency-index";
import { PageHeading } from "@/components/page-heading";
import { PublicSiteShell } from "@/components/public-site-shell";
import { TaxResidencyCalculator } from "@/components/tax-residency-calculator";
import { messages } from "@/lib/i18n";
import { decodeToolShareState } from "@/lib/tool-share";

export const metadata: Metadata = {
  title: "183-Day Tax Residency Calculator | Voyabase",
  description:
    "Check your cumulative days in Thailand, Portugal, Spain, Mexico, Japan and 20+ countries. Free 365-day rolling tax residency calculator for digital nomads.",
};

export default async function TaxResidencyPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string; plan?: string }>;
}) {
  const params = await searchParams;
  const language =
    params.lang === "zh" || params.lang === "ja" ? params.lang : "en";
  const ui = messages(language);
  const sharedState = decodeToolShareState(params.plan);
  const initialStays =
    sharedState?.tool === "tax-residency" ? sharedState.stays : undefined;
  const initialCountryCode =
    sharedState?.tool === "tax-residency"
      ? sharedState.countryCode
      : undefined;

  return (
    <PublicSiteShell language={language}>
      <PageHeading
        language={language}
        path="/tools/tax-residency"
        label={ui.navTools}
        title={ui.residencyTitle}
        description={ui.toolsResidencyDesc}
      />

      <div className="mt-10">
        <TaxResidencyCalculator
          language={language}
          initialCountryCode={initialCountryCode}
          initialStays={initialStays}
        />
      </div>

      <CountryResidencyIndex language={language} />
    </PublicSiteShell>
  );
}
