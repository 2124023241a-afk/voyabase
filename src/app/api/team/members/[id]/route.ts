import { NextResponse } from "next/server";

import { getAuthedUser } from "@/lib/server-auth";
import {
  teamAdminClient,
  type TeamMemberRow,
} from "@/lib/team-admin";

interface RouteContext {
  params: Promise<{ id: string }>;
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
  const { data: member } = await admin
    .from("organization_members")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (!member) {
    return NextResponse.json(
      { ok: false, code: "NOT_FOUND" },
      { status: 404 },
    );
  }
  const memberRow = member as TeamMemberRow;
  if (memberRow.role === "owner") {
    return NextResponse.json(
      { ok: false, code: "OWNER_CANNOT_LEAVE" },
      { status: 400 },
    );
  }

  const isSelf = memberRow.user_id === user.id;
  const { data: org } = isSelf
    ? { data: null }
    : await admin
        .from("organizations")
        .select("id")
        .eq("id", memberRow.organization_id)
        .eq("owner_id", user.id)
        .maybeSingle();
  if (!isSelf && !org) {
    return NextResponse.json(
      { ok: false, code: "FORBIDDEN" },
      { status: 403 },
    );
  }

  const { error } = await admin
    .from("organization_members")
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
