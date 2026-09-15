import { nextTaxDeadline, taxDeadlines } from "./regional";
import { addDaysToDate } from "./residency-dates";
import { analyzeResidency } from "./residency";
import { daysBetween } from "./stay-utils";
import { calculateVisaDaysLeft } from "./visa";
import type { Nationality, Region, Stay, VisaType } from "./types";

export type CalendarEventKind = "visa" | "tax" | "residency";
export type CalendarUrgency = "urgent" | "soon" | "later";

export interface ComplianceCalendarItem {
  id: string;
  kind: CalendarEventKind;
  date: string;
  daysAway: number;
  countryCode: string;
  countryName: string;
  visaType?: VisaType;
  deadlineKind?: "quarterly-payment" | "filing-window";
  windowStart?: string;
  windowEnd?: string;
}

const URGENT_DAYS = 30;
const SOON_DAYS = 90;

export function urgencyFor(daysAway: number): CalendarUrgency {
  if (daysAway <= URGENT_DAYS) return "urgent";
  if (daysAway <= SOON_DAYS) return "soon";
  return "later";
}

export function buildComplianceCalendar(
  stays: Stay[],
  region: Region,
  today: string,
  nationality?: Nationality,
): ComplianceCalendarItem[] {
  const events: ComplianceCalendarItem[] = [];

  for (const stay of stays) {
    const daysLeft =
      calculateVisaDaysLeft(stay, today, nationality) ?? stay.visaDaysLeft;
    if (daysLeft == null || daysLeft < 0) continue;
    const date = addDaysToDate(today, daysLeft);
    if (date < today) continue;
    events.push({
      id: `visa:${stay.id}`,
      kind: "visa",
      date,
      daysAway: daysLeft,
      countryCode: stay.countryCode,
      countryName: stay.country || stay.countryCode,
      visaType: stay.visaType,
    });
  }

  const year = Number(today.slice(0, 4)) || new Date().getFullYear();
  const seen = new Set<string>();
  const deadline = nextTaxDeadline(region, today);
  const candidates = deadline
    ? [deadline, ...taxDeadlines(region, year)]
    : taxDeadlines(region, year);
  for (const item of candidates) {
    const daysAway = daysBetween(today, item.date);
    if (daysAway < 0 || daysAway > 365) continue;
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    events.push({
      id: `tax:${item.id}`,
      kind: "tax",
      date: item.date,
      daysAway,
      countryCode: region === "us" ? "US" : region === "jp" ? "JP" : "",
      countryName:
        region === "us"
          ? "United States"
          : region === "jp"
            ? "Japan"
            : "EU",
      deadlineKind: item.kind,
      windowStart: item.windowStart,
      windowEnd: item.windowEnd,
    });
  }

  const analysis = analyzeResidency(stays, today);
  for (const country of analysis.countries) {
    if (!country.thresholdDate) continue;
    const daysAway = daysBetween(today, country.thresholdDate);
    if (daysAway < 0 || daysAway > 365) continue;
    events.push({
      id: `residency:${country.countryCode}`,
      kind: "residency",
      date: country.thresholdDate,
      daysAway,
      countryCode: country.countryCode,
      countryName: country.countryName,
    });
  }

  return events.sort(
    (a, b) => a.daysAway - b.daysAway || a.date.localeCompare(b.date),
  );
}