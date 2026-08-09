import { expect, test } from "@playwright/test";

test("dashboard shows residency radar, travel year and Pro unlock", async ({
  page,
}) => {
  await page.goto("/");

  const residency = page
    .locator("section")
    .filter({ hasText: "Tax residency slider" });
  const travel = page
    .locator("section")
    .filter({ hasText: "Travel year" })
    .last();

  await expect(residency).toBeVisible();
  await expect(residency.getByText("Next 365 days")).toBeVisible();
  await expect(residency.getByText("Top country")).toBeVisible();
  await expect(residency.getByText("Unlock with Pro")).toBeVisible();
  await expect(travel).toBeVisible();
  await expect(travel.getByText("Countries")).toBeVisible();
  await expect(travel.getByText("Nights abroad")).toBeVisible();

  await residency.getByRole("button", { name: "Unlock with Pro" }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Demo upgrade" })
    .click();
  await expect(residency.getByText("Country breakdown")).toBeVisible();
  await expect(residency.getByText("Thailand").first()).toBeVisible();
  await expect(residency.getByText("Japan").first()).toBeVisible();
  await expect(residency.getByText("Portugal")).toBeVisible();
});

test("dashboard stays inside the viewport on tablet and mobile", async ({
  page,
}) => {
  for (const width of [390, 768, 1024]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto("/");
    await expect(page.getByText("Stays Workbench")).toBeVisible();
    const metrics = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.clientWidth + 1);
  }
});
