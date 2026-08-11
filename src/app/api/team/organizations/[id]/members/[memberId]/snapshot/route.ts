import { NextResponse } from "next/server";

import { migrateState } from "@/lib/data-store/local";
import type { NomadState } from "@/lib/data-store/types";
import { getAuthedUser } from "@/lib/server-auth";
import {
  requireOrganizationOwner,
  teamAdminClient,
  teamMemberFromRow,
  type TeamMemberRow,
} from "@/lib/team-admin";
import { buildMemberSnapshot } from "@/lib/team-snapshot";

interface RouteContext {
  params: Promise<{ id: string; memberId: string }>;
}

export async function GET(request: Request, { params }: RouteContext) {
  const admin = teamAdminClient();
  if (!admin) {
    return NextResponse.json(
      { ok: false, code: "NOT_CONFIGURED" },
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
  const { id, memberId } = await params;
  const org = await requireOrganizationOwner(admin, id, user.id);
  if (!org) {
    return NextResponse.json(
      { ok: false, code: "FORBIDDEN" },
      { status: 403 },
    );
  }

  const { data: member } = await admin
    .from("organization_members")
    .select("*")
    .eq("id", memberId)
    .eq("organization_id", id)
    .maybeSingle();
  if (!member) {
    return NextResponse.json(
      { ok: false, code: "NOT_FOUND" },
      { status: 404 },
    );
  }
  const memberRow = member as TeamMemberRow;
  if (memberRow.status !== "active" || !memberRow.user_id) {
    return NextResponse.json(
      { ok: false, code: "MEMBER_NOT_ACTIVE" },
      { status: 409 },
    );
  }

  const { data: userState } = await admin
    .from("user_state")
    .select("state")
    .eq("user_id", memberRow.user_id)
    .maybeSingle();
  if (!userState?.state) {
    return NextResponse.json(
      { ok: false, code: "NO_SHARED_STATE" },
      { status: 422 },
    );
  }
  const state = migrateState(userState.state as NomadState);
  const snapshot = buildMemberSnapshot({
    member: teamMemberFromRow(memberRow),
    stays: state.stays,
    region: state.settings.region,
    timezone: state.settings.displayTimezone,
    now: new Date(),
  });

  return NextResponse.json({ ok: true, snapshot });
}
