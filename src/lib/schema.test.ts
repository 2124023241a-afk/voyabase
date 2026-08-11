import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

const schema = readFileSync(
  path.resolve("supabase/schema.sql"),
  "utf8",
);

describe("Supabase schema guardrails", () => {
  it("enables row level security on profiles", () => {
    expect(schema).toMatch(
      /alter table public\.profiles enable row level security/,
    );
  });

  it("does not grant authenticated users update access to profiles", () => {
    expect(
      schema.match(
        /create policy[^;]+on public\.profiles for update[^;]*;/gi,
      ),
    ).toBeNull();
    expect(schema).not.toMatch(
      /grant update on public\.profiles to authenticated/i,
    );
  });

  it("keeps the plan column constrained to free or pro", () => {
    expect(schema).toMatch(
      /plan text not null default 'free' check \(plan in \('free', 'pro'\)\)/,
    );
  });

  it("allows authenticated users to sync their own user_state", () => {
    expect(schema).toMatch(
      /create policy "user_state update own"\s+on public\.user_state for update\s+to authenticated/i,
    );
    expect(schema).toMatch(
      /create policy "user_state insert own"\s+on public\.user_state for insert\s+to authenticated/i,
    );
  });

  it("adds employer tables with owner-scoped RLS", () => {
    expect(schema).toMatch(
      /create table if not exists public\.organizations/,
    );
    expect(schema).toMatch(
      /create table if not exists public\.organization_members/,
    );
    expect(schema).toMatch(
      /create table if not exists public\.organization_invites/,
    );
    expect(schema).toMatch(
      /create policy "organization_members select own"/,
    );
    expect(schema).toMatch(
      /create policy "organization_invites select org for owner"/,
    );
  });

  it("keeps organizations billing plan server-side only", () => {
    expect(
      schema.match(
        /create policy[^;]+on public\.organizations for update[^;]*;/gi,
      ),
    ).toBeNull();
    expect(schema).not.toMatch(
      /grant update on public\.organizations to authenticated/i,
    );
    expect(schema).toMatch(
      /billing_plan in \('free', 'pro', 'employer'\)/,
    );
  });

  it("does not let members edit their own membership rows directly", () => {
    expect(
      schema.match(
        /create policy[^;]+on public\.organization_members for update[^;]*;/gi,
      ),
    ).toBeNull();
    expect(schema).not.toMatch(
      /grant update on public\.organization_members to authenticated/i,
    );
  });
});
