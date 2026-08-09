import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

import { getAuthedUser } from "@/lib/server-auth";
import { stripeClient } from "@/lib/stripe";
import { creemPortalUrl } from "@/lib/creem";

export async function POST(request: Request) {
  const stripe = stripeClient();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!stripe || !url || !serviceKey) {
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

  const admin = createClient(url, serviceKey);
  const { data: profile } = await admin
    .from("profiles")
    .select("provider, stripe_customer_id, creem_subscription_id")
    .eq("id", user.id)
    .maybeSingle();
  if (profile?.provider === "creem" || profile?.creem_subscription_id) {
    return NextResponse.json({ ok: true, url: creemPortalUrl() });
  }
  if (!profile?.stripe_customer_id) {
    return NextResponse.json(
      { ok: false, code: "NO_SUBSCRIPTION" },
      { status: 404 },
    );
  }

  const origin =
    request.headers.get("origin") ??
    process.env.NEXT_PUBLIC_APP_URL ??
    "http://localhost:3011";
  const session = await stripe.billingPortal.sessions.create({
    customer: profile.stripe_customer_id,
    return_url: `${origin}/finance`,
  });

  return NextResponse.json({ ok: true, url: session.url });
}
