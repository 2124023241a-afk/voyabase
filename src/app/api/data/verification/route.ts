import { NextResponse } from "next/server";

import { clientIp, rateLimit } from "@/lib/http-security";
import visaRulesJson from "../../../../data/visa-rules.json";
import taxRulesJson from "../../../../data/tax-rules.json";

const IP_LIMIT = 60;
const IP_WINDOW_MS = 60 * 60 * 1000;

export async function GET(request: Request) {
  const ip = clientIp(request);
  if (ip && !rateLimit(`verification:${ip}`, IP_LIMIT, IP_WINDOW_MS)) {
    return NextResponse.json(
      { ok: false, code: "RATE_LIMITED" },
      { status: 429 },
    );
  }

  const report = {
    generatedAt: new Date().toISOString(),
    visaRules: visaRulesJson,
    taxRules: taxRulesJson,
  };

  return new NextResponse(JSON.stringify(report, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="voyabase-rules-verification.json"',
      "Cache-Control": "no-store",
    },
  });
}