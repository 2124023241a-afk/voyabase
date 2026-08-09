import { NextResponse } from "next/server";

import { getAuthedUser } from "@/lib/server-auth";
import { stripeClient } from "@/lib/stripe";
import { buildCheckoutUrl } from "@/lib/creem";

export async function POST(request: Request) {
  const creemCheckout =
    process.env.CREEM_CHECKOUT_PRO ||
    process.env.NEXT_PUBLIC_CREEM_CHECKOUT_PRO;
  if (creemCheckout) {
    const user = await getAuthedUser(request);
    if (!user) {
      return NextResponse.json(
        { ok: false, code: "UNAUTHORIZED" },
        { status: 401 },
      );
    }
    const url = buildCheckoutUrl(creemCheckout, {
      userId: user.id,
    });
    return NextResponse.json({ ok: true, url });
  }

  const stripe = stripeClient();
  const priceId = process.env.NEXT_PUBLIC_STRIPE_PRO_PRICE_ID;
  if (!stripe || !priceId) {
    return NextResponse.json(
      { ok: false, code: "PAYMENTS_NOT_CONFIGURED" },
      { status: 501 },
    );
  }

  const user = await getAuthedUser(request);
  if (!user) {
    return NextResponse.json(
      { ok: false, code: "UNAUTHORIZED" },
      { status: 401 },
    );
  }

  const body = (await request.json()) as { email?: string };
  const origin = request.headers.get("origin") ?? process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3010";
  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    line_items: [{ price: priceId, quantity: 1 }],
    customer_email: body.email || user.email || undefined,
    client_reference_id: user.id,
    metadata: { userId: user.id },
    success_url: `${origin}/?checkout=success`,
    cancel_url: `${origin}/?checkout=cancel`,
  });

  return NextResponse.json({ ok: true, url: session.url });
}
