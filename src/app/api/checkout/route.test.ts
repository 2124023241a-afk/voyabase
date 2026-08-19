import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/server-auth", () => ({
  getAuthedUser: vi.fn(),
}));

vi.mock("@/lib/stripe", () => ({
  stripeClient: vi.fn(),
}));

vi.mock("@/lib/creem", () => ({
  buildCheckoutUrl: vi.fn(
    (baseUrl: string, metadata: Record<string, string>) =>
      `${baseUrl}?metadata[userId]=${metadata.userId}`,
  ),
}));

import { getAuthedUser } from "@/lib/server-auth";
import { stripeClient } from "@/lib/stripe";
import { buildCheckoutUrl } from "@/lib/creem";
import { POST } from "./route";

const mockedGetAuthedUser = vi.mocked(getAuthedUser);
const mockedStripeClient = vi.mocked(stripeClient);
const mockedBuildCheckoutUrl = vi.mocked(buildCheckoutUrl);

describe("POST /api/checkout", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://app.example.com");
    vi.stubEnv("NEXT_PUBLIC_CREEM_CHECKOUT_PRO", "");
    vi.stubEnv("CREEM_CHECKOUT_PRO", "");
    vi.stubEnv("NEXT_PUBLIC_STRIPE_PRO_PRICE_ID", "");
    vi.stubEnv("STRIPE_SECRET_KEY", "");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.clearAllMocks();
  });

  it("returns a Creem checkout URL with user metadata", async () => {
    vi.stubEnv(
      "NEXT_PUBLIC_CREEM_CHECKOUT_PRO",
      "https://creem.io/payment/prod_123",
    );
    mockedGetAuthedUser.mockResolvedValue({
      id: "user-1",
      email: "nomad@example.com",
    });

    const response = await POST(
      new Request("http://localhost/api/checkout", { method: "POST" }),
    );

    expect(response.status).toBe(200);
    const body = (await response.json()) as { url: string };
    expect(body.url).toContain("metadata[userId]=user-1");
    expect(mockedBuildCheckoutUrl).toHaveBeenCalledWith(
      "https://creem.io/payment/prod_123",
      { userId: "user-1" },
    );
  });

  it("rejects checkout without a signed-in user", async () => {
    vi.stubEnv(
      "NEXT_PUBLIC_CREEM_CHECKOUT_PRO",
      "https://creem.io/payment/prod_123",
    );
    mockedGetAuthedUser.mockResolvedValue(null);

    const response = await POST(
      new Request("http://localhost/api/checkout", { method: "POST" }),
    );

    expect(response.status).toBe(401);
  });

  it("creates a Stripe subscription session when Creem is not configured", async () => {
    vi.stubEnv("NEXT_PUBLIC_STRIPE_PRO_PRICE_ID", "price_123");
    vi.stubEnv("STRIPE_SECRET_KEY", "sk_test");
    const create = vi.fn().mockResolvedValue({
      url: "https://checkout.stripe.com/c/pay/test",
    });
    mockedStripeClient.mockReturnValue({
      checkout: { sessions: { create } },
    } as unknown as ReturnType<typeof stripeClient>);
    mockedGetAuthedUser.mockResolvedValue({
      id: "user-1",
      email: "nomad@example.com",
    });

    const response = await POST(
      new Request("http://localhost/api/checkout", {
        method: "POST",
        headers: {
          Origin: "https://evil.example",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email: "nomad@example.com" }),
      }),
    );

    expect(response.status).toBe(200);
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        mode: "subscription",
        line_items: [{ price: "price_123", quantity: 1 }],
        client_reference_id: "user-1",
        metadata: { userId: "user-1", priceId: "price_123" },
        success_url: "https://app.example.com/?checkout=success",
        cancel_url: "https://app.example.com/?checkout=cancel",
      }),
    );
  });

  it("returns 501 when no payment provider is configured", async () => {
    const response = await POST(
      new Request("http://localhost/api/checkout", { method: "POST" }),
    );

    expect(response.status).toBe(501);
    expect(await response.json()).toEqual({
      ok: false,
      code: "PAYMENTS_NOT_CONFIGURED",
    });
  });
});
