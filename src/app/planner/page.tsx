import type { Metadata } from "next";

import { PageHeading } from "@/components/page-heading";
import { PublicSiteShell } from "@/components/public-site-shell";
import {
  TripPlanner,
  type PlannerCountry,
} from "@/components/trip-planner";
import { messages } from "@/lib/i18n";
import type { Language, VisaType } from "@/lib/types";
import visaRulesJson from "../../data/visa-rules.json";

export const metadata: Metadata = {
  title: "Trip Planner & Visa Check | Voyabase",
  description:
    "Check whether a planned trip breaks a Schengen 90/180 limit, a visa allowance or a tax residency threshold before you book.",
  alternates: {
    canonical: "/planner",
  },
};

const visaFile = visaRulesJson as {
  countries: Array<{
    countryCode: string;
    countryName: string;
    rules: Array<{ visaType: string; maxDays: number }>;
    byNationality?: Record<
      string,
      Array<{ visaType: string; maxDays: number }>
    >;
  }>;
};

export default async function PlannerPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}) {
  const { lang } = await searchParams;
  const language: Language =
    lang === "zh" || lang === "ja" ? lang : "en";
  const ui = messages(language);

  const countries: PlannerCountry[] = visaFile.countries
    .map((country) => ({
      countryCode: country.countryCode,
      countryName: country.countryName,
      rules: country.rules.map((rule) => ({
        visaType: rule.visaType as VisaType,
        maxDays: rule.maxDays,
      })),
      byNationality: country.byNationality
        ? Object.fromEntries(
            Object.entries(country.byNationality).map(([key, rules]) => [
              key,
              rules.map((rule) => ({
                visaType: rule.visaType as VisaType,
                maxDays: rule.maxDays,
              })),
            ]),
          )
        : undefined,
    }))
    .sort((a, b) => a.countryCode.localeCompare(b.countryCode));

  return (
    <PublicSiteShell language={language}>
      <PageHeading
        language={language}
        path="/planner"
        title={ui.plannerTitle}
        description={ui.plannerSubtitle}
      />
      <div className="mt-8">
        <TripPlanner countries={countries} />
      </div>
    </PublicSiteShell>
  );
}