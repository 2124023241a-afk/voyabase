import { describe, expect, it } from "vitest";

import { checkProductionEnv } from "./check-production-env.mjs";

const baseEnv = {
  NEXT_PUBLIC_APP_URL: "https://voyabase.example.com",
  NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon-key",
  SUPABASE_SERVICE_ROLE_KEY: "service-key",
};

describe("checkProductionEnv", () => {
  it("passes in Creem mode when all Creem variables are present", () => {
    const result = checkProductionEnv({
      ...baseEnv,
      NEXT_PUBLIC_CREEM_CHECKOUT_PRO: "https://creem.io/payment/prod_123",
      CREEM_API_KEY: "creem-key",
      CREEM_WEBHOOK_SECRET: "whsec",
      CREEM_PRO_PRODUCT_IDS: "prod_123,prod_456",
    });

    expect(result.ok).toBe(true);
    expect(result.mode).toBe("creem");
    expect(result.missing).toEqual([]);
  });

  it("requires employer product ids when employer checkout is configured", () => {
    const result = checkProductionEnv({
      ...baseEnv,
      NEXT_PUBLIC_CREEM_CHECKOUT_PRO: "https://creem.io/payment/prod_123",
      CREEM_API_KEY: "creem-key",
      CREEM_WEBHOOK_SECRET: "whsec",
      CREEM_PRO_PRODUCT_IDS: "prod_123,prod_456",
      NEXT_PUBLIC_CREEM_CHECKOUT_EMPLOYER:
        "https://creem.io/payment/prod_employer",
    });

    expect(result.ok).toBe(false);
    expect(result.missing).toContain("CREEM_EMPLOYER_PRODUCT_IDS");
  });

  it("passes in Stripe mode when all Stripe variables are present", () => {
    const result = checkProductionEnv({
      ...baseEnv,
      STRIPE_SECRET_KEY: "sk_test",
      NEXT_PUBLIC_STRIPE_PRO_PRICE_ID: "price_123",
      STRIPE_WEBHOOK_SECRET: "whsec",
    });

    expect(result.ok).toBe(true);
    expect(result.mode).toBe("stripe");
    expect(result.missing).toEqual([]);
  });

  it("rejects a localhost production URL", () => {
    const result = checkProductionEnv({
      ...baseEnv,
      NEXT_PUBLIC_APP_URL: "https://localhost:3000",
      STRIPE_SECRET_KEY: "sk_test",
      NEXT_PUBLIC_STRIPE_PRO_PRICE_ID: "price_123",
      STRIPE_WEBHOOK_SECRET: "whsec",
    });

    expect(result.ok).toBe(false);
    expect(result.appUrlError).toContain("localhost");
  });

  it("reports missing Stripe variables when Creem is not configured", () => {
    const result = checkProductionEnv(baseEnv);

    expect(result.ok).toBe(false);
    expect(result.missing).toContain("STRIPE_SECRET_KEY");
    expect(result.missing).toContain("NEXT_PUBLIC_STRIPE_PRO_PRICE_ID");
    expect(result.missing).toContain("STRIPE_WEBHOOK_SECRET");
  });

  it("reports missing Creem variables when Creem is partially configured", () => {
    const result = checkProductionEnv({
      ...baseEnv,
      NEXT_PUBLIC_CREEM_CHECKOUT_PRO: "https://creem.io/payment/prod_123",
    });

    expect(result.ok).toBe(false);
    expect(result.missing).toEqual([
      "CREEM_API_KEY",
      "CREEM_WEBHOOK_SECRET",
      "CREEM_PRO_PRODUCT_IDS",
    ]);
  });
});
