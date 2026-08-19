import { NextResponse } from "next/server";

import {
  listDueReminders,
  markReminded,
  reminderToday,
  sendReminderEmail,
} from "@/lib/reminders";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return NextResponse.json(
      { ok: false, code: "CRON_NOT_CONFIGURED" },
      { status: 501 },
    );
  }
  const url = new URL(request.url);
  const authHeader = request.headers.get("authorization") ?? "";
  const provided = authHeader.startsWith("Bearer ")
    ? authHeader.slice("Bearer ".length)
    : url.searchParams.get("secret") ?? "";
  if (provided !== secret) {
    return NextResponse.json(
      { ok: false, code: "UNAUTHORIZED" },
      { status: 401 },
    );
  }

  const due = await listDueReminders(reminderToday());
  let sent = 0;
  let failed = 0;
  for (const row of due) {
    if (!row.target_date) continue;
    const result = await sendReminderEmail({
      to: row.email,
      countryCode: row.country_code,
      targetDate: row.target_date,
      leadDays: row.lead_days,
      unsubToken: row.unsub_token,
      language: "en",
    });
    if (result.ok) {
      await markReminded(row.id);
      sent++;
    } else {
      failed++;
    }
  }

  return NextResponse.json({ ok: true, sent, failed, pending: due.length });
}