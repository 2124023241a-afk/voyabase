create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  plan text not null default 'free' check (plan in ('free', 'pro')),
  stripe_customer_id text,
  stripe_subscription_id text,
  updated_at timestamptz not null default now()
);

create unique index if not exists profiles_stripe_customer_id_key
  on public.profiles (stripe_customer_id)
  where stripe_customer_id is not null;

alter table public.profiles enable row level security;

create policy "profiles select own"
  on public.profiles for select
  to authenticated
  using (auth.uid() = id);

-- Plan changes are made only by the Stripe webhook through the service role.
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

create policy "user_state select own"
  on public.user_state for select
  to authenticated
  using (auth.uid() = user_id);

create policy "user_state insert own"
  on public.user_state for insert
  to authenticated
  with check (auth.uid() = user_id);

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
