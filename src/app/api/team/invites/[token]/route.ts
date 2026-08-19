import { NextResponse } from "next/server";

import { getAuthedUser } from "@/lib/server-auth";
import {
  teamAdminClient,
  type TeamInviteRow,
  type TeamOrgRow,
} from "@/lib/team-admin";
import { isInviteAcceptable } from "@/lib/team-invites";

interface RouteContext {
  params: Promise<{ token: string }>;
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

  const { data: org } = await admin
    .from("organizations")
    .select("*")
    .eq("id", inviteRow.organization_id)
    .maybeSingle();
  if (!org) {
    return NextResponse.json(
      { ok: false, code: "ORGANIZATION_NOT_FOUND" },
      { status: 404 },
    );
  }
  const orgRow = org as TeamOrgRow;
  let ownerEmail = "";
  try {
    const { data: owner } = await admin.auth.admin.getUserById(
      orgRow.owner_id,
    );
    ownerEmail = owner.user?.email ?? "";
  } catch {
    ownerEmail = "";
  }

  return NextResponse.json({
    ok: true,
    organization: {
      id: orgRow.id,
      name: orgRow.name,
      ownerEmail,
    },
    invite: {
      email:
        inviteRow.email.toLowerCase() === (user.email ?? "").toLowerCase()
          ? inviteRow.email
          : "",
      expiresAt: inviteRow.expires_at,
    },
  });
}
