import { NextResponse } from "next/server";

import { stripeClient } from "@/lib/stripe";

export async function POST(request: Request) {
  const stripe = stripeClient();
  const priceId = process.env.NEXT_PUBLIC_STRIPE_PRO_PRICE_ID;
  if (!stripe || !priceId) {
    return NextResponse.json(
      { ok: false, code: "PAYMENTS_NOT_CONFIGURED" },
      { status: 501 },
    );
  }

  const body = (await request.json()) as { email?: string; userId?: string };
  const origin = request.headers.get("origin") ?? process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3010";
  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    line_items: [{ price: priceId, quantity: 1 }],
    customer_email: body.email || undefined,
    client_reference_id: body.userId || undefined,
    metadata: { userId: body.userId ?? "" },
    success_url: `${origin}/?checkout=success`,
    cancel_url: `${origin}/?checkout=cancel`,
  });

  return NextResponse.json({ ok: true, url: session.url });
}
