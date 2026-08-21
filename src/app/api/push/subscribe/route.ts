import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

import { clientIp, rateLimit, readJson } from "@/lib/http-security";
import { getAuthedUser } from "@/lib/server-auth";
import { isValidPushSubscription } from "@/lib/web-push";

const IP_LIMIT = 30;
const IP_WINDOW_MS = 60 * 60 * 1000;

export async function POST(request: Request) {
  const ip = clientIp(request);
  if (ip && !rateLimit(`push:${ip}`, IP_LIMIT, IP_WINDOW_MS)) {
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
  const subscription = body.subscription;
  if (!isValidPushSubscription(subscription)) {
    return NextResponse.json(
      { ok: false, code: "INVALID_SUBSCRIPTION" },
      { status: 400 },
    );
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    return NextResponse.json(
      { ok: false, code: "PUSH_NOT_CONFIGURED" },
      { status: 501 },
    );
  }
  const admin = createClient(url, serviceKey);

  const user = await getAuthedUser(request);
  const userId = user?.id ?? null;

  const { error } = await admin
    .from("push_subscriptions")
    .upsert(
      {
        endpoint: subscription.endpoint,
        keys: {
          p256dh: subscription.keys.p256dh,
          auth: subscription.keys.auth,
        },
        user_id: userId,
      },
      { onConflict: "endpoint" },
    );
  if (error) {
    return NextResponse.json(
      { ok: false, code: "STORE_FAILED" },
      { status: 500 },
    );
  }
  return NextResponse.json({ ok: true });
}