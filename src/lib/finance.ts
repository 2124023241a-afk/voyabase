import type { CurrencyCode } from "./types";

export type UsdRateTable = Record<CurrencyCode, number>;

export const CURRENCIES: CurrencyCode[] = [
  "USD",
  "EUR",
  "CNY",
  "THB",
  "JPY",
  "GBP",
  "AUD",
  "CAD",
  "SGD",
  "KRW",
];

export const FALLBACK_USD_RATES: UsdRateTable = {
  USD: 1,
  EUR: 0.92,
  CNY: 7.2,
  THB: 35.5,
  JPY: 152,
  GBP: 0.79,
  AUD: 1.52,
  CAD: 1.36,
  SGD: 1.34,
  KRW: 1360,
};

export function convertWithUsdRates(
  amount: number,
  from: CurrencyCode,
  to: CurrencyCode,
  rates: UsdRateTable,
): number {
  if (from === to) return amount;
  const fromRate = rates[from];
  const toRate = rates[to];
  if (
    !Number.isFinite(fromRate) ||
    fromRate <= 0 ||
    !Number.isFinite(toRate) ||
    toRate <= 0
  ) {
    return amount;
  }
  const converted = (amount / fromRate) * toRate;
  return Math.round(converted * 100) / 100;
}

let cachedUsdRates: Promise<UsdRateTable> | null = null;

export async function fetchUsdRates(): Promise<UsdRateTable> {
  const targets = Object.keys(FALLBACK_USD_RATES).join(",");
  try {
    const response = await fetch(
      `https://api.frankfurter.app/latest?from=USD&to=${targets}`,
      { signal: AbortSignal.timeout(4000) },
    );
    if (!response.ok) throw new Error(`Frankfurter ${response.status}`);
    const data = (await response.json()) as {
      rates?: Partial<Record<CurrencyCode, number>>;
    };
    const merged: UsdRateTable = { ...FALLBACK_USD_RATES, ...data.rates };
    return merged;
  } catch {
    return FALLBACK_USD_RATES;
  }
}

export function getUsdRates(): Promise<UsdRateTable> {
  if (!cachedUsdRates) {
    cachedUsdRates = fetchUsdRates();
  }
  return cachedUsdRates;
}
