import { NextResponse } from "next/server";

import { getAuthedUser } from "@/lib/server-auth";
import {
  requireOrganizationOwner,
  teamAdminClient,
  type TeamInviteRow,
} from "@/lib/team-admin";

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
  const org = await requireOrganizationOwner(
    admin,
    inviteRow.organization_id,
    user.id,
  );
  if (!org) {
    return NextResponse.json(
      { ok: false, code: "FORBIDDEN" },
      { status: 403 },
    );
  }

  const { error } = await admin
    .from("organization_invites")
    .update({ status: "revoked" })
    .eq("id", inviteRow.id);
  if (error) {
    return NextResponse.json(
      { ok: false, code: "REVOKE_FAILED" },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: true, code: "INVITE_REVOKED" });
}
