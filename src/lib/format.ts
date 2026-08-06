import type { CurrencyCode, Language } from "./types";

export function formatMoney(
  amount: number,
  currency: CurrencyCode,
  language: Language,
): string {
  const locale =
    language === "zh" ? "zh-CN" : language === "ja" ? "ja-JP" : "en-US";
  try {
    const value = new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      currencyDisplay: "narrowSymbol",
    }).format(amount);
    return `${value} ${currency}`;
  } catch {
    return `${amount} ${currency}`;
  }
}

export function formatDate(date: string, language: Language): string {
  const locale =
    language === "zh" ? "zh-CN" : language === "ja" ? "ja-JP" : "en-US";
  try {
    return new Intl.DateTimeFormat(locale, {
      year: "numeric",
      month: "short",
      day: "numeric",
    }).format(new Date(`${date}T00:00:00Z`));
  } catch {
    return date;
  }
}

export function formatTimezoneOffset(timeZone: string): string {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone,
      timeZoneName: "shortOffset",
    }).formatToParts(new Date());
    const offset = parts.find((part) => part.type === "timeZoneName")?.value;
    return offset ? `${timeZone} (${offset})` : timeZone;
  } catch {
    return timeZone;
  }
}
