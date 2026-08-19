import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import type {
  Organization,
  Region,
  ShareConsent,
  SharedField,
  TeamMember,
  TeamMemberRole,
  TeamMemberStatus,
} from "./types";

export interface TeamOrgRow {
  id: string;
  name: string;
  owner_id: string;
  billing_plan: "free" | "pro" | "employer";
  monthly_price_per_seat: number;
  created_at?: string;
  updated_at?: string;
}

export interface TeamMemberRow {
  id: string;
  organization_id: string;
  user_id?: string;
  email: string;
  name: string;
  share_token?: string | null;
  role: TeamMemberRole;
  status: TeamMemberStatus;
  shared_fields: unknown;
  timezone: string;
  region: string;
  working_days: unknown;
  working_hours_start: string;
  working_hours_end: string;
  created_at?: string;
  updated_at?: string;
}

export interface TeamInviteRow {
  id: string;
  organization_id: string;
  email: string;
  token: string;
  status: "pending" | "accepted" | "revoked";
  expires_at: string;
  created_at?: string;
}

export function teamAdminClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey);
}

function parseStringArray(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.filter(
      (item): item is string => typeof item === "string",
    );
  }
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value) as unknown;
      return parseStringArray(parsed);
    } catch {
      return [];
    }
  }
  return [];
}

function parseNumberArray(value: unknown): number[] {
  return parseStringArray(
    Array.isArray(value)
      ? value.map((item) => String(item))
      : value,
  )
    .map(Number)
    .filter((item) => Number.isFinite(item))
    .filter((item) => item >= 0 && item <= 6);
}

const REGIONS: Region[] = ["global", "us", "eu", "jp"];

function parseRegion(value: unknown): Region {
  return typeof value === "string" && REGIONS.includes(value as Region)
    ? (value as Region)
    : "global";
}

function parseSharedFields(value: unknown): SharedField[] {
  const allowed: SharedField[] = [
    "timezone",
    "region",
    "stays",
    "visa",
    "tax",
    "availability",
  ];
  return parseStringArray(value).filter(
    (item): item is SharedField =>
      allowed.includes(item as SharedField),
  );
}

export function organizationFromRow(
  row: TeamOrgRow,
  ownerEmail = "",
): Organization {
  return {
    id: row.id,
    name: row.name,
    ownerEmail,
    billingPlan: row.billing_plan === "employer" ? "employer" : "demo",
    monthlyPricePerSeat: row.monthly_price_per_seat,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function teamMemberFromRow(row: TeamMemberRow): TeamMember {
  const sharedFields = parseSharedFields(row.shared_fields);
  const consent: ShareConsent = {
    sharedFields,
    updatedAt: row.updated_at ?? new Date().toISOString(),
  };
  return {
    id: row.id,
    organizationId: row.organization_id,
    userId: row.user_id,
    name: row.name || row.email,
    email: row.email,
    shareToken: row.share_token || undefined,
    role: row.role,
    status: row.status,
    timezone: row.timezone || "UTC",
    region: parseRegion(row.region),
    workingDays: parseNumberArray(row.working_days),
    workingHoursStart: row.working_hours_start || "09:00",
    workingHoursEnd: row.working_hours_end || "18:00",
    stays: [],
    consent,
    updatedAt: row.updated_at,
  };
}

export async function requireOrganizationOwner(
  admin: SupabaseClient,
  organizationId: string,
  userId: string,
): Promise<TeamOrgRow | null> {
  const { data, error } = await admin
    .from("organizations")
    .select("*")
    .eq("id", organizationId)
    .eq("owner_id", userId)
    .maybeSingle();
  if (error || !data) return null;
  return data as TeamOrgRow;
}

export async function requireMemberOwnership(
  admin: SupabaseClient,
  memberId: string,
  userId: string,
): Promise<TeamMemberRow | null> {
  const { data, error } = await admin
    .from("organization_members")
    .select("*")
    .eq("id", memberId)
    .eq("user_id", userId)
    .maybeSingle();
  if (error || !data) return null;
  return data as TeamMemberRow;
}
