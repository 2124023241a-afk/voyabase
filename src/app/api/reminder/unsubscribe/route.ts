import { NextResponse } from "next/server";

import { unsubscribeReminder } from "@/lib/reminders";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const token = url.searchParams.get("token") ?? "";
  const unsubscribed = await unsubscribeReminder(token);
  return new NextResponse(
    unsubscribed
      ? "You're unsubscribed from Voyabase deadline reminders."
      : "We could not find that reminder.",
    {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
      },
    },
  );
}