# Voyabase

Voyabase is a local-first workbench for digital nomads. A stay is the single
source of truth: city, country, dates, visa type, budget, and linked
transactions. Visa compliance, multi-currency finance, timezone-aware
collaboration, and reminders are derived from stays instead of being entered
twice.

Product requirements and roadmap live in [PRD.md](PRD.md).
Production launch steps live in [docs/LAUNCH.md](docs/LAUNCH.md).
Final launch runbook: [docs/GO-LIVE.md](docs/GO-LIVE.md).
Optimization summary and next tracks: [docs/OPTIMIZATION.md](docs/OPTIMIZATION.md).

## Development & maintenance

- Local setup, quality gates, and commit guidance: [CONTRIBUTING.md](CONTRIBUTING.md)
- Project showcase and personal PR document: [docs/Voyabase-Project-Showcase-and-Personal-PR.docx](docs/Voyabase-Project-Showcase-and-Personal-PR.docx) (rebuild with `python scripts/build-project-showcase.py`)
- Environment variables: copy `.env.example` to `.env.local`, then fill in
  production values. Never commit `.env.local`.
- Security reporting: [SECURITY.md](SECURITY.md)
- License: [LICENSE](LICENSE)

## Features

- **Stay timeline:** active, upcoming, and ended stays with remaining days,
  visa countdowns, and budget remaining.
- **Visa rules:** Schengen 90/180 calculation, visa-free days, digital nomad
  visas, and warning thresholds for expiring stays.
- **Multi-currency finance:** income and expense per stay, Frankfurter exchange
  rates through a cached same-origin API with a static fallback, monthly
  reports, invoice CSV export, and bank CSV import with duplicate detection.
- **Regional compliance:** tax deadline templates, regional alerts, and a
  compliance disclaimer rendered in English, Japanese, and Chinese.
- **Tax residency radar:** a rolling 365-day view of cumulative nights per
  country against common 180/182/183-day thresholds, including projected risk
  from planned stays. Free shows the top country; Pro unlocks the full country
  breakdown.
- **Actual vs planned days:** tracked and planned days are counted separately
  per country, and Pro projects the earliest date planned travel could push you
  past a residency threshold.
- **FEIE 330 tracker:** actual days outside the US in any 12-month window,
  with a projected qualification date on Pro.
- **Travel year overview:** countries visited, nights abroad, cities, and
  upcoming destinations for the current year.
- **Timezone awareness:** stays map to IANA timezones; reminders and reports
  render in the selected display timezone.
- **City guide:** the active stay shows localized recommendations for
  accommodation, coworking, connectivity, transport, food, health and money,
  plus a structured snapshot of cost, internet, season, timezone and budget.
- **City comparison:** `/compare` compares 9 nomad cities across cost,
  internet, best season, monthly budget and vibe.
- **City rankings:** `/cities` scores destinations by cost, internet, safety
  and season, with filters for budget, connection quality and region, plus
  live weather and air quality from Open-Meteo.
- **City detail pages:** every ranked city has a dedicated guide at
  `/cities/[city]` with score, snapshot, visa info, live weather and similar
  cities. A generated `sitemap.xml` exposes all routes to search engines.
- **Tool-to-workbench conversion:** city guides and the visa/tax calculators
  can prefill a new stay in the workbench. The public calculators can also
  share a complete multi-stay plan through a privacy-safe URL, then import
  every segment into the workbench one at a time.
- **Compare to itinerary:** `/compare` can turn every selected city into a
  sequential 30-day stay draft, then walk through them in the workbench.
- **Now-feel data:** city pages show a heat trend, next-7-day forecast and
  live weather; the share report can be downloaded as a PNG share card.
- **Data pipeline:** `npm run validate:data` checks all city guides and
  metadata, and `npm run validate:rules` validates visa and tax rule JSON;
  weather goes through a cached server proxy.
- **Travel profile:** `/traveler` builds a personal profile with city
  footprints, year route, stats and a downloadable share card.
- **Reliability:** an error boundary catches render failures, and the service
  worker precaches key routes with stale-while-revalidate caching.
- **Demo-ready workspace:** the starter itinerary stays aligned with the
  current date, and Settings can reset the demo or remove sample stays,
  transactions and team members without touching personal records.
- **Sync clarity:** local writes enter a persistent offline outbox before
  cloud sync, and the header shows whether data is local only, syncing,
  synced, or offline with the number of pending mutations. Failed pushes retry
  automatically when connectivity returns.
- **Itinerary and print:** trip planning plus a printable monthly report.
- **Data backup:** export and restore the full state as a dated JSON file.
- **Localization:** English, Chinese, and Japanese UI.
- **PWA shell:** installable web app metadata and a production service worker
  that caches the app shell for offline use.
- **Shareable presentation:** root metadata, Twitter cards and a generated
  1200×630 Open Graph image give the product a complete social preview.
- **Pro plan:** free users are capped at 2 stays and 30 transactions; Pro
  unlocks unlimited entries through the demo upgrade flow. Supabase and Stripe
  integration points are already in place.
- **Pricing page:** `/pricing` presents Free, Pro and Team tiers with a clear
  upgrade path.
- **Free SEO tools:** `/tools/tax-residency`, `/tools/schengen` and
  `/tools/feie` are public, no-signup calculators that funnel visitors into
  the workbench. A shareable annual travel report lives at `/share/year`.
- **Financial runway:** `/tools/runway` estimates how long savings last from
  monthly spending and income; the dashboard card uses real transactions.
- **Partner ecosystem:** `/partners` presents curated money, insurance, city
  research and housing partners in English, Chinese and Japanese.
- **Employer workspace:** `/team` aggregates member timezones, current
  location, visa days left and tax deadlines into a read-only compliance
  dashboard, with per-member billing estimates and self-contained availability
  links at `/availability/[token]`. This stage is a local demo until Supabase
  invitations and per-seat billing are configured.
- **Dual mode:** signed-out users stay in Personal Mode with local-first data.
  Signed-in users can create an organization, invite members through
  `/invite/[token]`, and read only the compliance fields each member explicitly
  shares. Financial details, notes and private reports are never exposed.

## Architecture

All data lives behind the `DataStore` interface in
[`src/lib/data-store/`](src/lib/data-store/index.ts). UI components and hooks only
call `getState()`, the save/delete methods, and `subscribe()`. The default
implementation persists to `localStorage`; a `SupabaseDataStore` with the same
interface is ready to be enabled by setting `NEXT_PUBLIC_SUPABASE_URL` and
`NEXT_PUBLIC_SUPABASE_ANON_KEY`. Cloud sync drains a versioned outbox in the
background, preserves entity-level last-write-wins behavior, and treats
deletion tombstones as authoritative.

Detailed design notes, schema, compliance guardrails, and cost notes live in
[`docs/architecture.md`](docs/architecture.md). The Supabase schema is in
[`supabase/schema.sql`](supabase/schema.sql).

## Quick start

Requirements: Node.js 20+ and npm.

```bash
npm ci
npm run dev
```

Open http://localhost:3000. With no services configured, the app runs fully
offline and seeds sample stays and transactions on first launch.

## Checks

```bash
npm test          # 358 unit tests for domain and sync logic
npm run lint
npm run typecheck
npm run validate:data
npm run validate:rules
npm run build
npm run test:e2e  # 72 Playwright tests (starts a dev server on port 3012)
npm run security  # npm audit with high severity threshold
npm run check:production  # Creem-first or Stripe-first production env check
```

## Services

Copy `.env.example` to `.env.local` and fill in only the services you want to
enable:

- **Supabase:** email magic link login and `user_state` cloud sync.
- **Creem:** personal-stage Pro checkout, webhook handling, and customer portal
  (recommended before company setup).
- **Stripe:** real Pro subscriptions after company setup, webhook handling, and
  Customer Portal.
- **Resend:** visa, tax, and budget reminder emails.

GDPR/CCPA operations, subprocessors, retention, and the data-request workflow
are documented in `docs/compliance/privacy-ops.md`. Users can submit data
requests from `/privacy`, and a cookie notice explains essential-cookie use on
first visit.

Privacy-friendly analytics (Plausible or Umami) is opt-in: no analytics script
loads until the visitor accepts the cookie notice. Set
`NEXT_PUBLIC_ANALYTICS_PROVIDER` and the matching domain variables to enable it.

The payment loop for Creem/Stripe is documented and repeatable in
[docs/PAYMENT-TEST.md](docs/PAYMENT-TEST.md).

API routes that touch payments, plans, or email require a Supabase access
token. Reminder email is rate-limited per user, CSV exports neutralize
spreadsheet formulas, and the app ships CSP plus standard security headers.

Without these keys the app remains fully functional in local mode.

## Deploy on Vercel

1. Push this repository to GitHub.
2. Import it into Vercel; Next.js is detected automatically.
3. Set `NEXT_PUBLIC_APP_URL` to the production URL.
4. Add Supabase, Creem or Stripe, and Resend keys when accounts and payments go
   live. Set `NEXT_PUBLIC_CREEM_CHECKOUT_PRO` to use Creem for personal-stage
   selling.
5. Register the active billing webhook: Creem at
   `POST https://<your-app>/api/webhooks/creem`, Stripe at
   `POST https://<your-app>/api/stripe/webhook` with the
   `checkout.session.completed` event.

## Compliance disclaimer

Visa and tax information shown by Voyabase is for research and planning only
and does not constitute legal, tax, or immigration advice. Always verify
current rules with official government sources before travel or filing.
