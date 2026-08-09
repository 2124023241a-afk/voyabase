# Nomad OS Privacy Operations

Last updated: 2026-08-09

This document supports the public Privacy Policy with operational details for
serving EU and US customers. Replace the values below from the production
environment variables before launch; no real identity or domain is committed
to the repository.

## 1. Controller

- Name: `NEXT_PUBLIC_LEGAL_ENTITY` (TODO: real founder or company name)
- Contact: `NEXT_PUBLIC_SUPPORT_EMAIL` (TODO: real support inbox)
- Domain: `NEXT_PUBLIC_APP_URL` (TODO: production https domain)

The public `/privacy` and `/terms` pages render these values from the same
environment variables, so updating the deployment replaces the placeholders on
all localized pages.

## 2. Data map

| Data category | Examples | Purpose | Legal basis |
|---|---|---|---|
| Workbench data | stays, transactions, settings | provide the core product | contract |
| Account | email, auth identity | sign-in, plan sync | contract |
| Billing | order email, plan, subscription IDs | entitlement enforcement | contract, legal obligation |
| City/weather | requested locations | public tools | legitimate interest |
| Technical | server logs, IP, user agent | security, debugging | legitimate interest |

## 3. Storage model

- Default: all user data stays in the browser (localStorage) and never leaves
  the device.
- Signed-in mode: data syncs to Supabase in the region you select (US or EU).
- Financial and visa calculations are derived locally; the app is a planning
  tool, not tax or legal advice.

## 4. Retention

- Local data: controlled entirely by the user; export/restore is built in.
- Supabase data: until account deletion or a deletion request.
- Billing records: required by tax law for the applicable statutory period.
- Server logs: 30 days.
- Privacy requests: until resolved plus 1 year.

## 5. Subprocessors and DPAs

| Provider | Role | Region | DPA/legal basis |
|---|---|---|---|
| Vercel | hosting, edge delivery | US/EU | Vercel DPA |
| Supabase | database, auth, email magic links | US/EU | Supabase DPA |
| Creem | Merchant of Record, payments | global | Creem terms/DPA |
| Stripe | fallback payments | US/EU | Stripe DPA |
| Resend | reminder email | US/EU | Resend DPA |
| Open-Meteo | weather data | EU | public API terms |

## 6. Data subject requests

Users can submit requests through `/privacy` (PrivacyRequestForm) or email
support.

Workflow:

1. Verify identity using the email on file.
2. Acknowledge within 5 working days (GDPR) or 10 days (CCPA).
3. Fulfil within 30 days (GDPR) or 45 days (CCPA); extendable once with notice.
4. Record the outcome against the request reference in `privacy_requests`.

Local data is user-controlled; for signed-in data, deletion can be performed
from the workbench or through the request form.

When `RESEND_API_KEY`, `EMAIL_FROM` and `PRIVACY_REQUESTS_NOTIFY_EMAIL` are
configured, the request route sends a best-effort notification email after the
row is inserted. Notification failure never blocks the request.

## 7. Incident response

- Contain: revoke access, rotate keys, snapshot logs.
- Assess: determine categories and number of affected EU/UK residents.
- Notify: competent authority within 72 hours when required; notify affected
  individuals without undue delay; follow applicable US state breach-notification
  laws.
- Review: document root cause and preventive measures.
