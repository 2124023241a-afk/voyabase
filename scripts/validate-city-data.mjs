import fs from "node:fs";

const guides = JSON.parse(fs.readFileSync("src/data/location-guides.json", "utf8"));
const meta = JSON.parse(fs.readFileSync("src/data/city-meta.json", "utf8"));
const errors = [];

const cities = guides.cities.filter((c) => c.countryCode !== "GLOBAL");
const slugs = new Map();

for (const city of cities) {
  const slug = city.city
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, "-");
  if (slugs.has(slug)) {
    errors.push(`duplicate slug ${slug}: ${city.city}`);
  }
  slugs.set(slug, city.city);

  for (const lang of ["en", "zh", "ja"]) {
    if (!city.summary?.[lang] || !city.summary[lang].trim()) {
      errors.push(`${city.city}: missing ${lang} summary`);
    }
  }

  if (!city.snapshot) {
    errors.push(`${city.city}: missing snapshot`);
  } else {
    const { costIndex, internetScore, bestSeason, monthlyBudgetUsd, timezone } =
      city.snapshot;
    if (costIndex < 0 || costIndex > 100) {
      errors.push(`${city.city}: costIndex out of range`);
    }
    if (internetScore < 0 || internetScore > 100) {
      errors.push(`${city.city}: internetScore out of range`);
    }
    if (!bestSeason || !timezone || monthlyBudgetUsd <= 0) {
      errors.push(`${city.city}: incomplete snapshot`);
    }
    for (const lang of ["en", "zh", "ja"]) {
      if (!city.snapshot.vibe?.[lang]?.trim()) {
        errors.push(`${city.city}: missing ${lang} vibe`);
      }
    }
  }

  for (const topic of Object.values(city.topics ?? {})) {
    for (const lang of ["en", "zh", "ja"]) {
      for (const item of topic[lang] ?? []) {
        if (typeof item === "string" && item.includes("?")) {
          errors.push(`${city.city}: question-mark in ${topic} ${lang}`);
        }
      }
    }
  }
}

for (const entry of meta.cities) {
  if (!["rising", "stable", "cooling"].includes(entry.trend)) {
    errors.push(`${entry.city}: invalid trend ${entry.trend}`);
  }
  if (!Number.isFinite(entry.latitude) || !Number.isFinite(entry.longitude)) {
    errors.push(`${entry.city}: invalid coordinates`);
  }
  if (entry.safetyIndex < 0 || entry.safetyIndex > 100) {
    errors.push(`${entry.city}: safetyIndex out of range`);
  }
  if (!cities.some((c) => c.city === entry.city)) {
    errors.push(`meta without guide: ${entry.city}`);
  }
}

for (const city of cities) {
  if (!meta.cities.some((entry) => entry.city === city.city)) {
    errors.push(`guide without meta: ${city.city}`);
  }
}

if (errors.length > 0) {
  console.error(`City data validation failed (${errors.length}):`);
  for (const error of errors) console.error(`  - ${error}`);
  process.exit(1);
}

console.log(`City data validation passed for ${cities.length} cities.`);
