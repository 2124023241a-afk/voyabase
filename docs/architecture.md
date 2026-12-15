# Voyabase · Architecture, Compliance & Cost Notes

## Current shape

- Next.js 16 + React 19 + TypeScript + Tailwind CSS, client-side app under `src/app`.
- All data lives in `localStorage` behind `DataStore`
  (`src/lib/data-store/index.ts`).
- Core domain logic is pure functions with unit tests:
  - visa rules, stays, alerts
  - currency conversion and budget
  - monthly reports, invoices, CSV export
  - tax deadlines and regional templates
  - travel day counts, projected residency trigger dates, FEIE 12-month windows
  - timezone mapping
  - city guide lookup and localization
  - bank CSV parsing and auto-categorization
- Playwright E2E suites cover the main revenue and workbench flows.
- Currency rates load through `/api/rates`, a cached same-origin server route
  that keeps Frankfurter access out of the browser and falls back to static
  rates when the upstream service is unavailable.

## Why the `DataStore` abstraction matters

Components never read `localStorage` directly. They call `getState()`, `saveStay()`,
`saveTransaction()`, `deleteStay()`, `deleteTransaction()`, `saveSettings()` and
`subscribe()`.

The team stage adds `saveOrganization()`, `saveTeamMember()` and
`deleteTeamMember()` with the same local-first behavior. `organization` and
`teamMembers` live inside the `NomadState` JSON blob so cloud sync keeps working
without new Postgres tables. In local demo mode, each team member carries a
reported stay snapshot; a real deployment can replace those snapshots with
read-only reads of each member's own `user_state`.

For signed-in Employer Mode, the app also exposes `/api/team/*` routes backed
by `organizations`, `organization_members` and `organization_invites`. The
owner reads only the fields each member selected through the consent endpoint,
and `buildMemberSnapshot()` strips all financial fields before returning data.

State and entities carry `updatedAt` timestamps. When both local storage and
Supabase have data, `mergeStates()` merges stays, transactions and settings by
id and picks the newer version instead of overwriting either side. Deleted
entities are recorded as tombstones so an older device cannot resurrect them.

`SupabaseDataStore` batches rapid local writes into a single remote flush and
uses the remote `updated_at` as an optimistic concurrency guard. If another
device changed the state between read and write, the push retries against the
newest snapshot instead of silently overwriting it. Local mutations are also
appended to a versioned outbox in `localStorage`; failed pushes stay queued,
retry when the browser reconnects, and complete only through the sequence
boundary captured before each push. This keeps writes made during a sync pass
pending for the next pass. Other tabs refresh state and outbox snapshots from
`storage` events, and Web Locks serializes remote flushes when the browser
supports the API.

To move to Supabase later:

1. Create `SupabaseDataStore implements DataStore` with the same method signatures.
2. Keep the current hook/UI layer unchanged.
3. Mirror the state shape in Postgres:

```sql
create table stays (
  id uuid primary key,
  user_id uuid references auth.users,
  city text not null,
  country text not null,
  country_code text not null,
  start_date date not null,
  end_date date not null,
  visa_type text not null,
  visa_days_left integer,
  budget_currency text not null,
  budget_amount numeric not null,
  notes text default ''
);

create table transactions (
  id uuid primary key,
  user_id uuid references auth.users,
  stay_id uuid references stays on delete cascade,
  type text not null check (type in ('income','expense')),
  amount numeric not null,
  currency text not null,
  category text not null default '',
  date date not null,
  note text default '',
  source text default 'manual',
  import_key text
);
```

The local state is always the source of truth during development. A one-time
import/export utility can migrate a user's `localStorage` blob into Supabase
when accounts ship.

## Schema versioning and upgrades

`NomadState` carries a `version` number and `migrateState()` runs before every
read. Add a migration as a numbered step instead of mutating old data in place:

```ts
if (version < 4) {
  // apply migration, then version = 4
}
```

Bump `SCHEMA_VERSION` after each model change. Never delete fields without a
migration step; keep reading old values until the next upgrade.

## Compliance guardrails

- Visa and tax numbers are derived from `src/data/visa-rules.json` and
  `src/data/tax-rules.json` and are labeled as informational, not legal/tax
  advice. The tax rules file now carries country-level thresholds, tax-year
  starts and rule windows; the disclaimer is rendered in English, Japanese and
  Chinese on every module.
- Dates are stored as `YYYY-MM-DD` and converted to the display timezone only
  at render time.
- Every amount is rendered with its currency code; reports always show the
  conversion base and date.
- CSV imports mark `source: "csv"` and store an `importKey` so re-imports skip
  duplicates instead of creating false revenue/expense rows.
- Visa and tax rule JSON is validated automatically by
  `npm run validate:rules` in CI, covering country codes, rule types, date
  shapes, deadlines and source URLs.
- Core calculations (visa days, conversion, budget, reports, tax deadlines,
  CSV parsing) are covered by unit tests so behavior changes are visible in CI.

## Keeping operating costs low

| Layer | Current cost | Notes |
| --- | --- | --- |
| Hosting | $0 | Vercel Hobby is enough for this app |
| Database | $0 | `localStorage`; no server needed |
| Exchange rates | $0 | Cached `/api/rates` proxy + static fallback |
| PDF / CSV | $0 | Browser print and generated files |
| E2E | $0 | Playwright with local Edge/Chrome channel |
| Email later | $0 start | `mailto:` today; Resend free tier when real alerts ship |
| Payments later | Stripe standard fees | 2.9% + $0.30 per successful charge |

Do not add a database, auth provider or email service until accounts are
actually needed. The app is currently fully usable and deployable for $0.

## Backup and email reminders

- Users can export the full state as a dated JSON file and restore it from
  `Settings > Data backup`. The backup round-trip is covered by unit tests.
- Real email reminders use the Resend API through `/api/email/reminder`.
  Copy `.env.example` to `.env.local` and set `RESEND_API_KEY` and `EMAIL_FROM`.
  Resend's free tier covers 100 emails/day, enough for a paid beta.
- When `RESEND_API_KEY` is missing, the UI stays fully functional and shows
  "Email service not configured" instead of failing.
- The reminder digest includes the display timezone, next tax deadline and all
  active visa/budget/stay alerts, so one email is enough to act on.

## Launch configuration

The app runs in local mode with zero services until you configure them. To go
live with accounts, sync and payments:

### Supabase (accounts + cloud sync)

1. Create a Supabase project.
2. Run `supabase/schema.sql` in the SQL editor. It creates `profiles`,
   `user_state`, enables RLS and grants the authenticated role access.
3. Copy `.env.example` to `.env.local` and set:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (server-only, used by the Stripe webhook)
4. Sign-in uses email magic links. Users sign in from the header, their state
   is loaded from `user_state`, and every local write is mirrored to Supabase.

### Stripe (Pro subscriptions)

1. Create a subscription Price in Stripe and copy its ID.
2. Set `STRIPE_SECRET_KEY`, `NEXT_PUBLIC_STRIPE_PRO_PRICE_ID` and
   `STRIPE_WEBHOOK_SECRET`.
3. Deploy once, then configure the webhook endpoint:
   `POST /api/stripe/webhook` with event `checkout.session.completed`.
4. On successful checkout, the webhook writes `plan = 'pro'` to `profiles`.
   The client reads that row after sign-in and unlocks Pro features.
5. Until configured, the app keeps the local demo upgrade so the flow stays
   testable.

### PWA and legal pages

- `public/manifest.webmanifest` and `public/icon.svg` provide installable-app
  metadata, and `public/sw.js` caches the app shell in production.
- `/privacy` and `/terms` ship with launch-grade copy; keep them updated as
  features and data processing change.

### API security

- Payment, plan and email routes require a Supabase access token verified with
  the service role.
- Reminder email is rate-limited per user (5/hour).
- Stripe webhooks use an event-idempotency table and handle subscription
  created/updated/deleted events.
- `src/proxy.ts` issues a per-request nonce, and pages are dynamically rendered
  so `script-src` can stay strict in production without `unsafe-eval`; SRI adds
  integrity hashes to external bundles. Inline styles remain allowed because
  Radix UI and canvas-based share cards set element styles at runtime.

## Upgrade and maintenance workflow

```bash
npm test        # unit tests (pure logic)
npm run lint    # eslint
npx tsc --noEmit
npm run test:e2e
```

Keep new logic in `src/lib` as pure functions with tests. Keep UI components
thin and reading from the same `DataStore` interface so the Supabase swap stays
mechanical.
