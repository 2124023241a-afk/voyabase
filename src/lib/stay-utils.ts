import type {
  DerivedAlert,
  Stay,
  StayStatus,
} from "./types";

function toDateOnly(date: string): Date {
  return new Date(`${date}T00:00:00.000Z`);
}

export function daysBetween(from: string, to: string): number {
  const diffMs = toDateOnly(to).getTime() - toDateOnly(from).getTime();
  return Math.round(diffMs / 86_400_000);
}

export function todayInTimezone(timeZone: string, now = new Date()): string {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(now);
    const values = Object.fromEntries(
      parts
        .filter((part) => part.type !== "literal")
        .map((part) => [part.type, part.value]),
    );
    return `${values.year}-${values.month}-${values.day}`;
  } catch {
    const utc = new Intl.DateTimeFormat("en-US", {
      timeZone: "UTC",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(now);
    const values = Object.fromEntries(
      utc
        .filter((part) => part.type !== "literal")
        .map((part) => [part.type, part.value]),
    );
    return `${values.year}-${values.month}-${values.day}`;
  }
}

export function stayStatus(stay: Stay, today: string): StayStatus {
  if (today < stay.startDate) return "upcoming";
  if (today > stay.endDate) return "ended";
  return "active";
}

export function sortStaysForWorkbench(
  stays: Stay[],
  today: string,
): Stay[] {
  const statusOrder: Record<StayStatus, number> = {
    active: 0,
    upcoming: 1,
    ended: 2,
  };
  return [...stays].sort((a, b) => {
    const statusDiff =
      statusOrder[stayStatus(a, today)] -
      statusOrder[stayStatus(b, today)];
    if (statusDiff !== 0) return statusDiff;
    return a.startDate.localeCompare(b.startDate);
  });
}

export function daysUntilEnd(stay: Stay, today: string): number {
  return daysBetween(today, stay.endDate);
}

export function daysUntilStart(stay: Stay, today: string): number {
  return daysBetween(today, stay.startDate);
}

export function stayDurationDays(stay: Stay): number {
  return Math.max(0, daysBetween(stay.startDate, stay.endDate));
}

export function deriveAlerts(
  stays: Stay[],
  today: string,
  getVisaDaysLeft: (stay: Stay) => number | null = (stay) =>
    stay.visaDaysLeft,
): DerivedAlert[] {
  const alerts: DerivedAlert[] = [];

  for (const stay of stays) {
    const status = stayStatus(stay, today);

    if (status === "active") {
      const endDays = daysUntilEnd(stay, today);
      if (endDays <= 14) {
        alerts.push({
          id: `${stay.id}:ending`,
          stayId: stay.id,
          kind: "stay-ending",
          severity: endDays <= 3 ? "critical" : "warning",
          days: endDays,
        });
      }
    }

    const visaDaysLeft = getVisaDaysLeft(stay);
    if (status !== "ended" && visaDaysLeft != null && visaDaysLeft <= 14) {
      alerts.push({
        id: `${stay.id}:visa`,
        stayId: stay.id,
        kind: "visa-expiring",
        severity: visaDaysLeft <= 3 ? "critical" : "warning",
        days: visaDaysLeft,
      });
    }
  }

  return alerts.sort((a, b) => a.days - b.days);
}

export interface DashboardSummary {
  total: number;
  activeCount: number;
  upcomingCount: number;
  endedCount: number;
  next30Count: number;
  activeStay: Stay | null;
  nextStay: Stay | null;
}

export function dashboardSummary(
  stays: Stay[],
  today: string,
): DashboardSummary {
  const statuses = stays.map((stay) => stayStatus(stay, today));
  const upcoming = stays
    .filter((stay) => stayStatus(stay, today) === "upcoming")
    .sort((a, b) => a.startDate.localeCompare(b.startDate));

  return {
    total: stays.length,
    activeCount: statuses.filter((status) => status === "active").length,
    upcomingCount: statuses.filter((status) => status === "upcoming").length,
    endedCount: statuses.filter((status) => status === "ended").length,
    next30Count: upcoming.filter(
      (stay) => daysUntilStart(stay, today) <= 30,
    ).length,
    activeStay: stays.find((stay) => stayStatus(stay, today) === "active") ?? null,
    nextStay: upcoming[0] ?? null,
  };
}
