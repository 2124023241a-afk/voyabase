import { NextResponse } from "next/server";

import {
  CURRENCIES,
  FALLBACK_USD_RATES,
  type UsdRateTable,
} from "@/lib/finance";

export const revalidate = 3600;

function cacheHeaders(seconds: number) {
  return {
    "Cache-Control": `public, s-maxage=${seconds}, stale-while-revalidate=86400`,
  };
}

export async function GET() {
  const targets = CURRENCIES.join(",");
  try {
    const response = await fetch(
      `https://api.frankfurter.app/latest?from=USD&to=${targets}`,
      {
        next: { revalidate: 3600 },
        signal: AbortSignal.timeout(4000),
      },
    );
    if (!response.ok) throw new Error(`Frankfurter ${response.status}`);
    const data = (await response.json()) as {
      rates?: Partial<UsdRateTable>;
    };
    const rates: UsdRateTable = { ...FALLBACK_USD_RATES, ...data.rates };
    return NextResponse.json(
      { ok: true, source: "live", rates },
      { headers: cacheHeaders(3600) },
    );
  } catch {
    return NextResponse.json(
      {
        ok: true,
        source: "fallback",
        rates: FALLBACK_USD_RATES,
      },
      { headers: cacheHeaders(300) },
    );
  }
}
