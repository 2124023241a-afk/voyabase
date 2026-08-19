import { NextResponse } from "next/server";

import { clientIp, rateLimit } from "@/lib/http-security";
import {
  teamAdminClient,
  teamMemberFromRow,
  type TeamMemberRow,
} from "@/lib/team-admin";

const IP_LIMIT = 60;
const IP_WINDOW_MS = 10 * 60 * 1000;

interface RouteContext {
  params: Promise<{ token: string }>;
}

export async function GET(request: Request, { params }: RouteContext) {
  const ip = clientIp(request);
  if (ip && !rateLimit(`availability:${ip}`, IP_LIMIT, IP_WINDOW_MS)) {
    return NextResponse.json(
      { ok: false, code: "RATE_LIMITED" },
      { status: 429 },
    );
  }

  const admin = teamAdminClient();
  if (!admin) {
    return NextResponse.json(
      { ok: false, code: "NOT_CONFIGURED" },
      { status: 503 },
    );
  }

  const { token } = await params;
  const { data, error } = await admin
    .from("organization_members")
    .select("*")
    .eq("share_token", token)
    .eq("status", "active")
    .maybeSingle();
  if (error || !data) {
    return NextResponse.json(
      { ok: false, code: "NOT_FOUND" },
      { status: 404 },
    );
  }

  const member = teamMemberFromRow(data as TeamMemberRow);
  return NextResponse.json(
    {
      ok: true,
      profile: {
        id: member.id,
        name: member.name,
        timezone: member.timezone,
        region: member.region,
        workingDays: member.workingDays,
        workingHoursStart: member.workingHoursStart,
        workingHoursEnd: member.workingHoursEnd,
      },
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
