import { nextTaxDeadline, taxDeadlines, type TaxDeadline } from "./regional";
import {
  daysBetween,
  daysUntilEnd,
  stayStatus,
} from "./stay-utils";
import { calculateVisaDaysLeft } from "./visa";
import type {
  Organization,
  Region,
  Stay,
  TeamMember,
} from "./types";

export interface TeamBilling {
  activeSeats: number;
  invitedSeats: number;
  monthlyTotal: number;
  yearlyTotal: number;
}

export const EMPLOYER_BASE_SEATS = 5;
export const EMPLOYER_BASE_PRICE = 99;
export const EMPLOYER_EXTRA_PRICE = 19;

export interface TeamComplianceRow {
  memberId: string;
  memberName: string;
  memberEmail: string;
  memberTimezone: string;
  memberRegion: Region;
  stay: Stay | null;
  stayStatus: "active" | "upcoming" | "ended" | null;
  visaDaysLeft: number | null;
  daysUntilEnd: number | null;
  nextTaxDeadline: TaxDeadline | null;
  riskCount: number;
}

export interface TeamTaxEvent {
  id: string;
  memberId: string;
  memberName: string;
  memberEmail: string;
  region: Region;
  date: string;
  kind: "quarterly-payment" | "filing-window";
  windowStart?: string;
  windowEnd?: string;
}

export interface TeamAvailability {
  timezone: string;
  localTime: string;
  localDay: number;
  workingDays: number[];
  workingHoursStart: string;
  workingHoursEnd: string;
  available: boolean;
}

export interface SharedMemberProfile {
  id?: string;
  name: string;
  email?: string;
  timezone: string;
  region?: Region;
  workingDays: number[];
  workingHoursStart: string;
  workingHoursEnd: string;
  location?: string;
}

const WEEKDAY_INDEX: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

function primaryStay(member: TeamMember, today: string): Stay | null {
  const sorted = [...member.stays].sort((a, b) =>
    a.startDate.localeCompare(b.startDate),
  );
  return (
    sorted.find((stay) => stayStatus(stay, today) === "active") ??
    sorted.find((stay) => stayStatus(stay, today) === "upcoming") ??
    sorted[sorted.length - 1] ??
    null
  );
}

export function teamBilling(
  organization: Organization | undefined,
  members: TeamMember[],
): TeamBilling {
  const activeSeats = members.filter(
    (member) => member.status === "active",
  ).length;
  const invitedSeats = members.filter(
    (member) => member.status === "invited",
  ).length;
  const price =
    organization?.billingPlan === "employer"
      ? EMPLOYER_BASE_PRICE
      : organization?.monthlyPricePerSeat ?? 19;
  const monthlyTotal =
    organization?.billingPlan === "employer"
      ? Math.max(
          EMPLOYER_BASE_PRICE,
          EMPLOYER_BASE_PRICE +
            Math.max(0, activeSeats - EMPLOYER_BASE_SEATS) *
              EMPLOYER_EXTRA_PRICE,
        )
      : activeSeats * price;
  return {
    activeSeats,
    invitedSeats,
    monthlyTotal,
    yearlyTotal: monthlyTotal * 12,
  };
}

export function teamComplianceRows(
  members: TeamMember[],
  today: string,
): TeamComplianceRow[] {
  return members.map((member) => {
    const stay = primaryStay(member, today);
    const status = stay ? stayStatus(stay, today) : null;
    const visaDaysLeft = stay
      ? calculateVisaDaysLeft(stay, today) ?? stay.visaDaysLeft
      : null;
    const endDays = stay && status === "active" ? daysUntilEnd(stay, today) : null;
    const nextDeadline = nextTaxDeadline(member.region, today);
    const taxDays = nextDeadline
      ? daysBetween(today, nextDeadline.date)
      : null;

    let riskCount = 0;
    if (status === "active") {
      if (endDays != null && endDays <= 14) riskCount += 1;
      if (visaDaysLeft != null && visaDaysLeft <= 14) riskCount += 1;
    }
    if (taxDays != null && taxDays >= 0 && taxDays <= 30) riskCount += 1;

    return {
      memberId: member.id,
      memberName: member.name,
      memberEmail: member.email,
      memberTimezone: member.timezone,
      memberRegion: member.region,
      stay,
      stayStatus: status,
      visaDaysLeft,
      daysUntilEnd: endDays,
      nextTaxDeadline: nextDeadline,
      riskCount,
    };
  });
}

export function teamTaxCalendar(
  members: TeamMember[],
  year: number,
): TeamTaxEvent[] {
  return members
    .flatMap((member) =>
      taxDeadlines(member.region, year).map((deadline) => ({
        id: `${member.id}:${deadline.id}`,
        memberId: member.id,
        memberName: member.name,
        memberEmail: member.email,
        region: member.region,
        date: deadline.date,
        kind: deadline.kind,
        windowStart: deadline.windowStart,
        windowEnd: deadline.windowEnd,
      })),
    )
    .sort((a, b) => a.date.localeCompare(b.date));
}

function timeParts(timeZone: string, date: Date) {
  let parts;
  try {
    parts = new Intl.DateTimeFormat("en-US", {
      timeZone,
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).formatToParts(date);
  } catch {
    parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "UTC",
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).formatToParts(date);
  }
  const values = Object.fromEntries(
    parts
      .filter((part) => part.type !== "literal")
      .map((part) => [part.type, part.value]),
  );
  return {
    weekday: values.weekday ?? "",
    hour: values.hour ?? "00",
    minute: values.minute ?? "00",
  };
}

function toMinutes(value: string): number {
  const [hour, minute] = value.split(":").map(Number);
  return (hour || 0) * 60 + (minute || 0);
}

export function teamAvailability(
  member: Pick<
    TeamMember,
    | "timezone"
    | "workingDays"
    | "workingHoursStart"
    | "workingHoursEnd"
  >,
  date: Date,
): TeamAvailability {
  const parts = timeParts(member.timezone, date);
  const localDay = WEEKDAY_INDEX[parts.weekday] ?? 0;
  const localMinutes = toMinutes(`${parts.hour}:${parts.minute}`);
  const startMinutes = toMinutes(member.workingHoursStart);
  const endMinutes = toMinutes(member.workingHoursEnd);
  const available =
    member.workingDays.includes(localDay) &&
    localMinutes >= startMinutes &&
    localMinutes < endMinutes;

  return {
    timezone: member.timezone,
    localTime: `${parts.hour}:${parts.minute}`,
    localDay,
    workingDays: member.workingDays,
    workingHoursStart: member.workingHoursStart,
    workingHoursEnd: member.workingHoursEnd,
    available,
  };
}

function btoaSafe(value: string): string {
  return btoa(encodeURIComponent(value))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function atobSafe(value: string): string {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
  return decodeURIComponent(atob(padded));
}

export function encodeMemberShareToken(
  member: TeamMember,
): string {
  const location = member.stays[0]
    ? `${member.stays[0].city}, ${member.stays[0].country}`
    : undefined;
  const payload: SharedMemberProfile = {
    id: member.id,
    name: member.name,
    email: member.email,
    timezone: member.timezone,
    region: member.region,
    workingDays: member.workingDays,
    workingHoursStart: member.workingHoursStart,
    workingHoursEnd: member.workingHoursEnd,
    location,
  };
  return btoaSafe(JSON.stringify(payload));
}

export function decodeMemberShareToken(
  token: string,
): SharedMemberProfile | null {
  try {
    const parsed = JSON.parse(atobSafe(token)) as SharedMemberProfile;
    if (
      typeof parsed.name !== "string" ||
      typeof parsed.timezone !== "string" ||
      !Array.isArray(parsed.workingDays)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}
