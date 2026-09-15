import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

import { verifyCalendarToken } from "@/lib/calendar-feed";
import { buildComplianceCalendar } from "@/lib/compliance-calendar";
import { formatDate } from "@/lib/format";
import { messages } from "@/lib/i18n";
import { buildIcs, type IcsEventInput } from "@/lib/ics";
import { countryName } from "@/lib/localize";
import { todayInTimezone } from "@/lib/stay-utils";
import type { Language, Nationality, Region, Stay } from "@/lib/types";

export async function GET(request: Request) {
  const secret = process.env.CALENDAR_FEED_SECRET;
  if (!secret) {
    return NextResponse.json(
      { ok: false, code: "CALENDAR_NOT_CONFIGURED" },
      { status: 501 },
    );
  }

  const token = new URL(request.url).searchParams.get("token") ?? "";
  const userId = verifyCalendarToken(token, secret);
  if (!userId) {
    return NextResponse.json(
      { ok: false, code: "UNAUTHORIZED" },
      { status: 401 },
    );
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    return NextResponse.json(
      { ok: false, code: "CALENDAR_NOT_CONFIGURED" },
      { status: 501 },
    );
  }
  const admin = createClient(url, serviceKey);
  const { data, error } = await admin
    .from("user_state")
    .select("state")
    .eq("user_id", userId)
    .maybeSingle();
  if (error || !data) {
    return NextResponse.json(
      { ok: false, code: "NOT_FOUND" },
      { status: 404 },
    );
  }

  const state = data.state as {
    stays?: Stay[];
    settings?: {
      region?: Region;
      language?: Language;
      displayTimezone?: string;
      nationality?: Nationality;
    };
  };
  const language: Language =
    state.settings?.language === "zh" || state.settings?.language === "ja"
      ? state.settings.language
      : "en";
  const ui = messages(language);
  const today = todayInTimezone(state.settings?.displayTimezone ?? "UTC");

  const events = buildComplianceCalendar(
    state.stays ?? [],
    state.settings?.region ?? "global",
    today,
    state.settings?.nationality,
  );

  const origin = process.env.NEXT_PUBLIC_APP_URL ?? new URL(request.url).origin;
  const inputs: IcsEventInput[] = events.map((event) => {
    const kindLabel =
      event.kind === "visa"
        ? ui.complianceVisaExpiry
        : event.kind === "tax"
          ? ui.complianceTaxDeadline
          : ui.complianceResidencyTrigger;
    const location =
      event.kind === "tax" && !event.countryCode
        ? event.countryName
        : countryName(event.countryCode, language);
    const href =
      event.kind === "visa"
        ? "/itinerary"
        : event.kind === "residency"
          ? "/"
          : "/calendar";
    return {
      id: event.id,
      date: event.date,
      title: `${kindLabel} · ${location}`,
      description:
        event.windowStart && event.windowEnd
          ? `${formatDate(event.windowStart, language)} - ${formatDate(
              event.windowEnd,
              language,
            )}`
          : undefined,
      url: `${origin}${href}`,
    };
  });

  return new NextResponse(buildIcs(inputs), {
    status: 200,
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'inline; filename="voyabase-compliance.ics"',
      "Cache-Control": "no-store",
    },
  });
}