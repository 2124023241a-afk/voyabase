import visaRulesJson from "../data/visa-rules.json";
import { daysBetween } from "./stay-utils";
import type { Stay, VisaType } from "./types";

interface VisaRuleEntry {
  visaType: VisaType;
  maxDays: number;
}

interface VisaCountryEntry {
  countryCode: string;
  countryName: string;
  sourceUrl: string;
  rules: VisaRuleEntry[];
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

export function maxStayDays(
  countryCode: string,
  visaType: VisaType,
): number | null {
  const country = visaRulesByCountry.get(countryCode.toUpperCase());
  return (
    country?.rules.find((rule) => rule.visaType === visaType)?.maxDays ?? null
  );
}

export function calculateVisaDaysLeft(
  stay: Stay,
  today: string,
): number | null {
  const maxDays = maxStayDays(stay.countryCode, stay.visaType);
  if (maxDays == null) return null;
  const elapsed = Math.max(0, daysBetween(stay.startDate, today));
  return maxDays - elapsed;
}
