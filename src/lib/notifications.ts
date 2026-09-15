import { buildComplianceCalendar } from "./compliance-calendar";
import { safeGet, safeSet } from "./storage";
import type { Nationality, Region, Stay } from "./types";

export type AppNotification = ReturnType<
  typeof buildComplianceCalendar
>[number];

const SEEN_KEY = "voyabase:notifications:seen:v1";

export function buildAppNotifications(
  stays: Stay[],
  region: Region,
  today: string,
  nationality?: Nationality,
): AppNotification[] {
  return buildComplianceCalendar(stays, region, today, nationality);
}

export function readSeenIds(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = safeGet(SEEN_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((item): item is string => typeof item === "string"));
  } catch {
    return new Set();
  }
}

export function markNotificationsSeen(ids: string[]): void {
  if (typeof window === "undefined" || ids.length === 0) return;
  try {
    const current = readSeenIds();
    for (const id of ids) current.add(id);
    safeSet(SEEN_KEY, JSON.stringify([...current]));
  } catch {
    // Ignore storage failures; unread state simply resets.
  }
}

export function unreadNotifications(
  items: AppNotification[],
  seen: Set<string>,
): AppNotification[] {
  return items.filter((item) => !seen.has(item.id));
}