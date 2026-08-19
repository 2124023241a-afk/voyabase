import { NextResponse } from "next/server";

import { readJson } from "@/lib/http-security";
import { getAuthedUser } from "@/lib/server-auth";
import {
  organizationFromRow,
  teamAdminClient,
  type TeamOrgRow,
} from "@/lib/team-admin";
import { EMAIL_PATTERN } from "@/lib/team-invites";

export async function POST(request: Request) {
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

  const body = (await readJson(request)) as {
    name?: string;
    email?: string;
  } | null;
  if (!body) {
    return NextResponse.json(
      { ok: false, code: "INVALID_BODY" },
      { status: 400 },
    );
  }
  const name = body.name?.trim();
  if (!name || name.length > 120) {
    return NextResponse.json(
      { ok: false, code: "INVALID_NAME" },
      { status: 400 },
    );
  }
  if (body.email && !EMAIL_PATTERN.test(body.email.trim())) {
    return NextResponse.json(
      { ok: false, code: "INVALID_EMAIL" },
      { status: 400 },
    );
  }

  const { data, error } = await admin
    .from("organizations")
    .insert({
      name,
      owner_id: user.id,
      billing_plan: "free",
      monthly_price_per_seat: 19,
    })
    .select("*")
    .single();
  if (error || !data) {
    return NextResponse.json(
      { ok: false, code: "CREATE_FAILED" },
      { status: 500 },
    );
  }

  const ownerEmail = body.email?.trim() || user.email || "";
  const { error: memberError } = await admin
    .from("organization_members")
    .insert({
      organization_id: (data as TeamOrgRow).id,
      user_id: user.id,
      email: ownerEmail,
      name: name,
      role: "owner",
      status: "active",
      shared_fields: ["timezone", "region"],
    });
  if (memberError) {
    return NextResponse.json(
      { ok: false, code: "MEMBER_CREATE_FAILED" },
      { status: 500 },
    );
  }

  return NextResponse.json({
    ok: true,
    organization: organizationFromRow(data as TeamOrgRow, ownerEmail),
  });
}
