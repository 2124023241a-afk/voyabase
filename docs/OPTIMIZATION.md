# Voyabase optimization summary

## Current state

- The MVP feature surface is complete: stays, finance, visa rules, tax
  residency, FEIE, city guides, SEO tools, PWA shell, team workspace and
  personal/employer dual mode.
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

## Quality gates

- `npm test`: 173 unit tests
- `npm run test:e2e`: 39 Playwright tests
- `npm run lint`, `npm run typecheck`, `npm run build`
- `npm run validate:data`, `npm run validate:rules`
- `npm run security`

## Next optimization tracks

1. Public tool conversion
   - Study: Schengen Calculator, Nomad List, Tax Foundation.
   - Goal: turn `/tools/*` and `/cities/*` into clear entry points into the
     workbench without blocking the free answer.

2. Team compliance sharing
   - Study: Deel, Remote.com, Oyster.
   - Goal: make consent, availability links and shared-field snapshots feel
     like a privacy-first compliance product.

3. Local-first sync
   - Study: Replicache, Triplit, Zero, Yjs, Actual Budget.
   - Goal: replace the current localStorage + Supabase merge with a more
     explicit offline queue, conflict policy and sync status UI.

4. Production billing and email
   - Study: Stripe Billing, Creem, Resend.
   - Goal: finish real account configuration, webhook coverage and abuse
     controls before public launch.

5. Growth and measurement
   - Study: Plausible, Umami, Google Search Console, Bing Webmaster.
   - Goal: validate the conversion funnel from SEO tools to sign-up and stay
     creation.
