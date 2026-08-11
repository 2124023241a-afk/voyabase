import { expect, test } from "@playwright/test";

async function mainMetrics(page: import("@playwright/test").Page) {
  return page.evaluate(() => {
    const main = document.querySelector("main");
    const rect = main?.getBoundingClientRect();
    return {
      x: rect ? Math.round(rect.x) : null,
      width: rect ? Math.round(rect.width) : null,
      clientWidth: document.documentElement.clientWidth,
    };
  });
}

async function dialogMetrics(page: import("@playwright/test").Page) {
  return page.evaluate(() => {
    const dialog = document.querySelector('[role="dialog"]');
    const rect = dialog?.getBoundingClientRect();
    return {
      x: rect ? Math.round(rect.x) : null,
      y: rect ? Math.round(rect.y) : null,
      width: rect ? Math.round(rect.width) : null,
      height: rect ? Math.round(rect.height) : null,
      bodyOverflow: getComputedStyle(document.body).overflow,
      bodyMarginRight: getComputedStyle(document.body).marginRight,
    };
  });
}

test("buttons and dialogs keep the layout stable", async ({ page }) => {
  await page.goto("/");
  await page.getByText("Stays Workbench").first().waitFor({ state: "visible" });
  const baseline = await mainMetrics(page);

  await page
    .locator("header [role='group']")
    .getByRole("button", { name: "日本語", exact: true })
    .click();
  await page.getByText("滞在ワークベンチ").waitFor({ state: "visible" });
  expect(await mainMetrics(page)).toEqual(baseline);

  await page
    .locator("header [role='group']")
    .getByRole("button", { name: "中文", exact: true })
    .click();
  await page.getByText("停留工作台").waitFor({ state: "visible" });
  await page
    .locator("header [role='group']")
    .getByRole("button", { name: "EN", exact: true })
    .click();
  await page.getByText("Stays Workbench").waitFor({ state: "visible" });

  await page.goto("/?new=1");
  await page.locator('[role="dialog"]').waitFor({ state: "visible" });
  expect(await mainMetrics(page)).toEqual(baseline);
  const dialogBaseline = await dialogMetrics(page);

  await page.locator("#stay-visa-type").click();
  await page.locator('[role="listbox"]').waitFor({ state: "visible" });
  expect(await dialogMetrics(page)).toEqual(dialogBaseline);
  await page.getByRole("option", { name: "Digital nomad" }).click();
  await page.waitForTimeout(200);
  expect(await dialogMetrics(page)).toEqual(dialogBaseline);

  await page.getByRole("button", { name: "Save", exact: true }).click();
  await page.waitForTimeout(200);
  expect(await dialogMetrics(page)).toEqual(dialogBaseline);

  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await page.locator('[role="dialog"]').waitFor({ state: "hidden" });

  await page.goto("/?settings=1");
  await page.locator('[role="dialog"]').waitFor({ state: "visible" });
  expect(await mainMetrics(page)).toEqual(baseline);
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await page.locator('[role="dialog"]').waitFor({ state: "hidden" });

  await page.getByRole("button", { name: "Copy reminder" }).click();
  await page.getByText("Copied").waitFor({ state: "visible" });
  expect(await mainMetrics(page)).toEqual(baseline);
});

test("header stays stable across breakpoints and language switching", async ({
  page,
}) => {
  const widths = [390, 768, 1024, 1280, 1440];
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await page.getByText("Stays Workbench").first().waitFor({ state: "visible" });

    const metrics = await page.evaluate(() => {
      const header = document.querySelector("header");
      const visible = (el: Element | null | undefined) => {
        const rect = el?.getBoundingClientRect();
        return !!rect && rect.width > 0 && rect.height > 0;
      };
      const elements = [...(header?.querySelectorAll("a,button") ?? [])].filter(
        (el) => visible(el),
      );
      const overlaps: Array<[string, string]> = [];
      for (let i = 0; i < elements.length; i++) {
        for (let j = i + 1; j < elements.length; j++) {
          const a = elements[i].getBoundingClientRect();
          const b = elements[j].getBoundingClientRect();
          if (
            a.left < b.right &&
            a.right > b.left &&
            a.top < b.bottom &&
            a.bottom > b.top
          ) {
            overlaps.push([
              elements[i].textContent?.trim() ?? "",
              elements[j].textContent?.trim() ?? "",
            ]);
          }
        }
      }
      const languageGroup = header?.querySelector("[role='group']");
      return {
        bodyScrollWidth: document.body.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
        overlaps,
        languageGroupVisible: visible(languageGroup),
      };
    });

    expect(metrics.languageGroupVisible).toBe(true);
    expect(metrics.bodyScrollWidth).toBeLessThanOrEqual(metrics.clientWidth);
    expect(metrics.overlaps).toEqual([]);

    if (width >= 1024) {
      const enDisabled = await page
        .locator("header [role='group'] button")
        .filter({ hasText: "EN" })
        .isDisabled();
      if (enDisabled) {
        await page
          .locator("header [role='group'] button")
          .filter({ hasText: "中文" })
          .click();
      }
      await page
        .locator("header [role='group'] button")
        .filter({ hasText: "EN" })
        .click();
      await page.getByText("Stays Workbench").first().waitFor({ state: "visible" });
      expect(await page.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(
        width,
      );
    }
  }
});
