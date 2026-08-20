import { taxDeadlines } from "./regional";
import { addDaysToDate } from "./residency-dates";
import { analyzeResidency } from "./residency";
import { daysBetween } from "./stay-utils";
import { FEIE_MIN_DAYS, feieProgress } from "./travel-days";
import type { Region, Stay } from "./types";

export type TaxChecklistKind =
  | "quarterly"
  | "filing"
  | "fbar"
  | "feie"
  | "residency";

export interface TaxChecklistItem {
  id: string;
  kind: TaxChecklistKind;
  date: string;
  daysAway: number;
  done: boolean;
  windowStart?: string;
  windowEnd?: string;
  detail?: string;
}

export function buildTaxChecklist(
  stays: Stay[],
  region: Region,
  today: string,
): TaxChecklistItem[] {
  const items: TaxChecklistItem[] = [];
  const year = Number(today.slice(0, 4)) || new Date().getFullYear();

  for (const deadline of taxDeadlines(region, year)) {
    const daysAway = daysBetween(today, deadline.date);
    items.push({
      id: `tax:${region}:${deadline.id}`,
      kind:
        deadline.kind === "quarterly-payment" ? "quarterly" : "filing",
      date: deadline.date,
      daysAway,
      done: daysAway < 0,
      windowStart: deadline.windowStart,
      windowEnd: deadline.windowEnd,
    });
  }

  if (region === "us") {
    const fbarDate = `${year + 1}-04-15`;
    const fbarDays = daysBetween(today, fbarDate);
    items.push({
      id: "fbar",
      kind: "fbar",
      date: fbarDate,
      daysAway: fbarDays,
      done: fbarDays < 0,
    });

    const feie = feieProgress(stays, today);
    const qualified = feie.bestDays >= FEIE_MIN_DAYS;
    const date = feie.projectedCompletionDate ?? today;
    items.push({
      id: "feie",
      kind: "feie",
      date,
      daysAway: qualified ? -1 : daysBetween(today, date),
      done: qualified,
      detail: `${feie.currentWindowDays}/${FEIE_MIN_DAYS}`,
    });
  }

  const analysis = analyzeResidency(stays, today);
  for (const country of analysis.countries) {
    if (!country.thresholdDate) continue;
    const daysAway = daysBetween(today, country.thresholdDate);
    items.push({
      id: `residency:${country.countryCode}`,
      kind: "residency",
      date: country.thresholdDate,
      daysAway,
      done: daysAway < 0,
      detail: country.countryName,
    });
  }

  return items.sort((a, b) => a.date.localeCompare(b.date));
}

export function checklistProgress(
  items: TaxChecklistItem[],
): { done: number; total: number } {
  const total = items.length;
  const done = items.filter((item) => item.done).length;
  return { done, total };
}

export function checklistHorizon(
  items: TaxChecklistItem[],
  today: string,
): { windowStart: string; windowEnd: string } {
  const end = addDaysToDate(today, 365);
  return { windowStart: today, windowEnd: end };
}