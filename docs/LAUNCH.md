# Nomad OS Launch Guide

This guide takes the local-first workbench from a working codebase to a paid,
production deployment.

## 1. Production checks

Run every check locally before deploying:

```bash
npm ci
npm run lint
npm run typecheck
npm test
npm run build
npm run test:e2e
npm run security
npm run check:production
```

## 2. Supabase

1. Create a Supabase project.
2. Open the SQL editor and run `supabase/schema.sql`.
3. Enable email auth in Authentication settings.
4. Copy `.env.example` to `.env.local` and set:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://<project>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon-key>
SUPABASE_SERVICE_ROLE_KEY=<service-role-key>
```

## 3. Stripe

1. Create a monthly Pro subscription Price and copy its ID.
2. Set:

```bash
STRIPE_SECRET_KEY=sk_test_...
NEXT_PUBLIC_STRIPE_PRO_PRICE_ID=price_...
STRIPE_WEBHOOK_SECRET=whsec_...
```

3. Deploy once, then configure the webhook:

```text
POST https://<your-domain>/api/stripe/webhook
Events: checkout.session.completed, customer.subscription.created,
        customer.subscription.updated, customer.subscription.deleted
```

4. The Customer Portal is served by `POST /api/portal` and requires a signed-in
   user with a `stripe_customer_id`.

## 4. Resend (optional)

```bash
RESEND_API_KEY=re_...
EMAIL_FROM=Nomad OS <reminders@example.com>
```

Reminder email is authenticated and rate-limited per user.

## 5. Vercel

1. Push the repository to GitHub.
2. Import the repository into Vercel.
3. Add all environment variables from `.env.example`.
4. Set `NEXT_PUBLIC_APP_URL` to the production URL.
5. Deploy and verify:
   - `/` opens the workbench.
   - `/pricing` renders all tiers.
   - Supabase login sends a magic link.
   - Stripe test checkout upgrades `profiles.plan` to `pro`.
   - Cancelling the subscription downgrades the plan to `free`.

## 6. Go-live checklist

- [ ] `npm run check:production` passes.
- [ ] `npm audit` reports no high or critical vulnerabilities.
- [ ] Supabase RLS is applied and `profiles.plan` cannot be edited by users.
- [ ] Stripe webhook is configured for all four subscription events.
- [ ] `/pricing` and `/privacy` / `/terms` are reachable.
- [ ] Service worker is registered in the production build.
- [ ] Security headers and CSP are present on every route.
- [ ] Quarterly compliance review is scheduled per `docs/compliance-review.md`.
