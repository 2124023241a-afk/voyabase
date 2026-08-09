import { expect, test } from "@playwright/test";

test("cookie consent hides and persists after accepting", async ({ page }) => {
  await page.goto("/");

  const accept = page.getByRole("button", { name: "Accept", exact: true });
  await expect(accept).toBeVisible();
  await accept.click();

  await expect(accept).toBeHidden();
  expect(
    await page.evaluate(() => localStorage.getItem("nomad-os-cookie-consent")),
  ).toBe("accepted");
});

test("previously accepted consent does not leave an inert banner", async ({
  browser,
}) => {
  const context = await browser.newContext();
  await context.addInitScript(() => {
    localStorage.setItem("nomad-os-cookie-consent", "accepted");
  });
  const page = await context.newPage();
  await page.goto("/");

  const accept = page.getByRole("button", { name: "Accept", exact: true });
  await expect(accept).toBeHidden({ timeout: 10_000 });
  await context.close();
});
