create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  plan text not null default 'free' check (plan in ('free', 'pro')),
  provider text not null default 'stripe',
  stripe_customer_id text,
  stripe_subscription_id text,
  creem_subscription_id text,
  creem_customer_id text,
  creem_product_id text,
  updated_at timestamptz not null default now()
);

create unique index if not exists profiles_stripe_customer_id_key
  on public.profiles (stripe_customer_id)
  where stripe_customer_id is not null;

create unique index if not exists profiles_creem_subscription_id_key
  on public.profiles (creem_subscription_id)
  where creem_subscription_id is not null;

alter table public.profiles
  add column if not exists provider text not null default 'stripe';
alter table public.profiles
  add column if not exists creem_subscription_id text;
alter table public.profiles
  add column if not exists creem_customer_id text;
alter table public.profiles
  add column if not exists creem_product_id text;

alter table public.profiles enable row level security;

drop policy if exists "profiles select own" on public.profiles;
create policy "profiles select own"
  on public.profiles for select
  to authenticated
  using (auth.uid() = id);

-- Plan changes are made only by the billing webhook through the service role.
-- Authenticated users can read their profile but must not change their own plan.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

create table if not exists public.user_state (
  user_id uuid primary key references auth.users(id) on delete cascade,
  state jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.user_state enable row level security;

drop policy if exists "user_state select own" on public.user_state;
create policy "user_state select own"
  on public.user_state for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "user_state insert own" on public.user_state;
create policy "user_state insert own"
  on public.user_state for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "user_state update own" on public.user_state;
create policy "user_state update own"
  on public.user_state for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

grant select on public.profiles to authenticated;
grant select, insert, update on public.user_state to authenticated;

create table if not exists public.stripe_events (
  event_id text primary key,
  processed_at timestamptz not null default now()
);

alter table public.stripe_events enable row level security;

create table if not exists public.privacy_requests (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  request_type text not null,
  details text,
  status text not null default 'new',
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

alter table public.privacy_requests enable row level security;

create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  owner_id uuid not null references auth.users(id) on delete cascade,
  billing_plan text not null default 'free'
    check (billing_plan in ('free', 'pro', 'employer')),
  monthly_price_per_seat numeric not null default 19,
  stripe_customer_id text,
  stripe_subscription_id text,
  creem_customer_id text,
  creem_subscription_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.organizations enable row level security;

drop policy if exists "organizations select owner" on public.organizations;
create policy "organizations select owner"
  on public.organizations for select
  to authenticated
  using (owner_id = auth.uid());

create table if not exists public.organization_members (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  email text not null,
  name text not null default '',
  role text not null default 'member'
    check (role in ('owner', 'member')),
  status text not null default 'invited'
    check (status in ('invited', 'active')),
  shared_fields jsonb not null default '[]',
  timezone text not null default 'UTC',
  region text not null default 'global',
  working_days jsonb not null default '[1,2,3,4,5]',
  working_hours_start text not null default '09:00',
  working_hours_end text not null default '18:00',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, user_id)
);

alter table public.organization_members enable row level security;

alter table public.organization_members
  add column if not exists share_token text;

update public.organization_members
  set share_token = gen_random_uuid()
  where share_token is null;

alter table public.organization_members
  alter column share_token set default gen_random_uuid();

alter table public.organization_members
  alter column share_token set not null;

create unique index if not exists organization_members_share_token_key
  on public.organization_members (share_token);

drop policy if exists "organization_members select own" on public.organization_members;
create policy "organization_members select own"
  on public.organization_members for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists "organization_members select org for owner" on public.organization_members;
create policy "organization_members select org for owner"
  on public.organization_members for select
  to authenticated
  using (
    exists (
      select 1
      from public.organizations
      where organizations.id = organization_members.organization_id
        and organizations.owner_id = auth.uid()
    )
  );

create table if not exists public.organization_invites (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  email text not null,
  token text not null unique,
  status text not null default 'pending'
    check (status in ('pending', 'accepted', 'revoked')),
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

alter table public.organization_invites enable row level security;

drop policy if exists "organization_invites select org for owner" on public.organization_invites;
create policy "organization_invites select org for owner"
  on public.organization_invites for select
  to authenticated
  using (
    exists (
      select 1
      from public.organizations
      where organizations.id = organization_invites.organization_id
        and organizations.owner_id = auth.uid()
    )
  );

drop policy if exists "organization_invites insert org for owner" on public.organization_invites;
create policy "organization_invites insert org for owner"
  on public.organization_invites for insert
  to authenticated
  with check (
    exists (
      select 1
      from public.organizations
      where organizations.id = organization_invites.organization_id
        and organizations.owner_id = auth.uid()
    )
  );

grant select on public.organizations to authenticated;
grant select on public.organization_members to authenticated;
grant select, insert on public.organization_invites to authenticated;

create table if not exists public.reminder_leads (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  country_code text not null,
  target_date date,
  lead_days integer not null default 30,
  source text not null default 'tax-residency',
  unsub_token text not null unique default gen_random_uuid(),
  last_reminded_at timestamptz,
  created_at timestamptz not null default now(),
  unique (email, country_code)
);

-- Leads are written and read only by the reminder endpoints through the
-- service role, never by anon or authenticated clients.
alter table public.reminder_leads enable row level security;

create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  endpoint text not null unique,
  keys jsonb not null,
  user_id uuid references auth.users(id) on delete cascade,
  last_pushed_at timestamptz,
  created_at timestamptz not null default now()
);

-- Written and read only by the push endpoints through the service role.
alter table public.push_subscriptions enable row level security;

create table if not exists public.client_errors (
  id uuid primary key default gen_random_uuid(),
  message text not null,
  source text,
  stack text,
  url text,
  user_agent text,
  created_at timestamptz not null default now()
);

-- Written by the telemetry endpoint through the service role only.
alter table public.client_errors enable row level security;
