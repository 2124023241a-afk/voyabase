import { NextResponse } from "next/server";

import { readJson } from "@/lib/http-security";
import { getAuthedUser } from "@/lib/server-auth";
import {
  requireOrganizationOwner,
  teamAdminClient,
  type TeamMemberRow,
} from "@/lib/team-admin";
import {
  createInviteToken,
  EMAIL_PATTERN,
  inviteExpiry,
  isValidWorkingHours,
  normalizeRegion,
  normalizeWorkingDays,
} from "@/lib/team-invites";
import type { Region } from "@/lib/types";

const INVITE_RATE_LIMIT = 20;
const INVITE_WINDOW_MS = 60 * 60 * 1000;
const inviteAttempts = new Map<string, number[]>();

function allowInvite(key: string): boolean {
  const now = Date.now();
  const recent = (inviteAttempts.get(key) ?? []).filter(
    (timestamp) => now - timestamp < INVITE_WINDOW_MS,
  );
  if (recent.length >= INVITE_RATE_LIMIT) return false;
  recent.push(now);
  inviteAttempts.set(key, recent);
  return true;
}

interface RouteContext {
  params: Promise<{ id: string }>;
}

function looksLikePlaceholder(value: string): boolean {
  return (
    value.includes("[your-domain]") ||
    value.includes("example.com") ||
    value.includes("voyabase.app")
  );
}

async function sendInviteEmail(
  email: string,
  inviteUrl: string,
  organizationName: string,
): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from || looksLikePlaceholder(from)) return;
  try {
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: email,
        subject: `Join ${organizationName} on Voyabase`,
        text: `You have been invited to ${organizationName}.\n\nOpen this link to choose what to share: ${inviteUrl}`,
      }),
    });
  } catch {
    // Invite creation succeeds even when email delivery is unavailable.
  }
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
  const org = await requireOrganizationOwner(admin, id, user.id);
  if (!org) {
    return NextResponse.json(
      { ok: false, code: "FORBIDDEN" },
      { status: 403 },
    );
  }
  if (!allowInvite(`${user.id}:${id}`)) {
    return NextResponse.json(
      { ok: false, code: "INVITE_RATE_LIMITED" },
      { status: 429 },
    );
  }

  const body = (await readJson(request)) as {
    email?: string;
    name?: string;
    timezone?: string;
    region?: Region;
    workingDays?: number[];
    workingHoursStart?: string;
    workingHoursEnd?: string;
  } | null;
  if (!body) {
    return NextResponse.json(
      { ok: false, code: "INVALID_BODY" },
      { status: 400 },
    );
  }
  const email = body.email?.trim().toLowerCase();
  if (!email || !EMAIL_PATTERN.test(email)) {
    return NextResponse.json(
      { ok: false, code: "INVALID_EMAIL" },
      { status: 400 },
    );
  }
  if (body.name && body.name.trim().length > 120) {
    return NextResponse.json(
      { ok: false, code: "INVALID_NAME" },
      { status: 400 },
    );
  }
  if (
    (body.timezone && body.timezone.trim().length > 100) ||
    !isValidWorkingHours(body.workingHoursStart ?? "09:00") ||
    !isValidWorkingHours(body.workingHoursEnd ?? "18:00")
  ) {
    return NextResponse.json(
      { ok: false, code: "INVALID_SCHEDULE" },
      { status: 400 },
    );
  }

  const token = createInviteToken();
  const expiresAt = inviteExpiry();
  const { error: inviteError } = await admin
    .from("organization_invites")
    .insert({
      organization_id: id,
      email,
      token,
      status: "pending",
      expires_at: expiresAt,
    });
  if (inviteError) {
    return NextResponse.json(
      { ok: false, code: "INVITE_CREATE_FAILED" },
      { status: 500 },
    );
  }

  const timezone = body.timezone?.trim() || "UTC";
  const region = normalizeRegion(body.region);
  const workingDays = normalizeWorkingDays(body.workingDays);
  const workingHoursStart = body.workingHoursStart || "09:00";
  const workingHoursEnd = body.workingHoursEnd || "18:00";

  const { data: existing } = await admin
    .from("organization_members")
    .select("*")
    .eq("organization_id", id)
    .eq("email", email)
    .maybeSingle();
  const memberFields = {
    organization_id: id,
    email,
    name: body.name?.trim() || email.split("@")[0],
    role: "member",
    status: "invited",
    shared_fields: [],
    timezone,
    region,
    working_days: workingDays,
    working_hours_start: workingHoursStart,
    working_hours_end: workingHoursEnd,
  };
  if (existing) {
    const { error: updateError } = await admin
      .from("organization_members")
      .update(memberFields)
      .eq("id", (existing as TeamMemberRow).id);
    if (updateError) {
      return NextResponse.json(
        { ok: false, code: "MEMBER_UPDATE_FAILED" },
        { status: 500 },
      );
    }
  } else {
    const { error: insertError } = await admin
      .from("organization_members")
      .insert(memberFields);
    if (insertError) {
      return NextResponse.json(
        { ok: false, code: "MEMBER_CREATE_FAILED" },
        { status: 500 },
      );
    }
  }

  const origin =
    process.env.NEXT_PUBLIC_APP_URL ?? new URL(request.url).origin;
  const inviteUrl = `${origin}/invite/${encodeURIComponent(token)}`;
  void sendInviteEmail(email, inviteUrl, org.name);
  return NextResponse.json({
    ok: true,
    inviteUrl,
    expiresAt,
  });
}
