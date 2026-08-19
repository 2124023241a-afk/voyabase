import { NextResponse } from "next/server";

import {
  teamAdminClient,
  teamMemberFromRow,
  type TeamMemberRow,
} from "@/lib/team-admin";

interface RouteContext {
  params: Promise<{ token: string }>;
}

export async function GET(request: Request, { params }: RouteContext) {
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
  return NextResponse.json({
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
  });
}
