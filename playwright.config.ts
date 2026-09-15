import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 90_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  use: {
    baseURL: "http://localhost:3012",
    channel: process.env.PLAYWRIGHT_CHANNEL ?? "msedge",
    headless: true,
  },
  webServer: {
    command: "npm run dev -- -p 3012",
    url: "http://localhost:3012",
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
