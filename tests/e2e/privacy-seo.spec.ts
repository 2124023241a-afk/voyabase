import { expect, test } from "@playwright/test";

test("privacy page localizes the request form and shows contact details", async ({
  page,
}) => {
  await page.goto("/privacy");
  await expect(
    page.getByRole("heading", { name: "Privacy Policy", level: 1 }),
  ).toBeVisible();
  await expect(page.getByText("Submit a data request")).toBeVisible();
  await expect(
    page.getByLabel("Email used with your account"),
  ).toBeVisible();
  await expect(
    page.getByRole("combobox", { name: "Request type" }),
  ).toBeVisible();
  await expect(page.getByText("support@[your-domain]")).toBeVisible();

  await page.goto("/privacy?lang=zh");
  await expect(
    page.getByRole("heading", { name: "隐私政策", level: 1 }),
  ).toBeVisible();
  await expect(page.getByText("提交数据请求")).toBeVisible();
  await expect(
    page.getByLabel("账户使用的邮箱"),
  ).toBeVisible();
});

test("robots.txt points to the sitemap", async ({ page }) => {
  const response = await page.goto("/robots.txt");
  expect(response?.status()).toBe(200);
  const body = await response?.text();
  expect(body).toContain("Sitemap:");
  expect(body).toContain("/sitemap.xml");
});

test("the app exposes social preview metadata and an image", async ({ page }) => {
  await page.goto("/tools");
  const openGraphImage = await page
    .locator('meta[property="og:image"]')
    .getAttribute("content");
  expect(openGraphImage).toContain("/opengraph-image");

  const response = await page.request.get("/opengraph-image");
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toContain("image/png");
});
