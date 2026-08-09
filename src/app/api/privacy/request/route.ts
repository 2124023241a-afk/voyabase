import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const REQUEST_TYPES = new Set([
  "access",
  "rectification",
  "erasure",
  "restriction",
  "portability",
  "objection",
  "ccpa-delete",
  "other",
]);

const recentRequests = new Map<string, { count: number; start: number }>();

function looksLikePlaceholder(value: string): boolean {
  return (
    value.includes("[your-domain]") ||
    value.includes("example.com") ||
    value.includes("nomad-os.app")
  );
}

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const current = recentRequests.get(ip) || { count: 0, start: now };
  if (now - current.start > 60_000) {
    current.count = 0;
    current.start = now;
  }
  current.count += 1;
  recentRequests.set(ip, current);
  if (recentRequests.size > 10_000) {
    for (const [key, value] of recentRequests) {
      if (now - value.start > 60_000) recentRequests.delete(key);
    }
  }
  return current.count > 5;
}

export async function POST(request: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    return NextResponse.json({ ok: false }, { status: 503 });
  }

  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown";
  if (isRateLimited(ip)) {
    return NextResponse.json(
      { ok: false, code: "RATE_LIMITED" },
      { status: 429 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, code: "INVALID_BODY" },
      { status: 400 },
    );
  }

  const { email, requestType, details } = (body || {}) as {
    email?: string;
    requestType?: string;
    details?: string;
  };
  if (
    typeof email !== "string" ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    typeof requestType !== "string" ||
    !REQUEST_TYPES.has(requestType) ||
    (typeof details !== "string" && details !== undefined) ||
    (typeof details === "string" && details.length > 5000)
  ) {
    return NextResponse.json(
      { ok: false, code: "INVALID_INPUT" },
      { status: 400 },
    );
  }

  const admin = createClient(url, serviceKey);
  const { data, error } = await admin
    .from("privacy_requests")
    .insert({
      email: email.toLowerCase(),
      request_type: requestType,
      details: details?.trim() || null,
    })
    .select("id")
    .single();
  if (error || !data) {
    return NextResponse.json({ ok: false }, { status: 500 });
  }

  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  const notifyTo = process.env.PRIVACY_REQUESTS_NOTIFY_EMAIL;
  if (apiKey && from && notifyTo && !looksLikePlaceholder(from)) {
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: notifyTo,
        subject: `Nomad OS privacy request ${data.id}`,
        text: [
          `Reference: ${data.id}`,
          `Email: ${email}`,
          `Type: ${requestType}`,
          `Details: ${details?.trim() || "none"}`,
        ].join("\n"),
      }),
    }).catch(() => {
      // The request is already recorded; notification must not block it.
    });
  }

  return NextResponse.json({ ok: true, reference: data.id });
}
