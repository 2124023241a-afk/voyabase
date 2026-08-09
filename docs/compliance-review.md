# Compliance & Dependency Review

This document defines the recurring review process for Nomad OS so legal,
compliance, and dependency risks stay visible instead of accumulating silently.

## Cadence

- **Quarterly:** compliance rules, partner terms, RLS policies, dependency audit.
- **Before each release:** privacy/terms pages, `.env.example`, disclaimer copy.
- **On demand:** when a government source changes, a partner changes terms, or
  `npm audit` reports a high or critical issue.

## Checklist

### Visa and tax rules

- [ ] Run `npm run validate:rules` and confirm no rule JSON regressions.
- [ ] Re-check `src/data/visa-rules.json` against official government sources.
- [ ] Re-check `src/data/tax-rules.json` against official tax authorities.
- [ ] Re-check country threshold days, tax-year starts and rule windows in the
  `countries` section of `src/data/tax-rules.json`.
- [ ] Re-check the FEIE 330-day calculation assumptions against current IRS
  guidance.
- [ ] Update `updatedAt` on every changed rule.
- [ ] Keep the disclaimer accurate: information only, not legal or tax advice.

### Partner and platform terms

- [ ] Confirm referral programs still allow the current link format.
- [ ] Confirm the displayed partner names and taglines are current.
- [ ] Update `src/lib/partners.ts` when a partner changes terms or exits.
- [ ] Keep `partnerDisclaimer` visible next to referral links.

### Accounts and payments

- [ ] Confirm authenticated users cannot update `profiles.plan` in Supabase.
- [ ] Confirm only the Stripe webhook (service role) writes plan changes.
- [ ] Verify `/api/plan` returns the server-authoritative plan and rejects
  requests without a valid token.
- [ ] Verify Customer Portal cancellation flows update `profiles.plan`.

### Dependencies

- [ ] Run `npm run security`.
- [ ] Upgrade Next.js and other core dependencies when npm advisories require it.
- [ ] Run `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`,
  and `npm run test:e2e` after upgrades.

## Owner

Product/engineering owner is responsible for scheduling the quarterly review
and recording the review date and findings in this file.

Last review: 2026-08-08
