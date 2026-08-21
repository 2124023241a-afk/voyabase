import visaRulesJson from "../data/visa-rules.json";
import taxRulesJson from "../data/tax-rules.json";

export interface RuleSourceInfo {
  sourceUrl?: string;
  lastVerified?: string;
}

interface VisaCountryEntry {
  countryCode: string;
  sourceUrl?: string;
  lastVerified?: string;
}

interface TaxCountryEntry {
  countryCode: string;
  sourceUrl?: string;
  lastVerified?: string;
}

interface TaxRegionEntry {
  region: string;
  sourceUrl?: string;
  lastVerified?: string;
}

const visaFile = visaRulesJson as { countries: VisaCountryEntry[] };
const taxFile = taxRulesJson as {
  countries: TaxCountryEntry[];
  regions: TaxRegionEntry[];
};

export function visaRuleInfo(countryCode: string): RuleSourceInfo {
  const entry = visaFile.countries.find(
    (country) => country.countryCode === countryCode.toUpperCase(),
  );
  return {
    sourceUrl: entry?.sourceUrl,
    lastVerified: entry?.lastVerified,
  };
}

export function taxRuleInfo(countryCode: string): RuleSourceInfo {
  const entry = taxFile.countries.find(
    (country) => country.countryCode === countryCode.toUpperCase(),
  );
  return {
    sourceUrl: entry?.sourceUrl,
    lastVerified: entry?.lastVerified,
  };
}

export function regionTaxRuleInfo(region: string): RuleSourceInfo {
  const entry = taxFile.regions.find(
    (item) => item.region === region.toLowerCase(),
  );
  return {
    sourceUrl: entry?.sourceUrl,
    lastVerified: entry?.lastVerified,
  };
}