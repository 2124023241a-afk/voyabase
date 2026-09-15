import { NextResponse } from "next/server";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { buildComplianceCalendar } from "@/lib/compliance-calendar";
import { todayInTimezone } from "@/lib/stay-utils";
import type { Nationality, Region, Stay } from "@/lib/types";
import {
  sendPushNotification,
  webPushConfig,
  type PushSubscriptionData,
} from "@/lib/web-push";

interface PushSubscriptionRow {
  id: string;
  endpoint: string;
  keys: unknown;
  user_id: string | null;
}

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
  if (!webPushConfig()) {
    return NextResponse.json(
      { ok: false, code: "PUSH_NOT_CONFIGURED" },
      { status: 501 },
    );
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) {
    return NextResponse.json(
      { ok: false, code: "PUSH_NOT_CONFIGURED" },
      { status: 501 },
    );
  }
  const admin = createClient(supabaseUrl, serviceKey);

  const { data: subscriptions } = await admin
    .from("push_subscriptions")
    .select("*")
    .not("user_id", "is", null);
  const rows = (subscriptions ?? []) as PushSubscriptionRow[];

  const today = todayInTimezone("UTC");
  let sent = 0;
  let failed = 0;
  let skipped = 0;

  for (const row of rows) {
    const state = await loadUserState(admin, row.user_id as string);
    if (!state) {
      skipped += 1;
      continue;
    }
    const events = buildComplianceCalendar(
      (state.stays ?? []) as unknown as Stay[],
      (state.settings?.region ?? "global") as Region,
      today,
      state.settings?.nationality as Nationality | undefined,
    );
    const urgent = events.find((event) => event.daysAway <= 30);
    if (!urgent) {
      skipped += 1;
      continue;
    }
    const ok = await sendPushNotification(
      {
        endpoint: row.endpoint,
        keys: row.keys as PushSubscriptionData["keys"],
      },
      {
        title: "Voyabase · Compliance reminder",
        body: `${urgent.countryName}: ${urgent.daysAway} days (${urgent.date})`,
        url: "/calendar",
      },
    );
    if (ok) {
      await admin
        .from("push_subscriptions")
        .update({ last_pushed_at: new Date().toISOString() })
        .eq("id", row.id);
      sent += 1;
    } else {
      failed += 1;
    }
  }

  return NextResponse.json({ ok: true, sent, failed, skipped });
}

async function loadUserState(
  admin: SupabaseClient,
  userId: string,
): Promise<{
  stays?: Array<Record<string, never>>;
  settings?: { region?: string; nationality?: string };
} | null> {
  const { data, error } = await admin
    .from("user_state")
    .select("state")
    .eq("user_id", userId)
    .maybeSingle();
  if (error || !data) return null;
  const state = data.state as {
    stays?: Array<Record<string, never>>;
    settings?: { region?: string };
  };
  return state;
}