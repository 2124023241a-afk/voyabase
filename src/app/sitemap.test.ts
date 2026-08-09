import { afterEach, describe, expect, it, vi } from "vitest";

import sitemap from "./sitemap";

describe("sitemap", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("uses the production domain and covers public routes", () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://nomad.example.com");
    const entries = sitemap();
    const urls = entries.map((entry) => entry.url);

    expect(urls).toContain("https://nomad.example.com");
    expect(urls).toContain("https://nomad.example.com/pricing");
    expect(urls).toContain("https://nomad.example.com/privacy");
    expect(urls).toContain("https://nomad.example.com/terms");
    expect(urls).toContain("https://nomad.example.com/tools");
    expect(urls).toContain("https://nomad.example.com/tools/tax-residency");
    expect(urls).toContain("https://nomad.example.com/tools/schengen");
    expect(urls).toContain("https://nomad.example.com/tools/feie");
    expect(urls).toContain("https://nomad.example.com/tools/runway");
  });

  it("includes every ranked city route", () => {
    const entries = sitemap();
    const cityUrls = entries
      .map((entry) => entry.url)
      .filter((url) => url.includes("/cities/"));

    expect(cityUrls.length).toBeGreaterThanOrEqual(50);
  });
});
