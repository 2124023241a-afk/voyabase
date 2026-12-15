# Voyabase optimization summary

## Current state

- The MVP feature surface is complete: stays, finance, visa rules, tax
  residency, FEIE, city guides, SEO tools, PWA shell, team workspace and
  personal/employer dual mode.
- A display-readiness pass refreshed the visual system and first-screen
  hierarchy: the workbench now leads with the current stay, compliance score
  and quick actions; the public tools and pricing pages use a more compact,
  product-focused layout; mobile headers and empty states were tightened.
- The starter workspace is date-aware, so the sample itinerary always includes
  a current stay, an upcoming stay and a completed stay. Settings can reset
  that demo or clear sample stays, transactions and members while writing
  tombstones so cloud sync cannot resurrect them.
- Currency rates now load through a cached same-origin `/api/rates` route,
  removing browser CORS failures and preserving the static fallback.
- The app now ships full social metadata plus a generated 1200×630 Open Graph
  image for Product Hunt, GitHub, Slack and other link previews.
- Dependencies moved to `next@16.5.0` with the Tailwind Turbopack loader, the
  Vitest config is now ESM-native, and `npm run security` reports zero known
  vulnerabilities.
- The security baseline is in place: CSP/security headers, Supabase RLS,
  signed billing webhooks, CSV formula escaping, no XSS sinks, dependency
  audit clean.
- The last hardening pass replaced forgeable availability tokens with opaque
  server-resolved share tokens, removed checkout Origin trust, added email
  abuse limits, made webhook retries reliable, and kept local data usable when
  Supabase is unavailable.
- City detail pages and the visa/tax calculators can now push a prefilled stay
  into the workbench, turning public research into an actionable plan.
- `/compare` can queue every selected city as a sequential stay draft, so a
  multi-city comparison becomes the first version of an itinerary.
- The header now surfaces sync state (local, syncing, synced, offline), a
  trust detail borrowed from local-first products like Actual Budget and
  Obsidian.
- Local-first sync now persists pending mutations in a versioned offline
  outbox, shows the pending count in the header, retries failed pushes on
  reconnect or a 30-second interval, and preserves the existing
  entity-level last-write-wins and tombstone rules.
- Cross-tab coordination now refreshes state and outbox snapshots through
  `storage` events and serializes remote flushes with Web Locks. Conflict
  tests cover both local and remote tombstones so deleted stays cannot be
  resurrected from an older tab or device.
- A render optimization pass removed the 60-second global clock tick that
  re-rendered the whole tree: live time now comes from a scoped
  `LiveClockProvider`/`useLiveClock` consumed only by the components that show
  it, `today` is derived synchronously from state, Intl formatters are cached,
  and hot paths use `useMemo`. Two presentational components dropped `"use
  client"`.
- An accessibility pass made the command palette a labeled modal (proper
  `aria-modal`, sr-only title, labeled input), gave search/textarea inputs
  labels, added `aria-live`/`role="status"` for sign-in and sync states,
  labeled icon-only buttons, grouped the working-days toggle, and fixed
  placeholder contrast.
- `addDaysToDate` now returns the input unchanged instead of throwing
  `RangeError` when handed an invalid date, so a bad value can no longer take
  down the whole page via the error boundary.
- A hardening pass closed the remaining audit findings:
  - Creem checkout product allowlists are now fail-closed (an unconfigured or
    unknown product id is rejected) and the webhook requires `productId`.
  - Stripe webhooks only grant Pro after `payment_status === "paid"` and a
    price that matches the configured PRO/employer price id, stamped into the
    session metadata at checkout.
  - Supabase clients are a module singleton (previously every render created a
    fresh `GoTrueClient`), and all `localStorage` reads/writes go through
    `safeGet`/`safeSet` so privacy mode or quota errors cannot crash the app.
  - `todayInTimezone` falls back to UTC instead of throwing on an invalid
    timezone, and `today` now rolls over at midnight via a date-key tick.
  - `/api/weather` is rate-limited per IP and requires explicit lat/lon;
    malformed JSON bodies are rejected with 400 across API routes; the
    availability endpoint is marked `Cache-Control: no-store`.
  - Team sharing: timezone consent no longer leaks working hours, invitee email
    is only disclosed to the invitee, joined-org listings show the real owner
    email, and invite names are length-bounded.
  - CSP gains `upgrade-insecure-requests` and `worker-src`, the ⌘K palette is
    suppressed while a modal dialog is open, and the service worker caches its
    app shell per-entry so one failing asset can no longer block install.
- A growth pass turned the tax-residency tool into an SEO funnel:
  - New `/residency` index and `/residency/{country}` pages for all 25
    countries, each statically generated with country-specific metadata, a
    facts card (threshold, rolling window, source) and the calculator
    pre-seeded to that country; all routes are in the sitemap and linked from
    `/tools/tax-residency`.
  - The calculator now renders a live residency timeline (tracked vs planned
    stays against the threshold over the rolling 365-day window) and, for
    non-Pro visitors, a "Unlock with Pro" CTA that routes to `/pricing` — the
    Pro value (multi-country tracking, trigger dates, reminders) is shown
    before signup. The timeline is shared with the dashboard radar via a
    reusable `ResidencyTimeline` component.
- Email capture rounds out the funnel: the calculator now offers a deadline
  reminder (`reminder_leads` table in `supabase/schema.sql`), registered via
  the public rate-limited `POST /api/reminder` endpoint, with a token-based
  unsubscribe and a `GET /api/cron/reminders` cron (guarded by `CRON_SECRET`)
  that emails subscribers 30 days before their estimated threshold date via
  Resend when configured. Everything degrades gracefully when Supabase or
  Resend are not configured.
- A compliance calendar (`/calendar`) turns one-time calculations into a
  persistent tracking view: visa expiries, tax deadlines and residency trigger
  dates are computed from your stays and grouped by urgency (30/90/365 days),
  wired into the header, command palette, mobile nav and sitemap.
- A data credibility page (`/data`) publishes the sources and freshness of the
  visa and tax rule files: last-updated dates, version, per-country official
  government links and the verification workflow, linked from the footer.
- The team dashboard can now export the compliance snapshot (member, location,
  visa days, deadlines, risk) as a CSV for accountants or employers.
- Visa rule coverage more than doubled (30 → 63 countries): all Schengen
  member states (90/180), the main Latin American destinations (Peru, Ecuador,
  Uruguay, Panama, Guatemala, Honduras, El Salvador, Bolivia, Paraguay,
  Dominican Republic) plus Israel and Morocco, each linked to an official
  government source and re-validated by `validate:rules`.
- A Pro-gated tax-season checklist on the compliance calendar turns quarterly
  payments, annual filing windows, FEIE 330 progress and residency triggers
  into an annual readiness list with progress tracking — the retention and
  upgrade reason for US/EU nomads. The US region now includes its April 15
  annual filing window alongside quarterly estimates.
- Rule data now carries a per-country `lastVerified` date; `validate:rules`
  fails on missing/invalid dates and warns when a rule is older than 180 days,
  and the `/data` page shows the verification date for every country.
- CSV import now ships bank templates for Chase, Wells Fargo, N26 and Revolut
  (plus auto-detect), with correct US (MM/DD) vs EU (DD/MM) date handling, so
  users pick their bank instead of fighting column mapping.
- Auto-categorization gained many real merchant keywords and now remembers
  manual category corrections (description → category overrides in local
  storage), so future imports classify the same merchants the way you do.
- The US tax-season checklist now includes the FBAR (foreign account) filing
  deadline alongside quarterly estimates and the annual return.
- The team workspace gained a compliance health panel: at-risk vs critical
  members, deadlines in the next 30 days and members available now, with the
  member compliance table sorted so the riskiest members surface first.
- Rule freshness is now surfaced where users act on it: the residency radar,
  the reminders card and the stay table each show a "✓ verified <date> ·
  source" hint for the relevant visa/tax rules.
- PWA push notifications: the service worker handles `push`/`notificationclick`,
  a "Browser notifications" toggle in settings subscribes the device, the
  subscription is stored via a rate-limited API, and a `CRON_SECRET`-guarded
  `/api/cron/push` sends deadline reminders from the user's synced state when
  VAPID keys are configured (everything degrades to 501 when not configured).
- CSV import lets you confirm or fix each row's category before importing,
  so auto-categorization mistakes are corrected in the same step.
- Free plan usage (stays/transactions) is now visible in the dashboard header
  with a direct upgrade link, and a PWA install prompt appears when the
  browser makes it available.
- The rule verification pipeline took its first step: both rule files carry a
  changelog of when and why rules changed (shown on the `/data` page), the
  data page flags rules older than 180 days with a "review" badge, and
  `npm run check:rules` probes every official source URL and reports
  unreachable or stale entries for manual re-verification.
- App performance: all dialogs (stay, transaction, import, upgrade, settings,
  confirm, member form) are now code-split with `next/dynamic`, cutting the
  dashboard's initial JS by roughly half a megabyte in dev and shrinking the
  production route chunks that ship on first load.
- CI/CD: a GitHub Actions workflow runs typecheck, lint, 358 unit tests, rule
  and city data validation, the production-env check, build, dependency audit
  and the full Playwright suite (chromium channel, configurable via
  `PLAYWRIGHT_CHANNEL`) on every push and pull request.
- Added route-level tests for `/api/weather` (coordinate validation, rate
  limiting, upstream mocking) and `/api/cron/reminders` (secret guard, send
  and mark-reminded flows).
- A toast system (`ToastProvider` + `useToast`, wired into the root layout)
  gives instant feedback, and deleting a stay, transaction or team member now
  offers an inline "Undo" action that restores the item.
- An in-app notification center (bell with unread badge in the header)
  aggregates visa expiries, tax deadlines and residency triggers from the
  compliance calendar, with read/unread state kept locally.
- The first-run guide is now a real 3-step onboarding (add a stay → add a
  transaction → turn on reminders) with step indicators.
- Client-side error reporting: window errors, unhandled rejections and error
  boundary catches are reported to a rate-limited `/api/telemetry/error`
  endpoint that stores them in a `client_errors` table (graceful when
  Supabase is not configured).
- A compliance correctness audit added 22 boundary tests over the visa, tax,
  residency, FEIE, Schengen and calendar math. It caught one real bug: the
  Schengen calculator flagged "exceeds" at exactly 90 days instead of only
  beyond 90; that is fixed.
- The data page now offers a downloadable verification report (all rule
  sources, verified dates and changelog as JSON) for accountants to audit,
  and a scheduled GitHub Actions job re-validates the rules and probes every
  official source URL daily.
- A finance and timezone correctness audit added 11 more boundary tests and
  fixed three real issues: a zero destination rate returned 0 instead of the
  safe original amount, currency conversions accumulated floating point
  residue, and budget/report totals are now rounded to cents at aggregation.
  Team availability was verified correct across both DST transitions.
- Data coverage expanded again: visa rules now cover 87 countries (added
  Georgia, the remaining EU/Schengen states, the Balkans, Armenia, Taiwan,
  Hong Kong, the Philippines, Qatar, Saudi Arabia, Sri Lanka, India, Nepal,
  Kenya, Tanzania, Mauritius, Jamaica and Fiji) and tax residency thresholds
  cover 37 countries. Country names are localized in all three languages and
  the residency SEO pages grew from 25 to 37.
- A new `/visas` explorer makes that data usable: searchable stay limits per
  entry type for all 87 countries, each with its official source and
  verification date, linked from the residency index and the sitemap.
- A multi-source audit of the visa data (official gazettes, embassy pages,
  EU Commission releases, IATA-based references) verified the Schengen,
  Georgia, Bulgaria/Romania and Albania entries and corrected six rules:
  Thailand's exemption is now 30 days (15 Sep 2026) with the DTV at 180 days,
  Cambodia and Egypt were moved from visa-free to visa/e-visa, Indonesia was
  corrected to e-VOA/C1/E33G, Sri Lanka's ETA to 30 days, and Vietnam to
  visa-free 45 / e-visa 90. The rule changelog records the corrections.
- The compliance calendar now exports an RFC 5545 `.ics` file (all-day
  events, 7-day and 1-day display alarms, origin URLs) so users can bring
  visa, tax and residency deadlines into Google, Apple or Outlook calendars.
- iOS storage safety: the app requests persistent storage on load and shows an
  install/backup notice on iPhone/iPad when data exists but the app is not
  added to the home screen (Safari can evict website storage after about a
  week of inactivity).
- Passport-aware visa rules: rules can now carry `byNationality` overrides
  (validated by `validate:rules`). Albania (US 365 vs 90), Vietnam (US needs
  the 90-day e-visa) and Brazil (US needs an e-visa since 10 Apr 2025) are
  modelled, a "Passport" setting drives visa-day calculations across the
  dashboard, itinerary, compliance calendar, notifications and push cron, and
  the `/visas` explorer has a passport selector with a "varies by passport"
  flag.
- A year-end tax pack (`/print/tax-pack?year=YYYY`) turns the recorded data
  into an accountant-ready summary: days per country against each residency
  threshold, visa history with passport-specific allowances, and income /
  expense / spending-by-category totals. It prints to PDF and downloads the
  same data as CSV, and is linked from the compliance calendar.
- A trip planner (`/planner`) answers "can I take this trip?" before booking:
  it simulates a draft stay against the Schengen 90/180 rule (walking every
  day of the trip for peak usage and the first breach day), the destination's
  visa allowance for your passport, and the destination's tax residency
  threshold. Nothing is saved, and it is linked from the compliance calendar.
- Calendar subscriptions: signed-in users get an auto-updating `webcal` feed
  (`/api/calendar/feed?token=…`) built from their synced state. The token is
  an HMAC of the user id (`CALENDAR_FEED_SECRET`), so no extra table is
  needed; `/api/calendar/feed-url` returns the signed URL for the UI, and the
  calendar page shows a copy/Apple Calendar card (or a sign-in hint).
- Calendar import: the stay table can import an `.ics` export from Google,
  Apple or Outlook Calendar. The parser handles folding, escaping, all-day and
  timed events, and matches trips to cities or countries (including localized
  names and two-letter codes) for a reviewed import that respects the free
  plan stay limit.
- Public calculator plans can now be shared as privacy-safe URLs that contain
  only the planned dates. Schengen, tax-residency and FEIE calculators restore
  every segment from the link, validate malformed or oversized payloads, and
  import multi-stay plans into the workbench one reviewed stay at a time.

## Quality gates

- `npm test`: 358 unit tests
- `npm run test:e2e`: 72 Playwright tests
- `npm run lint`, `npm run typecheck`, `npm run build`
- `npm run validate:data`, `npm run validate:rules`
- `npm run security`

## Next optimization tracks

1. Public tool conversion
   - Study: Schengen Calculator, Nomad List, Tax Foundation.
   - Goal: turn `/tools/*` and `/cities/*` into clear entry points into the
     workbench without blocking the free answer.
   - Status: multi-stay share links and sequential workbench import shipped.
   - Next: validate conversion, then add social previews or embeddable
     calculator results only if the funnel data supports them.

2. Team compliance sharing
   - Study: Deel, Remote.com, Oyster.
   - Goal: make consent, availability links and shared-field snapshots feel
     like a privacy-first compliance product.

3. Local-first sync
   - Study: Replicache, Triplit, Zero, Yjs, Actual Budget.
   - Goal: replace the current localStorage + Supabase merge with a more
     explicit offline queue, conflict policy and sync status UI.
   - Status: persistent outbox, pending-count UI, retry loop and failure
     observability, cross-tab reload and Web Locks coordination shipped
     without replacing the localStorage data model.
   - Next: measure sync latency and conflict frequency; consider a CRDT or
     operation-log engine only if multi-device conflicts remain measurable.

4. Production billing and email
   - Study: Stripe Billing, Creem, Resend.
   - Goal: finish real account configuration, webhook coverage and abuse
     controls before public launch.

5. Growth and measurement
   - Study: Plausible, Umami, Google Search Console, Bing Webmaster.
   - Goal: validate the conversion funnel from SEO tools to sign-up and stay
     creation.
