import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

import { clientIp, rateLimit, readJson } from "@/lib/http-security";

const IP_LIMIT = 60;
const IP_WINDOW_MS = 60 * 60 * 1000;

export async function POST(request: Request) {
  const ip = clientIp(request);
  if (ip && !rateLimit(`telemetry:${ip}`, IP_LIMIT, IP_WINDOW_MS)) {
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
  const message =
    typeof body.message === "string" ? body.message.slice(0, 1000) : "";
  if (!message) {
    return NextResponse.json(
      { ok: false, code: "INVALID_MESSAGE" },
      { status: 400 },
    );
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    return NextResponse.json({ ok: true });
  }
  const admin = createClient(url, serviceKey);
  const { error } = await admin.from("client_errors").insert({
    message,
    source: typeof body.source === "string" ? body.source : null,
    stack: typeof body.stack === "string" ? body.stack : null,
    url: typeof body.url === "string" ? body.url : null,
    user_agent:
      request.headers.get("user-agent")?.slice(0, 500) ?? null,
  });
  if (error) {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}