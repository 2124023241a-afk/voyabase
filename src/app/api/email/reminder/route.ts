import { NextResponse } from "next/server";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { ok: false, code: "EMAIL_NOT_CONFIGURED" },
      { status: 501 },
    );
  }

  const body = (await request.json()) as {
    to?: string;
    subject?: string;
    text?: string;
  };
  if (
    !body.to ||
    !EMAIL_PATTERN.test(body.to) ||
    !body.subject ||
    !body.text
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
      from: process.env.EMAIL_FROM ?? "Nomad OS <reminders@nomad-os.app>",
      to: body.to,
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
