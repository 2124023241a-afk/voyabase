import { NextResponse } from "next/server";

import { clientIp, rateLimit, readJson } from "@/lib/http-security";
import {
  isValidReminderEmail,
  normalizeLeadDays,
  normalizeTargetDate,
  registerReminder,
} from "@/lib/reminders";
import { TAX_RESIDENCY_COUNTRIES } from "@/lib/tool-calculators";

const IP_LIMIT = 20;
const IP_WINDOW_MS = 60 * 60 * 1000;
const COUNTRY_CODES: Set<string> = new Set(
  TAX_RESIDENCY_COUNTRIES.map((country) => country.code),
);

export async function POST(request: Request) {
  const ip = clientIp(request);
  if (ip && !rateLimit(`reminder:${ip}`, IP_LIMIT, IP_WINDOW_MS)) {
    return NextResponse.json(
      { ok: false, code: "RATE_LIMITED" },
      { status: 429 },
    );
  }

  const body = await readJson(request);
  if (!body) {
    return NextResponse.json(
      { ok: false, code: "INVALID_BODY" },
      { status: 400 },
    );
  }

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const countryCode =
    typeof body.countryCode === "string"
      ? body.countryCode.toUpperCase()
      : "";
  if (!isValidReminderEmail(email)) {
    return NextResponse.json(
      { ok: false, code: "INVALID_EMAIL" },
      { status: 400 },
    );
  }
  if (!COUNTRY_CODES.has(countryCode)) {
    return NextResponse.json(
      { ok: false, code: "INVALID_COUNTRY" },
      { status: 400 },
    );
  }

  let targetDate: string | null = null;
  if (body.targetDate !== undefined && body.targetDate !== null) {
    targetDate = normalizeTargetDate(body.targetDate);
    if (!targetDate) {
      return NextResponse.json(
        { ok: false, code: "INVALID_TARGET_DATE" },
        { status: 400 },
      );
    }
  }
  let leadDays: number | null = null;
  if (body.leadDays !== undefined && body.leadDays !== null) {
    leadDays = normalizeLeadDays(body.leadDays);
    if (leadDays === null) {
      return NextResponse.json(
        { ok: false, code: "INVALID_LEAD_DAYS" },
        { status: 400 },
      );
    }
  }

  const result = await registerReminder({
    email,
    countryCode,
    targetDate: targetDate ?? null,
    leadDays: leadDays ?? undefined,
    source: "tax-residency",
  });
  if (!result.ok) {
    const status =
      result.code === "REMINDER_NOT_CONFIGURED" ? 501 : 500;
    return NextResponse.json({ ok: false, code: result.code }, { status });
  }
  return NextResponse.json({ ok: true });
}