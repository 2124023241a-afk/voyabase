# Nomad OS Payment Test

This document is the reproducible test script for the Pro subscription loop.
It uses placeholder values only; replace them with real project values and
record each result in the table at the end.

## Preconditions

- Deployed app or a dev server reachable from the payment provider's webhook.
- Supabase configured with `supabase/schema.sql` applied and email auth enabled.
- A test account signed in through the app's magic link flow.
- Creem mode variables set:

```text
NEXT_PUBLIC_CREEM_CHECKOUT_PRO=https://creem.io/payment/prod_<monthly-or-yearly>
CREEM_API_KEY=creem_<key>
CREEM_WEBHOOK_SECRET=whsec_<secret>
CREEM_PRO_PRODUCT_IDS=prod_<monthly>,prod_<yearly>
```

- Or Stripe mode variables set:

```text
NEXT_PUBLIC_STRIPE_PRO_PRICE_ID=price_<monthly>
STRIPE_SECRET_KEY=sk_test_<key>
STRIPE_WEBHOOK_SECRET=whsec_<secret>
```

## 1. Create the Pro products

Creem:

- [ ] Create a Pro product with a monthly price.
- [ ] Create a Pro product with a yearly price (for example 2 months free).
- [ ] Copy both product IDs into `CREEM_PRO_PRODUCT_IDS`.
- [ ] Copy the checkout link for the product you sell first into
      `NEXT_PUBLIC_CREEM_CHECKOUT_PRO`.
- [ ] Enable test mode / test cards in the Creem dashboard.

Stripe (company stage):

- [ ] Create a monthly Pro subscription price.
- [ ] Set `NEXT_PUBLIC_STRIPE_PRO_PRICE_ID` to that price.
- [ ] Enable test mode.

## 2. Configure webhooks

Creem:

```text
POST https://<your-domain>/api/webhooks/creem
```

Stripe:

```text
POST https://<your-domain>/api/stripe/webhook
Events: checkout.session.completed, customer.subscription.created,
        customer.subscription.updated, customer.subscription.deleted
```

For local testing, expose the local dev server with a tunnel and use the
tunnel URL as the webhook endpoint.

## 3. Purchase and upgrade

1. Open `https://<your-domain>/` and sign in with a test email.
2. Confirm the plan is Free and free limits are enforced.
3. Open the upgrade dialog from the workbench or `/pricing`.
4. Start checkout.
5. Complete the test purchase with the provider's test card.
6. Return to `https://<your-domain>/?checkout=success`.

Expected:

- `profiles.plan` becomes `pro` after the webhook processes the event.
- The workbench shows Pro features and the upgrade dialog is no longer shown.
- `GET /api/plan` with the user's access token returns `source: "server"`,
  `plan: "pro"`.

## 4. Cancel and downgrade

1. Open the Customer Portal from the workbench.
2. Cancel the subscription.
3. Wait for the provider webhook (`subscription.canceled` for Creem,
   `customer.subscription.deleted` for Stripe).

Expected:

- `profiles.plan` becomes `free`.
- The workbench returns to Free limits after reload.

## 5. Refund and downgrade

1. Refund the test order in the provider dashboard.
2. Wait for the provider webhook that reflects the refund/expiry.

Expected:

- `profiles.plan` stays or becomes `free`.
- No orphaned Pro entitlement remains in the UI or in `profiles`.

## 6. Result log

| Date | Test email | Product | Order ID | Purchase | Cancel | Refund | Downgrade | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
|  |  |  |  |  |  |  |  |  |
