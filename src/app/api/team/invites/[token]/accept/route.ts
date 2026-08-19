import { NextResponse } from "next/server";

import { readJson } from "@/lib/http-security";
import { getAuthedUser } from "@/lib/server-auth";
import {
  teamAdminClient,
  teamMemberFromRow,
  type TeamInviteRow,
  type TeamMemberRow,
} from "@/lib/team-admin";
import {
  isInviteAcceptable,
  normalizeSharedFields,
} from "@/lib/team-invites";

interface RouteContext {
  params: Promise<{ token: string }>;
}

export async function POST(request: Request, { params }: RouteContext) {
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
  const { token } = await params;
  const { data: invite } = await admin
    .from("organization_invites")
    .select("*")
    .eq("token", token)
    .maybeSingle();
  if (!invite) {
    return NextResponse.json(
      { ok: false, code: "INVITE_NOT_FOUND" },
      { status: 404 },
    );
  }
  const inviteRow = invite as TeamInviteRow;
  if (!isInviteAcceptable(inviteRow.status, inviteRow.expires_at)) {
    return NextResponse.json(
      { ok: false, code: "INVITE_EXPIRED" },
      { status: 410 },
    );
  }
  if (
    (user.email ?? "").toLowerCase() !== inviteRow.email.toLowerCase()
  ) {
    return NextResponse.json(
      { ok: false, code: "EMAIL_MISMATCH" },
      { status: 403 },
    );
  }

  const body = (await readJson(request)) as {
    sharedFields?: unknown;
    name?: string;
  } | null;
  if (!body) {
    return NextResponse.json(
      { ok: false, code: "INVALID_BODY" },
      { status: 400 },
    );
  }
  const sharedFields = normalizeSharedFields(body.sharedFields);

  const { error: inviteUpdateError } = await admin
    .from("organization_invites")
    .update({ status: "accepted" })
    .eq("id", inviteRow.id);
  if (inviteUpdateError) {
    return NextResponse.json(
      { ok: false, code: "INVITE_UPDATE_FAILED" },
      { status: 500 },
    );
  }

  const { data: existing } = await admin
    .from("organization_members")
    .select("*")
    .eq("organization_id", inviteRow.organization_id)
    .eq("email", inviteRow.email)
    .maybeSingle();
  const memberFields = {
    user_id: user.id,
    name: (body.name?.trim() || inviteRow.email.split("@")[0]).slice(0, 120),
    status: "active",
    shared_fields: sharedFields,
  };
  let member: TeamMemberRow;
  if (existing) {
    const { data, error } = await admin
      .from("organization_members")
      .update(memberFields)
      .eq("id", (existing as TeamMemberRow).id)
      .select("*")
      .single();
    if (error || !data) {
      return NextResponse.json(
        { ok: false, code: "MEMBER_UPDATE_FAILED" },
        { status: 500 },
      );
    }
    member = data as TeamMemberRow;
  } else {
    const { data, error } = await admin
      .from("organization_members")
      .insert({
        organization_id: inviteRow.organization_id,
        email: inviteRow.email,
        ...memberFields,
        role: "member",
        timezone: "UTC",
        region: "global",
        working_days: [1, 2, 3, 4, 5],
        working_hours_start: "09:00",
        working_hours_end: "18:00",
      })
      .select("*")
      .single();
    if (error || !data) {
      return NextResponse.json(
        { ok: false, code: "MEMBER_CREATE_FAILED" },
        { status: 500 },
      );
    }
    member = data as TeamMemberRow;
  }

  return NextResponse.json({
    ok: true,
    membership: teamMemberFromRow(member),
  });
}
