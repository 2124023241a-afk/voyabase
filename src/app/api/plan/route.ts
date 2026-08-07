import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

import { getAuthedUser } from "@/lib/server-auth";

export async function GET(request: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    return NextResponse.json({
      ok: true,
      source: "demo",
      plan: "free",
    });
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
    .select("plan")
    .eq("id", user.id)
    .maybeSingle();

  return NextResponse.json({
    ok: true,
    source: "server",
    plan: profile?.plan === "pro" ? "pro" : "free",
  });
}
