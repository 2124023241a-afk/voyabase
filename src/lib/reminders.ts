import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { countryName } from "./localize";
import { addDaysToDate } from "./residency-dates";
import { residencyRuleForCountry } from "./residency";
import { todayInTimezone } from "./stay-utils";
import type { Language } from "./types";

export const REMINDER_EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const DEFAULT_LEAD_DAYS = 30;
export const MIN_LEAD_DAYS = 7;
export const MAX_LEAD_DAYS = 60;
export const MAX_LOOKAHEAD_DAYS = 90;
export const REMIND_COOLDOWN_MS = 7 * 86_400_000;

export interface ReminderLeadRow {
  id: string;
  email: string;
  country_code: string;
  target_date: string | null;
  lead_days: number;
  source: string;
  unsub_token: string;
  last_reminded_at: string | null;
  created_at: string;
}

export function reminderAdminClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey);
}

export function isValidReminderEmail(email: string): boolean {
  return REMINDER_EMAIL_PATTERN.test(email.trim());
}

export function normalizeTargetDate(value: unknown): string | null {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }
  const parsed = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime())) return null;
  return value;
}

export function normalizeLeadDays(value: unknown): number | null {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return null;
  if (n < MIN_LEAD_DAYS || n > MAX_LEAD_DAYS) return null;
  return Math.round(n);
}

export async function registerReminder(input: {
  email: string;
  countryCode: string;
  targetDate?: string | null;
  leadDays?: number;
  source?: string;
}): Promise<{ ok: true } | { ok: false; code: string }> {
  const admin = reminderAdminClient();
  if (!admin) return { ok: false, code: "REMINDER_NOT_CONFIGURED" };
  const email = input.email.trim().toLowerCase();
  if (!isValidReminderEmail(email)) {
    return { ok: false, code: "INVALID_EMAIL" };
  }
  const leadDays = normalizeLeadDays(input.leadDays) ?? DEFAULT_LEAD_DAYS;
  const targetDate = normalizeTargetDate(input.targetDate) ?? null;
  const { error } = await admin.from("reminder_leads").upsert(
    {
      email,
      country_code: input.countryCode.toUpperCase(),
      target_date: targetDate,
      lead_days: leadDays,
      source: input.source ?? "tax-residency",
      last_reminded_at: null,
    },
    { onConflict: "email,country_code" },
  );
  if (error) return { ok: false, code: "REMINDER_SAVE_FAILED" };
  return { ok: true };
}

export function isDueReminder(
  row: Pick<
    ReminderLeadRow,
    "target_date" | "lead_days" | "last_reminded_at"
  >,
  today: string,
): boolean {
  if (!row.target_date) return false;
  const reminderOn = addDaysToDate(row.target_date, -row.lead_days);
  if (reminderOn > today) return false;
  if (row.target_date < today) return false;
  if (row.last_reminded_at) {
    const last = new Date(row.last_reminded_at).getTime();
    if (!Number.isNaN(last) && Date.now() - last < REMIND_COOLDOWN_MS) {
      return false;
    }
  }
  return true;
}

export async function listDueReminders(
  today: string,
): Promise<ReminderLeadRow[]> {
  const admin = reminderAdminClient();
  if (!admin) return [];
  const latestTarget = addDaysToDate(today, MAX_LOOKAHEAD_DAYS);
  const { data, error } = await admin
    .from("reminder_leads")
    .select("*")
    .gte("target_date", today)
    .lte("target_date", latestTarget);
  if (error) return [];
  return (data ?? []).filter((row) => isDueReminder(row, today));
}

export async function markReminded(id: string): Promise<void> {
  const admin = reminderAdminClient();
  if (!admin) return;
  await admin
    .from("reminder_leads")
    .update({ last_reminded_at: new Date().toISOString() })
    .eq("id", id);
}

export async function unsubscribeReminder(token: string): Promise<boolean> {
  const admin = reminderAdminClient();
  if (!admin || !token) return false;
  const { error } = await admin
    .from("reminder_leads")
    .delete()
    .eq("unsub_token", token);
  return !error;
}

function looksLikePlaceholder(value: string): boolean {
  return (
    value.includes("[your-domain]") ||
    value.includes("example.com") ||
    value.includes("voyabase.app")
  );
}

export function reminderEmailConfig(): {
  apiKey: string;
  from: string;
} | null {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from || looksLikePlaceholder(from)) return null;
  return { apiKey, from };
}

export function appBaseUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
}

export async function sendReminderEmail(opts: {
  to: string;
  countryCode: string;
  targetDate: string;
  leadDays: number;
  unsubToken: string;
  language: Language;
}): Promise<{ ok: true } | { ok: false; code: string }> {
  const config = reminderEmailConfig();
  if (!config) return { ok: false, code: "EMAIL_NOT_CONFIGURED" };
  const country = countryName(opts.countryCode, "en");
  const thresholdDays = residencyRuleForCountry(opts.countryCode).days;
  const date = new Date(`${opts.targetDate}T00:00:00.000Z`)
    .toISOString()
    .slice(0, 10);
  const subject = `Reminder: ${opts.leadDays} days from the tax residency threshold in ${country}`;
  const text = [
    `Hi there,`,
    ``,
    `You are about ${opts.leadDays} days from the ${thresholdDays}-day tax residency threshold in ${country}.`,
    ``,
    `Based on the plan you saved, you could cross that threshold around ${date}.`,
    ``,
    `Plan your moves early with the free calculator:`,
    `${appBaseUrl()}/tools/tax-residency`,
    ``,
    `Unsubscribe anytime:`,
    `${appBaseUrl()}/api/reminder/unsubscribe?token=${opts.unsubToken}`,
    ``,
    `Voyabase`,
  ].join("\n");

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: config.from,
      to: opts.to,
      subject,
      text,
    }),
  });
  if (!response.ok) return { ok: false, code: "EMAIL_SEND_FAILED" };
  return { ok: true };
}

export function reminderToday(): string {
  return todayInTimezone("UTC");
}