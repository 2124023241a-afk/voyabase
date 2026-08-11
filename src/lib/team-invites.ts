import { randomUUID } from "node:crypto";

import type { Region, SharedField } from "./types";

export const INVITE_TTL_DAYS = 7;
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const WORKING_HOURS_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

const SHARED_FIELDS: SharedField[] = [
  "timezone",
  "region",
  "stays",
  "visa",
  "tax",
  "availability",
];

export function inviteExpiry(now = new Date()): string {
  return new Date(
    now.getTime() + INVITE_TTL_DAYS * 24 * 60 * 60 * 1000,
  ).toISOString();
}

export function isInviteAcceptable(
  status: string | undefined,
  expiresAt: string | undefined,
  now = new Date(),
): boolean {
  return Boolean(
    status === "pending" &&
      expiresAt &&
      new Date(expiresAt).getTime() > now.getTime(),
  );
}

export function normalizeSharedFields(input: unknown): SharedField[] {
  if (!Array.isArray(input)) return [];
  return Array.from(
    new Set(
      input.filter(
        (field): field is SharedField =>
          typeof field === "string" &&
          SHARED_FIELDS.includes(field as SharedField),
      ),
    ),
  );
}

export function normalizeWorkingDays(input: unknown): number[] {
  if (!Array.isArray(input)) return [1, 2, 3, 4, 5];
  const days = Array.from(
    new Set(
      input.filter(
        (day): day is number =>
          typeof day === "number" &&
          Number.isInteger(day) &&
          day >= 0 &&
          day <= 6,
      ),
    ),
  ).sort((a, b) => a - b);
  return days.length > 0 ? days : [1, 2, 3, 4, 5];
}

export function normalizeRegion(input: unknown): Region {
  return input === "us" ||
    input === "eu" ||
    input === "jp" ||
    input === "global"
    ? input
    : "global";
}

export function isValidWorkingHours(value: unknown): boolean {
  return typeof value === "string" && WORKING_HOURS_PATTERN.test(value);
}

export function createInviteToken(): string {
  return `${Date.now().toString(36)}-${randomUUID()}`;
}
