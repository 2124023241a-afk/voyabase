import type { Metadata } from "next";

import { CountryResidencyIndex } from "@/components/country-residency-index";
import { PageHeading } from "@/components/page-heading";
import { PublicSiteShell } from "@/components/public-site-shell";
import { TaxResidencyCalculator } from "@/components/tax-residency-calculator";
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
      <PageHeading
        language={language}
        path="/residency"
        label={ui.navTools}
        title={ui.residencyTitle}
        description={ui.toolsResidencyDesc}
      />

      <div className="mt-10">
        <TaxResidencyCalculator language={language} />
      </div>

      <CountryResidencyIndex language={language} />
    </PublicSiteShell>
  );
}