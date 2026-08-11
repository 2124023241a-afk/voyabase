import { createHmac, timingSafeEqual } from "crypto";

export const CREEM_API_BASE =
  process.env.CREEM_API_BASE || "https://api.creem.io/v1";

export function isCreemConfigured(): boolean {
  return Boolean(
    process.env.CREEM_API_KEY ||
      process.env.CREEM_CHECKOUT_PRO ||
      process.env.NEXT_PUBLIC_CREEM_CHECKOUT_PRO ||
      process.env.CREEM_CHECKOUT_EMPLOYER ||
      process.env.NEXT_PUBLIC_CREEM_CHECKOUT_EMPLOYER,
  );
}

export function creemPortalUrl(): string {
  return (
    process.env.CREEM_CUSTOMER_PORTAL_URL ||
    "https://www.creem.io/my-orders/login"
  );
}

export function buildCheckoutUrl(
  baseUrl: string,
  metadata: Record<string, string>,
): string {
  const url = new URL(baseUrl);
  for (const [key, value] of Object.entries(metadata)) {
    url.searchParams.set(`metadata[${key}]`, value);
  }
  return url.toString();
}

export function verifyCreemWebhook(
  payload: string,
  signature: string,
): boolean {
  const secret = process.env.CREEM_WEBHOOK_SECRET;
  if (!secret || !signature) return false;

  const expected = createHmac("sha256", secret)
    .update(payload, "utf8")
    .digest("hex");
  const received = signature.trim().toLowerCase();
  const expectedBuffer = Buffer.from(expected);
  const receivedBuffer = Buffer.from(received);
  if (expectedBuffer.length !== receivedBuffer.length) return false;
  return timingSafeEqual(expectedBuffer, receivedBuffer);
}

export function isCreemProduct(productId: string): boolean {
  const allowed = (process.env.CREEM_PRO_PRODUCT_IDS || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  return allowed.length === 0 || allowed.includes(productId);
}

export function isCreemEmployerProduct(productId: string): boolean {
  const allowed = (process.env.CREEM_EMPLOYER_PRODUCT_IDS || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  return allowed.length === 0 || allowed.includes(productId);
}
