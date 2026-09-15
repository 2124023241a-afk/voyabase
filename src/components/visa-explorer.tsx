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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Language, Nationality, VisaType } from "@/lib/types";

export interface VisaExplorerCountry {
  countryCode: string;
  countryName: string;
  sourceUrl: string;
  lastVerified?: string;
  rules: Array<{ visaType: VisaType; maxDays: number }>;
  byNationality?: Partial<
    Record<Nationality, Array<{ visaType: VisaType; maxDays: number }>>
  >;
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
  const [nationality, setNationality] = useState<Nationality>("other");

  const nationalityLabels: Record<Nationality, string> = {
    US: ui.nationalityUS,
    EU: ui.nationalityEU,
    GB: ui.nationalityGB,
    other: ui.nationalityOther,
  };

  function rulesFor(country: VisaExplorerCountry) {
    if (nationality !== "other") {
      const override = country.byNationality?.[nationality];
      if (override && override.length > 0) return override;
    }
    return country.rules;
  }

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
      <div className="flex flex-wrap items-end gap-3">
        <label className="relative block w-full max-w-sm">
          <span className="sr-only">{ui.visasSearch}</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={ui.visasSearch}
            className="pl-9"
          />
        </label>
        <div className="grid gap-1.5">
          <span className="text-xs font-medium text-muted-foreground">
            {ui.nationalityLabel}
          </span>
          <Select
            value={nationality}
            onValueChange={(value) =>
              setNationality(value as Nationality)
            }
          >
            <SelectTrigger aria-label={ui.nationalityLabel} className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(
                ["US", "EU", "GB", "other"] as Nationality[]
              ).map((item) => (
                <SelectItem key={item} value={item}>
                  {nationalityLabels[item]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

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
                {country.byNationality && (
                  <span className="mt-2 block text-[10px] font-medium text-amber-700">
                    {ui.visasVariesByPassport}
                  </span>
                )}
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
                {rulesFor(country).map((rule) => (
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