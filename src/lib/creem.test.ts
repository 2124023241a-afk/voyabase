import { createHmac } from "node:crypto";

import { afterEach, describe, expect, it, vi } from "vitest";

import {
  buildCheckoutUrl,
  isCreemConfigured,
  isCreemProduct,
  verifyCreemWebhook,
} from "./creem";

describe("creem helpers", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("detects when Creem is configured", () => {
    expect(isCreemConfigured()).toBe(false);
    vi.stubEnv("NEXT_PUBLIC_CREEM_CHECKOUT_PRO", "https://creem.io/payment/prod_1");
    expect(isCreemConfigured()).toBe(true);
  });

  it("builds checkout URLs with user metadata", () => {
    expect(
      buildCheckoutUrl("https://creem.io/payment/prod_1", {
        userId: "user-1",
      }),
    ).toBe("https://creem.io/payment/prod_1?metadata%5BuserId%5D=user-1");
  });

  it("allows only configured product ids", () => {
    vi.stubEnv("CREEM_PRO_PRODUCT_IDS", "prod_1, prod_2");
    expect(isCreemProduct("prod_1")).toBe(true);
    expect(isCreemProduct("prod_2")).toBe(true);
    expect(isCreemProduct("prod_3")).toBe(false);
  });

  it("verifies webhook signatures with a constant-time comparison", () => {
    vi.stubEnv("CREEM_WEBHOOK_SECRET", "whsec_test");
    const payload = JSON.stringify({ id: "evt_1", eventType: "checkout.completed" });
    const signature = createHmac("sha256", "whsec_test")
      .update(payload, "utf8")
      .digest("hex");

    expect(verifyCreemWebhook(payload, signature)).toBe(true);
    expect(verifyCreemWebhook(payload, "bad-signature")).toBe(false);
    expect(verifyCreemWebhook(payload, "")).toBe(false);
  });
});
