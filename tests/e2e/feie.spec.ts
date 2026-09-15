import { expect, test } from "@playwright/test";

test("FEIE tool counts abroad days and excludes US stays", async ({
  page,
}) => {
  await page.goto("/tools/feie");
  await expect(
    page.getByRole("heading", {
      name: "FEIE 330-day calculator",
      level: 1,
    }),
  ).toBeVisible();

  const start = page.getByLabel("1 - Start date");
  const end = page.getByLabel("1 - End date");
  await expect(start).toHaveValue("2026-01-01");

  // Controlled inputs can be reset if we type before React hydrates, so
  // retry the fill until the recomputed result sticks.
  await expect
    .poll(
      async () => {
        await start.fill("2025-01-01");
        await end.fill("2026-12-31");
        return page
          .getByText("365 / 330 days")
          .isVisible()
          .catch(() => false);
      },
      { timeout: 20_000 },
    )
    .toBe(true);

  await expect(page.getByText("Qualification reached")).toBeVisible();

  await page.getByLabel("Location").selectOption("us");
  await expect(page.getByText("0 / 330 days")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Save to workbench" }),
  ).toBeVisible();
});

test("tools index links to the FEIE calculator", async ({ page }) => {
  await page.goto("/tools");
  await expect(page.getByText("FEIE 330-day calculator")).toBeVisible();
});

test("FEIE tool stays inside the viewport on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/tools/feie");
  const metrics = await page.evaluate(() => {
    const main = document.querySelector("main");
    const rect = main?.getBoundingClientRect();
    return {
      right: rect ? Math.round(rect.right) : 0,
      clientWidth: document.documentElement.clientWidth,
    };
  });
  expect(metrics.right).toBeLessThanOrEqual(metrics.clientWidth + 1);
});
