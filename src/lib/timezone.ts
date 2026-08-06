import type { Language, Stay } from "./types";

const COUNTRY_TIMEZONES: Record<string, string> = {
  TH: "Asia/Bangkok",
  PT: "Europe/Lisbon",
  JP: "Asia/Tokyo",
  US: "America/New_York",
  GB: "Europe/London",
  DE: "Europe/Berlin",
  FR: "Europe/Paris",
  ES: "Europe/Madrid",
  IT: "Europe/Rome",
  NL: "Europe/Amsterdam",
  SG: "Asia/Singapore",
  MY: "Asia/Kuala_Lumpur",
  ID: "Asia/Jakarta",
  VN: "Asia/Ho_Chi_Minh",
  KR: "Asia/Seoul",
  AU: "Australia/Sydney",
  CA: "America/Toronto",
  MX: "America/Mexico_City",
  BR: "America/Sao_Paulo",
  AR: "America/Argentina/Buenos_Aires",
};

export function timezoneForStay(stay: Stay, fallback: string): string {
  const key = stay.countryCode.toUpperCase();
  return COUNTRY_TIMEZONES[key] ?? fallback;
}

export function formatTimeInTimezone(
  timeZone: string,
  date: Date,
  language: Language,
): string {
  const locale =
    language === "zh" ? "zh-CN" : language === "ja" ? "ja-JP" : "en-US";
  const options: Intl.DateTimeFormatOptions = {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone,
  };
  try {
    return new Intl.DateTimeFormat(locale, options).format(date);
  } catch {
    return new Intl.DateTimeFormat(locale, {
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).format(date);
  }
}
