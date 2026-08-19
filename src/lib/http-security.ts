const buckets = new Map<string, number[]>();
const MAX_BUCKETS = 10_000;

export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const candidate = forwarded.split(",")[0]?.trim() ?? "";
    if (isValidIp(candidate)) return candidate;
  }
  const realIp = request.headers.get("x-real-ip")?.trim() ?? "";
  if (isValidIp(realIp)) return realIp;
  return "";
}

export function rateLimit(
  key: string,
  max: number,
  windowMs: number,
): boolean {
  const now = Date.now();
  const recent = (buckets.get(key) ?? []).filter(
    (timestamp) => now - timestamp < windowMs,
  );
  if (recent.length >= max) return false;
  recent.push(now);
  buckets.set(key, recent);
  if (buckets.size > MAX_BUCKETS) {
    for (const [candidate, timestamps] of buckets) {
      if (now - timestamps[timestamps.length - 1] > windowMs) {
        buckets.delete(candidate);
      }
    }
  }
  return true;
}

export async function readJson(
  request: Request,
): Promise<Record<string, unknown> | null> {
  try {
    return (await request.json()) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function isValidIp(value: string): boolean {
  if (!value || value.length > 45) return false;
  if (value.includes(":")) {
    return /^[0-9a-fA-F:%.]+$/.test(value) && value.includes(":");
  }
  if (!/^\d{1,3}(\.\d{1,3}){3}$/.test(value)) return false;
  return value
    .split(".")
    .every((octet) => Number(octet) <= 255);
}