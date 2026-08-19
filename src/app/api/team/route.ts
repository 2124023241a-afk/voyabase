import { NextResponse } from "next/server";

import { getAuthedUser } from "@/lib/server-auth";
import {
  organizationFromRow,
  teamAdminClient,
  teamMemberFromRow,
  type TeamMemberRow,
  type TeamOrgRow,
} from "@/lib/team-admin";

export async function GET(request: Request) {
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

  const { data: memberships } = await admin
    .from("organization_members")
    .select("*")
    .eq("user_id", user.id);
  const memberRows = (memberships ?? []) as TeamMemberRow[];
  const memberOrgIds = memberRows.map((row) => row.organization_id);
  const { data: ownedOrgs } = await admin
    .from("organizations")
    .select("*")
    .eq("owner_id", user.id);
  const { data: joinedOrgs } =
    memberOrgIds.length > 0
      ? await admin.from("organizations").select("*").in("id", memberOrgIds)
      : { data: [] };
  const orgRows = [
    ...(ownedOrgs ?? []),
    ...(joinedOrgs ?? []),
  ] as TeamOrgRow[];
  const orgIds = [...new Set(orgRows.map((org) => org.id))];
  const { data: ownerRows } =
    orgIds.length > 0
      ? await admin
          .from("organization_members")
          .select("organization_id, email")
          .in("organization_id", orgIds)
          .eq("role", "owner")
      : { data: [] };
  const ownerEmailByOrg = new Map(
    (ownerRows ?? []).map((row) => [
      row.organization_id as string,
      row.email as string,
    ]),
  );
  const orgs = orgRows
    .filter(
      (org, index) =>
        orgRows.findIndex((item) => item.id === org.id) === index,
    )
    .map((org) => organizationFromRow(org, ownerEmailByOrg.get(org.id) ?? ""));

  return NextResponse.json({
    ok: true,
    organizations: orgs,
    memberships: memberRows.map(teamMemberFromRow),
  });
}
