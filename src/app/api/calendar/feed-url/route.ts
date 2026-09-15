import { NextResponse } from "next/server";

import {
  calendarFeedUrl,
  signCalendarToken,
  webcalUrl,
} from "@/lib/calendar-feed";
import { getAuthedUser } from "@/lib/server-auth";

export async function GET(request: Request) {
  const secret = process.env.CALENDAR_FEED_SECRET;
  if (!secret) {
    return NextResponse.json(
      { ok: false, code: "CALENDAR_NOT_CONFIGURED" },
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

  const token = signCalendarToken(user.id, secret);
  const base = process.env.NEXT_PUBLIC_APP_URL ?? new URL(request.url).origin;
  return NextResponse.json({
    ok: true,
    url: calendarFeedUrl(base, token),
    webcalUrl: webcalUrl(base, token),
  });
}