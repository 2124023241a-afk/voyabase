"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ExternalLink, Search } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { formatDate } from "@/lib/format";
import { messages, visaTypeLabel } from "@/lib/i18n";
import { countryName } from "@/lib/localize";
import {
  residencyCountrySlug,
  TAX_RESIDENCY_COUNTRIES,
} from "@/lib/tool-calculators";
import type { Language, VisaType } from "@/lib/types";

export interface VisaExplorerCountry {
  countryCode: string;
  countryName: string;
  sourceUrl: string;
  lastVerified?: string;
  rules: Array<{ visaType: VisaType; maxDays: number }>;
}

const TAX_CODES: Set<string> = new Set(
  TAX_RESIDENCY_COUNTRIES.map((country) => country.code),
);

export function VisaExplorer({
  countries,
  language,
}: {
  countries: VisaExplorerCountry[];
  language: Language;
}) {
  const ui = messages(language);
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return countries;
    return countries.filter((country) =>
      `${countryName(country.countryCode, language)} ${country.countryName} ${country.countryCode}`
        .toLowerCase()
        .includes(q),
    );
  }, [countries, language, query]);

  return (
    <div>
      <label className="relative block max-w-sm">
        <span className="sr-only">{ui.visasSearch}</span>
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={ui.visasSearch}
          className="pl-9"
        />
      </label>

      {filtered.length === 0 ? (
        <p className="mt-6 text-sm text-muted-foreground">
          {ui.visasNoResults}
        </p>
      ) : (
        <ul className="mt-6 grid gap-3 sm:grid-cols-2">
          {filtered.map((country) => (
            <li
              key={country.countryCode}
              className="rounded-md border border-border bg-card p-4 shadow-card"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">
                    {countryName(country.countryCode, language)}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {country.countryName} · {country.countryCode}
                  </p>
                </div>
                {TAX_CODES.has(country.countryCode) && (
                  <Link
                    href={`/residency/${residencyCountrySlug(country.countryCode)}`}
                    className="shrink-0 text-xs font-medium text-primary underline-offset-2 hover:underline"
                  >
                    {ui.visasTaxLink}
                  </Link>
                )}
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {country.rules.map((rule) => (
                  <Badge key={rule.visaType} variant="outline">
                    {visaTypeLabel(language, rule.visaType)} · {rule.maxDays}{" "}
                    {ui.days}
                  </Badge>
                ))}
              </div>

              <div className="mt-3 flex items-center gap-2 text-[10px] text-muted-foreground">
                {country.lastVerified && (
                  <span>
                    {ui.dataVerified}{" "}
                    {formatDate(country.lastVerified, language)}
                  </span>
                )}
                <a
                  href={country.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-0.5 underline underline-offset-2 transition-colors hover:text-foreground"
                >
                  {ui.residencySource}
                  <ExternalLink className="size-2.5" />
                </a>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}