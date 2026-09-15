import visaRulesJson from "../data/visa-rules.json";
import { daysBetween } from "./stay-utils";
import type { Nationality, Stay, VisaType } from "./types";

export interface VisaRuleEntry {
  visaType: VisaType;
  maxDays: number;
}

interface VisaCountryEntry {
  countryCode: string;
  countryName: string;
  sourceUrl: string;
  rules: VisaRuleEntry[];
  byNationality?: Partial<Record<Nationality, VisaRuleEntry[]>>;
}

interface VisaRulesFile {
  version: number;
  updatedAt: string;
  disclaimer: string;
  countries: VisaCountryEntry[];
}

const visaRules = visaRulesJson as VisaRulesFile;

const visaRulesByCountry = new Map(
  visaRules.countries.map((country) => [country.countryCode, country]),
);

/** Default (passport-agnostic) rules, kept for public pages without settings. */
export const VISA_RULES: Record<
  string,
  Partial<Record<VisaType, number>>
> = Object.fromEntries(
  visaRules.countries.map((country) => [
    country.countryCode,
    Object.fromEntries(
      country.rules.map((rule) => [rule.visaType, rule.maxDays]),
    ),
  ]),
);

export function rulesForCountry(
  countryCode: string,
  nationality?: Nationality,
): VisaRuleEntry[] {
  const country = visaRulesByCountry.get(countryCode.toUpperCase());
  if (!country) return [];
  if (nationality && nationality !== "other") {
    const override = country.byNationality?.[nationality];
    if (override && override.length > 0) return override;
  }
  return country.rules;
}

export function countryRuleVariants(countryCode: string): {
  defaultRules: VisaRuleEntry[];
  byNationality: Partial<Record<Nationality, VisaRuleEntry[]>>;
} {
  const country = visaRulesByCountry.get(countryCode.toUpperCase());
  return {
    defaultRules: country?.rules ?? [],
    byNationality: country?.byNationality ?? {},
  };
}

export function maxStayDays(
  countryCode: string,
  visaType: VisaType,
  nationality?: Nationality,
): number | null {
  const rules = rulesForCountry(countryCode, nationality);
  return rules.find((rule) => rule.visaType === visaType)?.maxDays ?? null;
}

export function calculateVisaDaysLeft(
  stay: Stay,
  today: string,
  nationality?: Nationality,
): number | null {
  const maxDays = maxStayDays(stay.countryCode, stay.visaType, nationality);
  if (maxDays == null) return null;
  const elapsed = Math.max(0, daysBetween(stay.startDate, today));
  return maxDays - elapsed;
}