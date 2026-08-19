import { NextResponse } from "next/server";

import { readJson } from "@/lib/http-security";
import { getAuthedUser } from "@/lib/server-auth";
import {
  requireMemberOwnership,
  teamAdminClient,
} from "@/lib/team-admin";
import { normalizeSharedFields } from "@/lib/team-invites";

interface RouteContext {
  params: Promise<{ id: string }>;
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
  const { id } = await params;
  const member = await requireMemberOwnership(admin, id, user.id);
  if (!member) {
    return NextResponse.json(
      { ok: false, code: "FORBIDDEN" },
      { status: 403 },
    );
  }

  const body = (await readJson(request)) as { sharedFields?: unknown } | null;
  if (!body) {
    return NextResponse.json(
      { ok: false, code: "INVALID_BODY" },
      { status: 400 },
    );
  }
  const sharedFields = normalizeSharedFields(body.sharedFields);
  const { error } = await admin
    .from("organization_members")
    .update({
      shared_fields: sharedFields,
      status: "active",
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);
  if (error) {
    return NextResponse.json(
      { ok: false, code: "CONSENT_UPDATE_FAILED" },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: true, sharedFields });
}
