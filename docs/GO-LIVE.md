# Voyabase Go-Live Checklist

Use this as the final pre-launch runbook. Every value below is a TODO; fill in
real domains, emails and keys only in the deployment environment, never in git.

## 1. Identity and domain

- [ ] Buy/verify the production domain, for example `https://nomad.example.com`.
- [ ] Set `NEXT_PUBLIC_APP_URL=https://<your-domain>`.
- [ ] Set `NEXT_PUBLIC_SUPPORT_EMAIL=support@<your-domain>`.
- [ ] Set `NEXT_PUBLIC_LEGAL_ENTITY=<Founder or company name>`.
- [ ] Replace placeholders in `public/.well-known/security.txt`.
- [ ] Confirm `/privacy` and `/terms` render the correct controller, contact
      and domain in English, Chinese and Japanese.

## 2. DNS and Vercel

- [ ] Point the domain to Vercel (CNAME to `cname.vercel-dns.com` for a
      subdomain, or the A/AAAA records Vercel shows for an apex domain).
- [ ] Import the repository into Vercel.
- [ ] Add every variable from `.env.example` to the production environment.
- [ ] Set `NEXT_PUBLIC_APP_URL` to the production `https` URL.
- [ ] Deploy and confirm HTTPS is active.
- [ ] Confirm `https://<your-domain>/robots.txt` and
      `https://<your-domain>/sitemap.xml` resolve.

## 3. Supabase

- [ ] Create a Supabase project, preferably in the EU region.
- [ ] Run `supabase/schema.sql`.
- [ ] Enable email magic link authentication.
- [ ] Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
      `SUPABASE_SERVICE_ROLE_KEY`.
- [ ] Create a test account and confirm local data migrates to `user_state`
      on first sign-in.
- [ ] Confirm `profiles.plan` cannot be edited from the client.

## 4. Payments

- [ ] Creem: create monthly and yearly Pro products.
- [ ] Creem: set `CREEM_*` and `NEXT_PUBLIC_CREEM_CHECKOUT_PRO`.
- [ ] Register `POST /api/webhooks/creem`.
- [ ] Complete `docs/PAYMENT-TEST.md` and record results.
- [ ] Or Stripe: create the Pro price, set `STRIPE_*`, register the webhook.
- [ ] Test Customer Portal open, cancel and refund flows.

## 5. Email (optional but recommended)

- [ ] Set `RESEND_API_KEY`, real `EMAIL_FROM`,
      `PRIVACY_REQUESTS_NOTIFY_EMAIL`.
- [ ] Verify reminder email, privacy-request notification and per-user rate
      limiting.
- [ ] Verify unconfigured mode still shows graceful errors.

## 6. Search engines

- [ ] Google Search Console: add the domain property and verify DNS.
- [ ] Bing Webmaster Tools: import or verify the domain.
- [ ] Submit `https://<your-domain>/sitemap.xml`.
- [ ] Submit `https://<your-domain>/robots.txt` for review if needed.
- [ ] After a few days, check indexed pages for `/pricing`, `/privacy`,
      `/terms`, `/tools/*` and `/cities/*`.

## 7. Privacy-friendly analytics

- [ ] Plausible: create a site for the production domain and set
      `NEXT_PUBLIC_ANALYTICS_PROVIDER=plausible`,
      `NEXT_PUBLIC_ANALYTICS_DOMAIN=<your-domain>`.
- [ ] Or Umami: set `NEXT_PUBLIC_ANALYTICS_PROVIDER=umami`,
      `NEXT_PUBLIC_UMAMI_URL`, `NEXT_PUBLIC_UMAMI_WEBSITE_ID`.
- [ ] Confirm no analytics request is sent before cookie consent.
- [ ] Confirm the funnel events appear after acceptance:
      `signup_magic_link_sent`, `stay_created`, `transaction_added`,
      `open_pricing`, `checkout_started`, `checkout_completed`.

## 8. Seed users

- [ ] Recruit 10-15 seed users from personal networks and nomad communities.
- [ ] Offer a founding-member discount, for example yearly at 50% off.
- [ ] Complete 5 fifteen-minute interviews from first visit to first stay.
- [ ] Track funnel: sign-up, create stay, add transaction, open pricing,
      start checkout.
- [ ] Fix the top 3 friction points before the public launch.

## 9. Product Hunt

- [ ] Write the one-line positioning.
- [ ] Record a 60-second demo video.
- [ ] Prepare first-screen screenshots of the workbench and tools.
- [ ] Write launch copy and tags.
- [ ] Prepare the first Founder comment.
- [ ] Ask seed users to publish honest reviews on launch day.
- [ ] Schedule launch on a weekday at 23:00-24:00 Beijing time.
- [ ] Reply to every comment within 24 hours.

## 10. Final gate

- [ ] `npm run check:production` passes with production env.
- [ ] `npm run security` reports no high or critical vulnerabilities.
- [ ] Full e2e suite passes against the deployed app.
- [ ] Billing webhook is live and test orders were completed.
- [ ] Compliance review is scheduled quarterly.
