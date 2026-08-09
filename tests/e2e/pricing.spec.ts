import { expect, test } from "@playwright/test";

test("pricing page shows all tiers and ships security headers", async ({
  page,
}) => {
  const response = await page.goto("/pricing");
  expect(response?.headers()["content-security-policy"]).toContain(
    "default-src 'self'",
  );
  expect(response?.headers()["content-security-policy"]).toContain(
    "script-src 'self'",
  );
  expect(
    response?.headers()["content-security-policy"],
  ).not.toContain("script-src 'self' 'unsafe-inline'");
  expect(response?.headers()["x-frame-options"]).toBe("DENY");

  await expect(
    page.getByRole("heading", {
      name: "A workbench that pays for itself in one visa headache",
    }),
  ).toBeVisible();
  await expect(page.getByText("Free").first()).toBeVisible();
  await expect(page.getByText("Pro").first()).toBeVisible();
  await expect(page.getByText("Team").first()).toBeVisible();
});
