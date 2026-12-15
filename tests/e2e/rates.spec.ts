import { expect, test } from "@playwright/test";

test("currency rates are served through a same-origin API", async ({
  request,
}) => {
  const response = await request.get("/api/rates");
  expect(response.status()).toBe(200);
  const payload = (await response.json()) as {
    ok?: boolean;
    rates?: Record<string, number>;
  };
  expect(payload.ok).toBe(true);
  expect(payload.rates?.USD).toBe(1);
  expect(payload.rates?.EUR).toBeGreaterThan(0);
});
