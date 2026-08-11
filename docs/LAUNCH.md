# Voyabase Launch Guide

This guide takes the local-first workbench from a working codebase to a paid,
production deployment. Account steps that need a real provider account are
listed as TODO items; no keys or domains are stored in this repository.

## 1. Production checks

All of the following pass in the current codebase:

```bash
npm run lint
npm run typecheck
npm test
npm run build
npm run validate:data
npm run validate:rules
npm run security
npm run check:production
npm run test:e2e
```

`npm run check:production` accepts either a Creem-first or Stripe-first setup:

- Creem mode requires `NEXT_PUBLIC_CREEM_CHECKOUT_PRO`, `CREEM_API_KEY`,
  `CREEM_WEBHOOK_SECRET` and `CREEM_PRO_PRODUCT_IDS`.
- Stripe mode requires `STRIPE_SECRET_KEY`, `NEXT_PUBLIC_STRIPE_PRO_PRICE_ID`
  and `STRIPE_WEBHOOK_SECRET`.
- Both modes require Supabase credentials and `NEXT_PUBLIC_APP_URL`; the app
  URL must be `https` and must not point to localhost.

## 2. Supabase

1. Create a Supabase project (EU region recommended).
2. Run `supabase/schema.sql` in the SQL editor.
3. Enable email magic link auth in Authentication settings.
4. Copy `.env.example` to `.env.local` and set:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://<project>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon-key>
SUPABASE_SERVICE_ROLE_KEY=<service-role-key>
```

5. Verify RLS: authenticated users can read their own `profiles` row but there
   is no update policy, so `profiles.plan` cannot be edited from the client.
   The schema guard is covered by `src/lib/schema.test.ts`.
6. Verify the local -> cloud switch: data written while signed out is pushed
   to `user_state` after the first sign-in. Covered by
   `src/lib/data-store/supabase.test.ts`.

## 3. Creem (personal stage, recommended)

1. Create a Creem account and a Pro product with monthly and yearly prices.
2. Point checkout at the product you want to sell first:

```bash
CREEM_API_KEY=creem_...
CREEM_WEBHOOK_SECRET=whsec_...
CREEM_PRO_PRODUCT_IDS=prod_...
CREEM_CHECKOUT_PRO=https://creem.io/payment/prod_...
NEXT_PUBLIC_CREEM_CHECKOUT_PRO=https://creem.io/payment/prod_...
```

3. Register the webhook:

```text
POST https://<your-domain>/api/webhooks/creem
```

4. The webhook maps `metadata[userId]` to `profiles.plan = pro`. Keep
   `CREEM_PRO_PRODUCT_IDS` in sync with the monthly and yearly product ids.
5. Customer Portal is served by `POST /api/portal`; Creem orders can also be
   managed at `CREEM_CUSTOMER_PORTAL_URL`.
6. Reproduce the payment loop with test cards and record the result in
   `docs/PAYMENT-TEST.md`.

## 4. Stripe (company stage)

1. Create a monthly Pro subscription Price.
2. Set:

```bash
STRIPE_SECRET_KEY=sk_test_...
NEXT_PUBLIC_STRIPE_PRO_PRICE_ID=price_...
STRIPE_WEBHOOK_SECRET=whsec_...
```

3. Register the Stripe webhook:

```text
POST https://<your-domain>/api/stripe/webhook
Events: checkout.session.completed, customer.subscription.created,
        customer.subscription.updated, customer.subscription.deleted
```

4. `POST /api/portal` opens Stripe Customer Portal for signed-in users with a
   `stripe_customer_id`.

## 4.5 Employer Mode

1. Create an Employer 5-seat product in Creem (or a matching Stripe price) and
   set:

```bash
CREEM_EMPLOYER_PRODUCT_IDS=prod_employer_monthly,prod_employer_annual
NEXT_PUBLIC_CREEM_CHECKOUT_EMPLOYER=https://creem.io/payment/prod_employer
```

2. Employer checkout sends `metadata[mode]=employer` and
   `metadata[organizationId]`. The Creem webhook upgrades
   `organizations.billing_plan` to `employer` and keeps the owner's
   `profiles.plan` at `pro`.
3. Signed-in owners manage organizations through `/team`; members accept
   invites at `/invite/[token]` and choose shared fields. The owner only
   receives the fields returned by
   `GET /api/team/organizations/[id]/members/[memberId]/snapshot`.
4. Apply `supabase/schema.sql` to create `organizations`,
   `organization_members` and `organization_invites` with RLS.

## 5. Resend (optional)

```bash
RESEND_API_KEY=re_...
EMAIL_FROM=Voyabase <reminders@<your-domain>>
PRIVACY_REQUESTS_NOTIFY_EMAIL=support@<your-domain>
```

Without these keys, reminder email and privacy-request notifications degrade
to clear error messages and never crash the app.

## 6. Site identity and analytics

```bash
NEXT_PUBLIC_SUPPORT_EMAIL=support@<your-domain>
NEXT_PUBLIC_LEGAL_ENTITY=<Founder or company name>

# Optional, privacy-friendly analytics, activated only after cookie consent.
NEXT_PUBLIC_ANALYTICS_PROVIDER=plausible
NEXT_PUBLIC_ANALYTICS_DOMAIN=<your-domain>
```

For Umami, set `NEXT_PUBLIC_ANALYTICS_PROVIDER=umami`,
`NEXT_PUBLIC_UMAMI_URL` and `NEXT_PUBLIC_UMAMI_WEBSITE_ID`.

## 7. Vercel

1. Push the repository to GitHub.
2. Import the repository into Vercel.
3. Add all environment variables from `.env.example`.
4. Set `NEXT_PUBLIC_APP_URL` to the production `https` URL.
5. Deploy and verify:
   - `/` opens the workbench.
   - `/pricing`, `/privacy`, `/terms`, `/tools/*` and `/cities/*` render.
   - `sitemap.xml` and `robots.txt` use the production domain.
   - Supabase login sends a magic link.
   - Creem or Stripe test checkout upgrades `profiles.plan` to `pro`.
   - Cancelling the subscription downgrades the plan to `free`.

## 8. Search engines

1. Verify the domain in Google Search Console and Bing Webmaster Tools.
2. Submit `https://<your-domain>/sitemap.xml` in both consoles.
3. Keep the generated sitemap in CI by running `npm run build` and checking
   `public/sitemap.xml` output during deployment.

## 9. Go-live checklist

- [x] `npm run lint`, `typecheck`, `test`, `build`, `validate:*`, `security`
      and `test:e2e` pass.
- [x] Production env check supports Creem-first and Stripe-first modes.
- [x] Supabase RLS prevents authenticated users from editing `profiles.plan`.
- [x] Privacy and Terms pages render localized contact information.
- [x] Privacy-friendly analytics is consent-gated and disabled by default.
- [ ] `npm run check:production` passes with real production env vars.
- [ ] Supabase project exists, schema is applied and email auth is enabled.
- [ ] Creem products (monthly + yearly), webhook and portal are configured.
- [ ] `docs/PAYMENT-TEST.md` has been reproduced with a test purchase.
- [ ] Resend keys and a real `EMAIL_FROM` are configured (optional).
- [ ] Domain DNS points to Vercel and HTTPS works.
- [ ] Search Console and Bing verify the domain and sitemap.
- [ ] Seed users have completed sign-up and the first paid checkout.
