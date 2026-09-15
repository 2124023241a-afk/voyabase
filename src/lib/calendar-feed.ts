import { createHmac, timingSafeEqual } from "node:crypto";

export function signCalendarToken(userId: string, secret: string): string {
  const encoded = Buffer.from(userId, "utf8").toString("base64url");
  const mac = createHmac("sha256", secret).update(userId).digest("base64url");
  return `${encoded}.${mac}`;
}

export function verifyCalendarToken(
  token: string,
  secret: string,
): string | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, mac] = parts;
  if (!encoded || !mac) return null;

  let userId: string;
  try {
    userId = Buffer.from(encoded, "base64url").toString("utf8");
  } catch {
    return null;
  }
  if (!userId) return null;

  const expected = createHmac("sha256", secret)
    .update(userId)
    .digest("base64url");
  const provided = Buffer.from(mac);
  const expectedBuffer = Buffer.from(expected);
  if (provided.length !== expectedBuffer.length) return null;
  return timingSafeEqual(provided, expectedBuffer) ? userId : null;
}

export function calendarFeedUrl(baseUrl: string, token: string): string {
  return `${baseUrl.replace(/\/$/, "")}/api/calendar/feed?token=${encodeURIComponent(token)}`;
}

export function webcalUrl(baseUrl: string, token: string): string {
  return calendarFeedUrl(baseUrl, token).replace(/^https?:\/\//, "webcal://");
}