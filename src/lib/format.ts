import type { CurrencyCode, Language } from "./types";

function localeFor(language: Language): string {
  return language === "zh" ? "zh-CN" : language === "ja" ? "ja-JP" : "en-US";
}

const moneyFormatters = new Map<string, Intl.NumberFormat>();

export function formatMoney(
  amount: number,
  currency: CurrencyCode,
  language: Language,
): string {
  const locale = localeFor(language);
  const key = `${locale}:${currency}`;
  let formatter = moneyFormatters.get(key);
  if (!formatter) {
    formatter = new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      currencyDisplay: "narrowSymbol",
    });
    moneyFormatters.set(key, formatter);
  }
  try {
    return `${formatter.format(amount)} ${currency}`;
  } catch {
    return `${amount} ${currency}`;
  }
}

const dateFormatters = new Map<string, Intl.DateTimeFormat>();

export function formatDate(date: string, language: Language): string {
  const locale = localeFor(language);
  let formatter = dateFormatters.get(locale);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(locale, {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
    dateFormatters.set(locale, formatter);
  }
  try {
    return formatter.format(new Date(`${date}T00:00:00Z`));
  } catch {
    return date;
  }
}

const offsetFormatters = new Map<string, Intl.DateTimeFormat>();

export function formatTimezoneOffset(timeZone: string): string {
  let formatter = offsetFormatters.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-US", {
      timeZone,
      timeZoneName: "shortOffset",
    });
    offsetFormatters.set(timeZone, formatter);
  }
  try {
    const parts = formatter.formatToParts(new Date());
    const offset = parts.find((part) => part.type === "timeZoneName")?.value;
    return offset ? `${timeZone} (${offset})` : timeZone;
  } catch {
    return timeZone;
  }
}
