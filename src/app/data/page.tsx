import type { Metadata } from "next";
import { Download, ExternalLink, FileCheck2, ShieldCheck } from "lucide-react";

import { PageHeading } from "@/components/page-heading";
import { PublicSiteShell } from "@/components/public-site-shell";
import { messages } from "@/lib/i18n";
import { countryName } from "@/lib/localize";
import type { Language } from "@/lib/types";
import visaRulesJson from "../../data/visa-rules.json";
import taxRulesJson from "../../data/tax-rules.json";

export const metadata: Metadata = {
  title: "Data Sources & Freshness | Voyabase",
  description:
    "Where our visa and tax figures come from and how fresh they are. Every country links to an official government source.",
  alternates: {
    canonical: "/data",
  },
};

interface VisaCountryRow {
  countryCode: string;
  countryName: string;
  sourceUrl: string;
  lastVerified?: string;
  rules: Array<{ visaType: string; maxDays: number }>;
}

interface TaxCountryRow {
  countryCode: string;
  countryName: string;
  thresholdDays: number;
  sourceUrl: string;
  lastVerified?: string;
  note?: string;
}

const visaFile = visaRulesJson as {
  version: number;
  updatedAt: string;
  disclaimer: string;
  changelog?: Array<{ date: string; summary: string }>;
  countries: VisaCountryRow[];
};

const taxFile = taxRulesJson as {
  version: number;
  updatedAt: string;
  disclaimer: string;
  changelog?: Array<{ date: string; summary: string }>;
  countries: TaxCountryRow[];
  regions: Array<{ region: string; sourceUrl: string }>;
};

function isStale(lastVerified?: string): boolean {
  if (!lastVerified) return false;
  const elapsed =
    (Date.now() - new Date(`${lastVerified}T00:00:00.000Z`).getTime()) /
    86_400_000;
  return elapsed > 180;
}

export default async function DataSourcesPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}) {
  const { lang } = await searchParams;
  const language: Language =
    lang === "zh" || lang === "ja" ? lang : "en";
  const ui = messages(language);

  const visaByCode = new Map(
    visaFile.countries.map((row) => [row.countryCode, row]),
  );
  const taxByCode = new Map(
    taxFile.countries.map((row) => [row.countryCode, row]),
  );
  const codes = Array.from(
    new Set([...visaByCode.keys(), ...taxByCode.keys()]),
  ).sort();

  const regionName: Record<string, string> = {
    global: ui.regionGlobal,
    us: ui.regionUS,
    eu: ui.regionEU,
    jp: ui.regionJP,
  };

  return (
    <PublicSiteShell language={language}>
      <PageHeading
        language={language}
        path="/data"
        title={ui.dataSourcesTitle}
        description={ui.dataSourcesSubtitle}
      />

      <div className="mt-8 grid gap-4 md:grid-cols-2">
        <section className="rounded-md border border-border bg-card p-4 shadow-card">
          <div className="flex items-center gap-2">
            <FileCheck2 className="size-4 text-muted-foreground" />
            <h2 className="text-sm font-semibold">Visa rules</h2>
          </div>
          <dl className="mt-3 space-y-2 text-sm">
            <div className="flex justify-between gap-2">
              <dt className="text-muted-foreground">{ui.dataUpdatedAt}</dt>
              <dd className="font-medium tabular-nums">
                {visaFile.updatedAt} · v{visaFile.version}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-muted-foreground">{ui.dataCoverage}</dt>
              <dd className="font-medium tabular-nums">
                {visaFile.countries.length} {ui.travelCountries}
              </dd>
            </div>
          </dl>
        </section>

        <section className="rounded-md border border-border bg-card p-4 shadow-card">
          <div className="flex items-center gap-2">
            <FileCheck2 className="size-4 text-muted-foreground" />
            <h2 className="text-sm font-semibold">Tax rules</h2>
          </div>
          <dl className="mt-3 space-y-2 text-sm">
            <div className="flex justify-between gap-2">
              <dt className="text-muted-foreground">{ui.dataUpdatedAt}</dt>
              <dd className="font-medium tabular-nums">
                {taxFile.updatedAt} · v{taxFile.version}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-muted-foreground">{ui.dataCoverage}</dt>
              <dd className="font-medium tabular-nums">
                {taxFile.countries.length} {ui.travelCountries}
              </dd>
            </div>
          </dl>
        </section>
      </div>

      <section className="mt-8">
        <h2 className="text-sm font-semibold">{ui.dataVerification}</h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          {ui.dataVerificationBody}
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <a
            href="/api/data/verification"
            className="inline-flex h-9 items-center gap-2 rounded-md bg-foreground px-4 text-sm font-medium text-background transition-transform active:scale-[0.98]"
          >
            <Download className="size-4" />
            {ui.dataDownloadReport}
          </a>
          <div className="flex items-start gap-2 rounded-md border border-border bg-card px-4 py-3 text-xs text-muted-foreground">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-700" />
            <p>{ui.dataDisclaimer}</p>
          </div>
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-sm font-semibold">
          {ui.dataRecentUpdates}
        </h2>
        <ul className="mt-3 space-y-2">
          {[
            ...(visaFile.changelog ?? []).map((entry) => ({
              date: entry.date,
              summary: entry.summary,
              source: "Visa rules",
            })),
            ...(taxFile.changelog ?? []).map((entry) => ({
              date: entry.date,
              summary: entry.summary,
              source: "Tax rules",
            })),
          ]
            .sort((a, b) => b.date.localeCompare(a.date))
            .map((entry, index) => (
              <li
                key={`${entry.date}-${index}`}
                className="rounded-md border border-border bg-card px-4 py-3"
              >
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <span className="font-medium tabular-nums text-foreground">
                    {entry.date}
                  </span>
                  <span className="rounded bg-muted px-1.5 py-0.5">
                    {entry.source}
                  </span>
                </div>
                <p className="mt-1 text-sm leading-relaxed">
                  {entry.summary}
                </p>
              </li>
            ))}
        </ul>
      </section>

      <section className="mt-8">
        <h2 className="text-sm font-semibold">{ui.dataCoverage}</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {ui.dataSourcesSubtitle}
        </p>
        <div className="mt-4 overflow-x-auto rounded-md border border-border bg-card shadow-card">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-muted/40 text-xs text-muted-foreground">
              <tr>
                <th className="px-4 py-2 font-medium">{ui.toolCountry}</th>
                <th className="px-4 py-2 font-medium">Visa</th>
                <th className="px-4 py-2 font-medium">Tax</th>
                <th className="px-4 py-2 font-medium">{ui.dataUpdatedAt}</th>
                <th className="px-4 py-2 font-medium">{ui.residencySource}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {codes.map((code) => {
                const visa = visaByCode.get(code);
                const tax = taxByCode.get(code);
                const source = visa?.sourceUrl ?? tax?.sourceUrl;
                const lastVerified = visa?.lastVerified ?? tax?.lastVerified;
                return (
                  <tr key={code}>
                    <td className="px-4 py-3 font-medium">
                      {countryName(code, language)} · {code}
                    </td>
                    <td className="px-4 py-3">
                      {visa ? (
                        <span className="text-xs text-muted-foreground">
                          {visa.rules.map((rule) => rule.visaType).join(", ")}
                        </span>
                      ) : (
                        <span className="text-xs text-muted-foreground">-</span>
                      )}
                    </td>
                    <td className="px-4 py-3 tabular-nums">
                      {tax ? `${tax.thresholdDays} ${ui.days}` : "-"}
                    </td>
                    <td className="px-4 py-3 tabular-nums text-xs text-muted-foreground">
                      {lastVerified ?? "-"}
                      {isStale(lastVerified) && (
                        <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 font-medium text-amber-800">
                          {ui.dataReviewNeeded}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {source ? (
                        <a
                          href={source}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                        >
                          {ui.residencySource}
                          <ExternalLink className="size-3" />
                        </a>
                      ) : (
                        <span className="text-xs text-muted-foreground">-</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-sm font-semibold">Regions</h2>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {taxFile.regions.map((region) => (
            <li key={region.region} className="rounded-md border border-border bg-card px-4 py-3">
              <p className="text-sm font-medium">
                {regionName[region.region] ?? region.region}
              </p>
              <a
                href={region.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
              >
                {ui.residencySource}
                <ExternalLink className="size-3" />
              </a>
            </li>
          ))}
        </ul>
      </section>
    </PublicSiteShell>
  );
}