import { describe, expect, it } from "vitest";

import {
  organizationFromRow,
  teamMemberFromRow,
  type TeamMemberRow,
  type TeamOrgRow,
} from "./team-admin";

const orgRow: TeamOrgRow = {
  id: "org-1",
  name: "Remote Co",
  owner_id: "user-1",
  billing_plan: "employer",
  monthly_price_per_seat: 19,
  created_at: "2026-08-10T00:00:00.000Z",
  updated_at: "2026-08-10T00:00:00.000Z",
};

const memberRow: TeamMemberRow = {
  id: "member-1",
  organization_id: "org-1",
  user_id: "user-2",
  email: "aiko@example.com",
  name: "Aiko",
  role: "member",
  status: "active",
  shared_fields: ["timezone", "tax"],
  timezone: "Asia/Tokyo",
  region: "jp",
  working_days: [1, 2, 3, 4, 5],
  working_hours_start: "09:00",
  working_hours_end: "18:00",
  created_at: "2026-08-10T00:00:00.000Z",
  updated_at: "2026-08-10T00:00:00.000Z",
};

describe("team-admin mapping", () => {
  it("maps organization rows to frontend organization objects", () => {
    expect(organizationFromRow(orgRow, "owner@example.com")).toEqual({
      id: "org-1",
      name: "Remote Co",
      ownerEmail: "owner@example.com",
      billingPlan: "employer",
      monthlyPricePerSeat: 19,
      createdAt: "2026-08-10T00:00:00.000Z",
      updatedAt: "2026-08-10T00:00:00.000Z",
    });
  });

  it("maps member rows with shared fields and working schedule", () => {
    const member = teamMemberFromRow(memberRow);
    expect(member.organizationId).toBe("org-1");
    expect(member.consent?.sharedFields).toEqual(["timezone", "tax"]);
    expect(member.workingDays).toEqual([1, 2, 3, 4, 5]);
    expect(member.region).toBe("jp");
    expect(member.stays).toEqual([]);
  });
});
