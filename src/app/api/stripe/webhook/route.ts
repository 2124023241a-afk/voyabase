import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import Stripe from "stripe";

import { stripeClient } from "@/lib/stripe";

export async function POST(request: Request) {
  const stripe = stripeClient();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!stripe || !secret || !url || !serviceKey) {
    return NextResponse.json({ ok: false }, { status: 501 });
  }

  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    const payload = await request.text();
    event = stripe.webhooks.constructEvent(payload, signature, secret);
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const admin = createClient(url, serviceKey);

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    const userId = session.metadata?.userId ?? session.client_reference_id;
    const organizationId = session.metadata?.organizationId;
    const expectedPrice =
      session.metadata?.mode === "employer"
        ? process.env.NEXT_PUBLIC_STRIPE_EMPLOYER_PRICE_ID
        : process.env.NEXT_PUBLIC_STRIPE_PRO_PRICE_ID;
    const paid = session.payment_status === "paid";
    const priceMatches =
      !expectedPrice || session.metadata?.priceId === expectedPrice;
    if (session.metadata?.mode === "employer" && organizationId && userId) {
      if (paid && priceMatches) {
        const { error: orgError } = await admin
          .from("organizations")
          .update({
            billing_plan: "employer",
            stripe_customer_id:
              typeof session.customer === "string"
                ? session.customer
                : null,
            stripe_subscription_id:
              typeof session.subscription === "string"
                ? session.subscription
                : null,
            updated_at: new Date().toISOString(),
          })
          .eq("id", organizationId);
        if (orgError) {
          return NextResponse.json({ ok: false }, { status: 500 });
        }
        await admin.from("profiles").upsert({
          id: userId,
          plan: "pro",
          stripe_customer_id:
            typeof session.customer === "string" ? session.customer : null,
          stripe_subscription_id:
            typeof session.subscription === "string"
              ? session.subscription
              : null,
          updated_at: new Date().toISOString(),
        });
      }
    }
    if (userId && session.metadata?.mode !== "employer") {
      if (paid && priceMatches) {
        await admin.from("profiles").upsert({
          id: userId,
          plan: "pro",
          stripe_customer_id:
            typeof session.customer === "string" ? session.customer : null,
          stripe_subscription_id:
            typeof session.subscription === "string"
              ? session.subscription
              : null,
          updated_at: new Date().toISOString(),
        });
      }
    }
  }

  if (
    event.type === "customer.subscription.created" ||
    event.type === "customer.subscription.updated" ||
    event.type === "customer.subscription.deleted"
  ) {
    const subscription = event.data.object as Stripe.Subscription;
    const customerId = subscription.customer;
    const isActive =
      subscription.status === "active" || subscription.status === "trialing";
    const { error } = await admin
      .from("profiles")
      .update({
        plan: isActive ? "pro" : "free",
        stripe_subscription_id: subscription.id,
        updated_at: new Date().toISOString(),
      })
      .eq("stripe_customer_id", customerId);
    if (error) {
      return NextResponse.json({ ok: false }, { status: 500 });
    }

    const organizationFields = {
      billing_plan: isActive ? "employer" : "free",
      stripe_subscription_id: subscription.id,
      updated_at: new Date().toISOString(),
    };
    const { error: orgError } = await admin
      .from("organizations")
      .update(organizationFields)
      .eq("stripe_subscription_id", subscription.id);
    if (orgError) {
      return NextResponse.json({ ok: false }, { status: 500 });
    }
    const { error: orgByCustomerError } = await admin
      .from("organizations")
      .update(organizationFields)
      .eq("stripe_customer_id", customerId);
    if (orgByCustomerError) {
      return NextResponse.json({ ok: false }, { status: 500 });
    }
  }

  const { error: recordError } = await admin
    .from("stripe_events")
    .insert({ event_id: event.id });
  if (recordError?.code === "23505") {
    return NextResponse.json({ ok: true });
  }
  if (recordError) {
    return NextResponse.json({ ok: false }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
