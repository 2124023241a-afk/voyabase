# Security Policy

Voyabase takes data safety seriously. The app is local-first: personal data
stays in the browser unless the user signs in and enables cloud sync.

## Reporting a vulnerability

Do not open a public issue for a security problem. Report it privately to the
maintainer at `support@voyabase.app` and include:

- A short description of the issue.
- The affected endpoint, component, or route.
- Steps to reproduce and the impact you observed.
- Your suggestion for a fix, if you have one.

You can expect an acknowledgement within 3 business days and a detailed
response as soon as the issue is understood.

## Scope

In scope:

- Authentication, authorization, and row-level security.
- Payment, webhook, and privacy-request endpoints.
- Data export, import, backup, and cloud sync.
- Client-side storage keys and PWA/service-worker behavior.
- Server-rendered output, headers, and external resource loading.

Out of scope:

- Design preferences and visual regressions without a security impact.
- Dependency vulnerabilities already reported by `npm audit`.

## Safe handling rules

- Never commit `.env.local` or any real secret.
- Keep `SUPABASE_SERVICE_ROLE_KEY`, Stripe, Creem, and Resend keys server-only.
- Do not log tokens, user data, or webhook payloads.
- Keep `public/.well-known/security.txt` updated with the production domain.
