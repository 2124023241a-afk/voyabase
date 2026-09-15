import type { Metadata } from "next";

import { PageHeading } from "@/components/page-heading";
import { PublicSiteShell } from "@/components/public-site-shell";
import {
  VisaExplorer,
  type VisaExplorerCountry,
} from "@/components/visa-explorer";
import { messages } from "@/lib/i18n";
import type { Language, VisaType } from "@/lib/types";
import visaRulesJson from "../../data/visa-rules.json";

export const metadata: Metadata = {
  title: "Visa & Stay Limits by Country | Voyabase",
  description:
    "Allowed stay per entry type for 80+ countries, with official government sources and verification dates. Free reference for digital nomads.",
  alternates: {
    canonical: "/visas",
  },
};

const visaFile = visaRulesJson as {
  updatedAt: string;
  countries: Array<{
    countryCode: string;
    countryName: string;
    sourceUrl: string;
    lastVerified?: string;
    rules: Array<{ visaType: string; maxDays: number }>;
    byNationality?: Record<string, Array<{ visaType: string; maxDays: number }>>;
  }>;
};

export default async function VisasPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}) {
  const { lang } = await searchParams;
  const language: Language =
    lang === "zh" || lang === "ja" ? lang : "en";
  const ui = messages(language);

  const countries: VisaExplorerCountry[] = [...visaFile.countries]
    .sort((a, b) =>
      a.countryCode.localeCompare(b.countryCode),
    )
    .map((country) => ({
      countryCode: country.countryCode,
      countryName: country.countryName,
      sourceUrl: country.sourceUrl,
      lastVerified: country.lastVerified,
      rules: country.rules.map((rule) => ({
        visaType: rule.visaType as VisaType,
        maxDays: rule.maxDays,
      })),
      byNationality: country.byNationality as VisaExplorerCountry["byNationality"],
    }));

  return (
    <PublicSiteShell language={language}>
      <PageHeading
        language={language}
        path="/visas"
        title={ui.visasTitle}
        description={ui.visasSubtitle}
      />
      <div className="mt-8">
        <VisaExplorer countries={countries} language={language} />
      </div>
    </PublicSiteShell>
  );
}