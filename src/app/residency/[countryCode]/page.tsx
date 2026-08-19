import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarRange, ExternalLink, Landmark } from "lucide-react";

import { PublicSiteShell } from "@/components/public-site-shell";
import { TaxResidencyCalculator } from "@/components/tax-residency-calculator";
import { ToolLanguageSwitch } from "@/components/tool-language-switch";
import { messages } from "@/lib/i18n";
import { countryName } from "@/lib/localize";
import { residencyRuleForCountry } from "@/lib/residency";
import {
  residencyCountryFromSlug,
  residencyCountrySlug,
  TAX_RESIDENCY_COUNTRIES,
} from "@/lib/tool-calculators";
import type { Language } from "@/lib/types";

interface ResidencyCountryPageProps {
  params: Promise<{ countryCode: string }>;
  searchParams: Promise<{ lang?: string }>;
}

export function generateStaticParams() {
  return TAX_RESIDENCY_COUNTRIES.map((country) => ({
    countryCode: residencyCountrySlug(country.code),
  }));
}

export async function generateMetadata({
  params,
}: ResidencyCountryPageProps): Promise<Metadata> {
  const { countryCode } = await params;
  const country = residencyCountryFromSlug(countryCode);
  if (!country) {
    return { title: "Tax residency calculator | Voyabase" };
  }
  return {
    title: `${country.name} Tax Residency Calculator | Voyabase`,
    description: `Check how many days you have spent in ${country.name} over the last 365 days and how close you are to its ${country.threshold}-day tax residency threshold. Free calculator for digital nomads.`,
    alternates: {
      canonical: `/residency/${residencyCountrySlug(country.code)}`,
    },
  };
}

export default async function ResidencyCountryPage({
  params,
  searchParams,
}: ResidencyCountryPageProps) {
  const { countryCode } = await params;
  const country = residencyCountryFromSlug(countryCode);
  if (!country) notFound();

  const { lang } = await searchParams;
  const language: Language =
    lang === "zh" || lang === "ja" ? lang : "en";
  const ui = messages(language);
  const rule = residencyRuleForCountry(country.code);
  const displayName = countryName(country.code, language);

  return (
    <PublicSiteShell language={language}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-muted-foreground">
            {ui.navTools}
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight">
            {displayName} · {ui.residencyTitle}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            {ui.toolsResidencyDesc}
          </p>
        </div>
        <ToolLanguageSwitch
          language={language}
          path={`/residency/${residencyCountrySlug(country.code)}`}
        />
      </div>

      <section className="mt-8 grid gap-3 sm:grid-cols-2">
        <div className="rounded-md border border-border bg-card p-4 shadow-card">
          <div className="flex items-center gap-2">
            <Landmark className="size-4 text-muted-foreground" />
            <h2 className="text-sm font-semibold">
              {ui.residencyCountryFacts}
            </h2>
          </div>
          <dl className="mt-3 space-y-2 text-sm">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-muted-foreground">{ui.toolThreshold}</dt>
              <dd className="font-medium tabular-nums">
                {rule.days} {ui.days}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-muted-foreground">
                {ui.residencyRuleWindow}
              </dt>
              <dd className="font-medium">{ui.residencyWindowRolling}</dd>
            </div>
          </dl>
          {rule.note && (
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              {rule.note}
            </p>
          )}
          {rule.sourceUrl && (
            <a
              href={rule.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
            >
              {ui.residencySource}
              <ExternalLink className="size-3" />
            </a>
          )}
        </div>

        <div className="rounded-md border border-border bg-card p-4 shadow-card">
          <div className="flex items-center gap-2">
            <CalendarRange className="size-4 text-muted-foreground" />
            <h2 className="text-sm font-semibold">
              {ui.residencyHowItWorks}
            </h2>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            {ui.residencyHowItWorksDesc}
          </p>
          <Link
            href="/tools/tax-residency"
            className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
          >
            {ui.residencyOpenTool}
            <ExternalLink className="size-3" />
          </Link>
        </div>
      </section>

      <div className="mt-8">
        <TaxResidencyCalculator
          language={language}
          initialCountryCode={country.code}
        />
      </div>
    </PublicSiteShell>
  );
}