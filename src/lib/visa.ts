import { daysBetween } from "./stay-utils";
import type { Stay, VisaType } from "./types";

export const VISA_RULES: Record<string, Partial<Record<VisaType, number>>> = {
  TH: {
    "visa-free": 60,
    tourist: 60,
    "e-visa": 90,
    "digital-nomad": 90,
  },
  PT: {
    "visa-free": 90,
    tourist: 90,
    "digital-nomad": 365,
  },
  JP: {
    "visa-free": 90,
    tourist: 90,
  },
  US: {
    tourist: 90,
    "visa-free": 90,
  },
  GB: {
    "visa-free": 180,
    tourist: 180,
  },
  DE: {
    tourist: 90,
    "visa-free": 90,
  },
  FR: {
    tourist: 90,
    "visa-free": 90,
  },
  ES: {
    tourist: 90,
    "visa-free": 90,
    "digital-nomad": 365,
  },
  IT: {
    tourist: 90,
    "visa-free": 90,
  },
  NL: {
    tourist: 90,
    "visa-free": 90,
  },
  SG: {
    "visa-free": 90,
    tourist: 90,
  },
  MY: {
    "visa-free": 90,
    tourist: 90,
  },
  ID: {
    "visa-free": 30,
    tourist: 30,
  },
  VN: {
    "visa-free": 45,
    "e-visa": 90,
    tourist: 45,
  },
  KR: {
    "visa-free": 90,
    tourist: 90,
  },
  AU: {
    tourist: 90,
    "e-visa": 365,
  },
  CA: {
    tourist: 180,
    "visa-free": 180,
  },
  MX: {
    tourist: 180,
    "visa-free": 180,
  },
  BR: {
    tourist: 90,
    "visa-free": 90,
  },
  AR: {
    tourist: 90,
    "visa-free": 90,
  },
};

export function maxStayDays(
  countryCode: string,
  visaType: VisaType,
): number | null {
  const rules = VISA_RULES[countryCode.toUpperCase()];
  return rules?.[visaType] ?? null;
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
