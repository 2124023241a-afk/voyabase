import { NextResponse } from "next/server";

import { buildCheckoutUrl } from "@/lib/creem";
import { readJson } from "@/lib/http-security";
import { getAuthedUser } from "@/lib/server-auth";
import { stripeClient } from "@/lib/stripe";
import {
  requireOrganizationOwner,
  teamAdminClient,
} from "@/lib/team-admin";

export async function POST(request: Request) {
  const admin = teamAdminClient();
  if (!admin) {
    return NextResponse.json(
      { ok: false, code: "ACCOUNT_NOT_CONFIGURED" },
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
  const body = (await readJson(request)) as {
    organizationId?: string;
    email?: string;
  } | null;
  if (!body) {
    return NextResponse.json(
      { ok: false, code: "INVALID_BODY" },
      { status: 400 },
    );
  }
  if (!body.organizationId) {
    return NextResponse.json(
      { ok: false, code: "ORGANIZATION_REQUIRED" },
      { status: 400 },
    );
  }
  const org = await requireOrganizationOwner(
    admin,
    body.organizationId,
    user.id,
  );
  if (!org) {
    return NextResponse.json(
      { ok: false, code: "FORBIDDEN" },
      { status: 403 },
    );
  }

  const creemCheckout =
    process.env.CREEM_CHECKOUT_EMPLOYER ||
    process.env.NEXT_PUBLIC_CREEM_CHECKOUT_EMPLOYER;
  if (creemCheckout) {
    return NextResponse.json({
      ok: true,
      url: buildCheckoutUrl(creemCheckout, {
        userId: user.id,
        mode: "employer",
        organizationId: body.organizationId,
      }),
    });
  }

  const stripe = stripeClient();
  const priceId = process.env.NEXT_PUBLIC_STRIPE_EMPLOYER_PRICE_ID;
  if (!stripe || !priceId) {
    return NextResponse.json(
      { ok: false, code: "PAYMENTS_NOT_CONFIGURED" },
      { status: 501 },
    );
  }
  const origin =
    process.env.NEXT_PUBLIC_APP_URL ?? new URL(request.url).origin;
  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    line_items: [{ price: priceId, quantity: 1 }],
    customer_email: body.email || user.email || undefined,
    client_reference_id: user.id,
    metadata: {
      userId: user.id,
      mode: "employer",
      organizationId: body.organizationId,
      priceId,
    },
    success_url: `${origin}/team?checkout=success`,
    cancel_url: `${origin}/team?checkout=cancel`,
  });

  return NextResponse.json({ ok: true, url: session.url });
}
