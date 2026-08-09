// Creem webhook payloads are external JSON without generated types.
/* eslint-disable @typescript-eslint/no-explicit-any */

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

import { isCreemProduct, verifyCreemWebhook } from "@/lib/creem";

interface CreemEvent {
  id: string;
  eventType: string;
  created_at?: number;
  object: Record<string, any>;
}

function metadataOf(obj: Record<string, any> | undefined): Record<string, string> {
  return obj?.metadata || {};
}

function productIdOf(obj: Record<string, any> | undefined): string {
  if (!obj) return "";
  if (typeof obj.product === "string") return obj.product;
  return obj.product?.id || obj.order?.product || "";
}

async function updateProfile(
  admin: any,
  userId: string,
  fields: Record<string, string | null>,
) {
  const { error } = await admin.from("profiles").upsert({
    id: userId,
    updated_at: new Date().toISOString(),
    ...fields,
  });
  if (error) throw error;
}

async function activateProfile(
  admin: any,
  obj: Record<string, any>,
) {
  const metadata = metadataOf(obj);
  const userId = metadata.userId;
  if (!userId) return;

  const productId = productIdOf(obj);
  if (productId && !isCreemProduct(productId)) return;

  const subscription = obj.subscription || obj;
  await updateProfile(admin, userId, {
    plan: "pro",
    provider: "creem",
    creem_subscription_id: subscription?.id || null,
    creem_customer_id: obj.customer?.id || null,
    creem_product_id: productId || null,
  });
}

async function deactivateProfile(
  admin: any,
  obj: Record<string, any>,
  plan = "free",
) {
  const metadata = metadataOf(obj);
  const userId = metadata.userId;
  if (!userId) {
    const customerId = obj.customer?.id;
    if (customerId) {
      const { error: updateError } = await admin
        .from("profiles")
        .update({
          plan,
          updated_at: new Date().toISOString(),
        })
        .eq("creem_customer_id", customerId);
      if (updateError) throw updateError;
    }
    return;
  }
  await updateProfile(admin, userId, { plan });
}

export async function POST(req: NextRequest) {
  const payload = await req.text();
  const signature = req.headers.get("creem-signature") ?? "";
  if (!verifyCreemWebhook(payload, signature)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  let event: CreemEvent;
  try {
    event = JSON.parse(payload) as CreemEvent;
  } catch {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    return NextResponse.json({ error: "Not configured" }, { status: 503 });
  }
  const admin = createClient(url, serviceKey);

  try {
    const { error: duplicateError } = await admin
      .from("stripe_events")
      .insert({ event_id: event.id });
    if (duplicateError?.code === "23505") {
      return NextResponse.json({ ok: true });
    }
    if (duplicateError) {
      return NextResponse.json({ error: "Duplicate check failed" }, { status: 500 });
    }

    switch (event.eventType) {
      case "checkout.completed":
      case "subscription.active":
      case "subscription.paid":
        await activateProfile(admin, event.object);
        break;
      case "subscription.canceled":
      case "subscription.expired":
        await deactivateProfile(admin, event.object);
        break;
      case "subscription.past_due":
        await deactivateProfile(admin, event.object);
        break;
    }
  } catch {
    return NextResponse.json({ error: "Webhook error" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
