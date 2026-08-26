import { readFileSync } from "node:fs";

const STALE_AFTER_DAYS = 180;
const CRITICAL_STALE_DAYS = 365;
const CONCURRENCY = 4;
const FETCH_TIMEOUT_MS = 10_000;

function loadJson(path) {
  return JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));
}

function daysSince(dateString) {
  const then = new Date(`${dateString}T00:00:00.000Z`).getTime();
  if (Number.isNaN(then)) return NaN;
  return Math.floor((Date.now() - then) / 86_400_000);
}

async function fetchStatus(url) {
  try {
    const response = await fetch(url, {
      method: "HEAD",
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      redirect: "follow",
    });
    return { ok: response.ok, status: response.status };
  } catch {
    try {
      const response = await fetch(url, {
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
        redirect: "follow",
      });
      return { ok: response.ok, status: response.status };
    } catch {
      return { ok: false, status: 0 };
    }
  }
}

async function mapWithConcurrency(items, limit, worker) {
  const results = new Array(items.length);
  let next = 0;
  async function run() {
    while (next < items.length) {
      const index = next;
      next += 1;
      results[index] = await worker(items[index], index);
    }
  }
  const workers = Array.from({ length: Math.min(limit, items.length) }, () =>
    run(),
  );
  await Promise.all(workers);
  return results;
}

const visaFile = loadJson("../src/data/visa-rules.json");
const taxFile = loadJson("../src/data/tax-rules.json");

const sourceUrls = [];
const seen = new Set();
for (const country of visaFile.countries) {
  if (country.sourceUrl && !seen.has(country.sourceUrl)) {
    seen.add(country.sourceUrl);
    sourceUrls.push(country.sourceUrl);
  }
}
for (const country of taxFile.countries) {
  if (country.sourceUrl && !seen.has(country.sourceUrl)) {
    seen.add(country.sourceUrl);
    sourceUrls.push(country.sourceUrl);
  }
}
for (const region of taxFile.regions ?? []) {
  if (region.sourceUrl && !seen.has(region.sourceUrl)) {
    seen.add(region.sourceUrl);
    sourceUrls.push(region.sourceUrl);
  }
}

const warnings = [];
const errors = [];

for (const entry of visaFile.changelog ?? []) {
  if (typeof entry?.summary !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(entry?.date ?? "")) {
    errors.push(`visa-rules.json: malformed changelog entry ${JSON.stringify(entry)}`);
  }
}
for (const entry of taxFile.changelog ?? []) {
  if (typeof entry?.summary !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(entry?.date ?? "")) {
    errors.push(`tax-rules.json: malformed changelog entry ${JSON.stringify(entry)}`);
  }
}

for (const country of visaFile.countries) {
  const elapsed = daysSince(country.lastVerified ?? "");
  if (elapsed > CRITICAL_STALE_DAYS) {
    errors.push(`visa: ${country.countryCode} last verified ${country.lastVerified} (${elapsed} days)`);
  } else if (elapsed > STALE_AFTER_DAYS) {
    warnings.push(`visa: ${country.countryCode} last verified ${country.lastVerified} (${elapsed} days)`);
  }
}
for (const country of taxFile.countries) {
  const elapsed = daysSince(country.lastVerified ?? "");
  if (elapsed > CRITICAL_STALE_DAYS) {
    errors.push(`tax: ${country.countryCode} last verified ${country.lastVerified} (${elapsed} days)`);
  } else if (elapsed > STALE_AFTER_DAYS) {
    warnings.push(`tax: ${country.countryCode} last verified ${country.lastVerified} (${elapsed} days)`);
  }
}

const statuses = await mapWithConcurrency(sourceUrls, CONCURRENCY, async (url) => {
  const result = await fetchStatus(url);
  return { url, ...result };
});

for (const item of statuses) {
  if (!item.ok) {
    warnings.push(`source unreachable: ${item.url} (status ${item.status})`);
  }
}

console.log(
  `Rule source check: ${visaFile.countries.length} visa countries, ${taxFile.countries.length} tax countries, ${sourceUrls.length} source URLs.`,
);
if (warnings.length > 0) {
  console.log("Warnings:");
  for (const warning of warnings) console.log(`  ! ${warning}`);
}
if (errors.length > 0) {
  console.error("Errors:");
  for (const error of errors) console.error(`  x ${error}`);
  process.exit(1);
}
console.log("Rule source check passed.");