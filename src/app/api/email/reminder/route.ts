import { NextResponse } from "next/server";

import { readJson } from "@/lib/http-security";
import { getAuthedUser } from "@/lib/server-auth";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RATE_LIMIT = 5;
const RATE_WINDOW_MS = 60 * 60 * 1000;
const MAX_SUBJECT_LENGTH = 200;
const MAX_TEXT_LENGTH = 10_000;

const emailAttempts = new Map<string, number[]>();

function looksLikePlaceholder(value: string): boolean {
  return (
    value.includes("[your-domain]") ||
    value.includes("example.com") ||
    value.includes("voyabase.app")
  );
}

function allowEmail(key: string): boolean {
  const now = Date.now();
  const recent = (emailAttempts.get(key) ?? []).filter(
    (timestamp) => now - timestamp < RATE_WINDOW_MS,
  );
  if (recent.length >= RATE_LIMIT) return false;
  recent.push(now);
  emailAttempts.set(key, recent);
  return true;
}

export async function POST(request: Request) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { ok: false, code: "EMAIL_NOT_CONFIGURED" },
      { status: 501 },
    );
  }
  const from = process.env.EMAIL_FROM;
  if (!from || looksLikePlaceholder(from)) {
    return NextResponse.json(
      { ok: false, code: "EMAIL_FROM_NOT_CONFIGURED" },
      { status: 501 },
    );
  }

  const user = await getAuthedUser(request);
  if (!user) {
    return NextResponse.json(
      { ok: false, code: "UNAUTHORIZED" },
      { status: 401 },
    );
  }

  if (!allowEmail(user.id)) {
    return NextResponse.json(
      { ok: false, code: "RATE_LIMITED" },
      { status: 429 },
    );
  }

  const body = (await readJson(request)) as {
    subject?: string;
    text?: string;
  } | null;
  if (!body) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  const to = (user.email ?? "").trim().toLowerCase();
  if (
    !to ||
    !EMAIL_PATTERN.test(to) ||
    !body.subject ||
    !body.text ||
    body.subject.length > MAX_SUBJECT_LENGTH ||
    body.text.length > MAX_TEXT_LENGTH
  ) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to,
      subject: body.subject,
      text: body.text,
    }),
  });

  if (!response.ok) {
    return NextResponse.json(
      { ok: false, code: "EMAIL_SEND_FAILED" },
      { status: 502 },
    );
  }

  return NextResponse.json({ ok: true });
}
