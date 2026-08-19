import { NextResponse } from "next/server";

import { getAuthedUser } from "@/lib/server-auth";
import {
  organizationFromRow,
  teamAdminClient,
  teamMemberFromRow,
  type TeamMemberRow,
  type TeamOrgRow,
} from "@/lib/team-admin";

interface RouteContext {
  params: Promise<{ id: string }>;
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
  const { id } = await params;

  const { data: org } = await admin
    .from("organizations")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (!org) {
    return NextResponse.json(
      { ok: false, code: "NOT_FOUND" },
      { status: 404 },
    );
  }

  const isOwner = (org as TeamOrgRow).owner_id === user.id;
  const { data: membership } = await admin
    .from("organization_members")
    .select("*")
    .eq("organization_id", id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!isOwner && !membership) {
    return NextResponse.json(
      { ok: false, code: "FORBIDDEN" },
      { status: 403 },
    );
  }

  if (isOwner) {
    const { data: members } = await admin
      .from("organization_members")
      .select("*")
      .eq("organization_id", id);
    return NextResponse.json({
      ok: true,
      organization: organizationFromRow(org as TeamOrgRow, user.email),
      members: ((members ?? []) as TeamMemberRow[]).map(teamMemberFromRow),
    });
  }

  const { data: ownerRow } = await admin
    .from("organization_members")
    .select("email")
    .eq("organization_id", id)
    .eq("role", "owner")
    .maybeSingle();
  return NextResponse.json({
    ok: true,
    organization: organizationFromRow(
      org as TeamOrgRow,
      ownerRow?.email ?? "",
    ),
    members: [teamMemberFromRow(membership as TeamMemberRow)],
  });
}

export async function DELETE(request: Request, { params }: RouteContext) {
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
  const { id } = await params;
  const { data: org } = await admin
    .from("organizations")
    .select("id")
    .eq("id", id)
    .eq("owner_id", user.id)
    .maybeSingle();
  if (!org) {
    return NextResponse.json(
      { ok: false, code: "FORBIDDEN" },
      { status: 403 },
    );
  }
  const { error } = await admin
    .from("organizations")
    .delete()
    .eq("id", id);
  if (error) {
    return NextResponse.json(
      { ok: false, code: "DELETE_FAILED" },
      { status: 500 },
    );
  }
  return NextResponse.json({ ok: true });
}
