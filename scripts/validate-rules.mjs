import { readFileSync } from "node:fs";

const VISA_TYPES = new Set([
  "visa-free",
  "tourist",
  "digital-nomad",
  "work",
  "e-visa",
  "other",
]);

const NATIONALITIES = new Set(["US", "EU", "GB", "other"]);

const TAX_KINDS = new Set(["quarterly-payment", "filing-window"]);
const KNOWN_REGIONS = new Set(["us", "eu", "jp"]);
const TAX_WINDOWS = new Set(["calendar-year", "rolling-365", "spt"]);

const errors = [];
const warnings = [];

const STALE_AFTER_DAYS = 180;

function daysSince(dateString) {
  const then = new Date(`${dateString}T00:00:00.000Z`).getTime();
  if (Number.isNaN(then)) return NaN;
  return Math.floor((Date.now() - then) / 86_400_000);
}

function fail(message) {
  errors.push(message);
}

function warn(message) {
  warnings.push(message);
}

function checkFreshness(label, dateString) {
  if (!isDate(dateString)) {
    fail(`${label}: lastVerified must be YYYY-MM-DD`);
    return;
  }
  const elapsed = daysSince(dateString);
  if (!Number.isNaN(elapsed) && elapsed > STALE_AFTER_DAYS) {
    warn(`${label}: last verified ${dateString} (${elapsed} days ago)`);
  }
}

function checkChangelog(file, changelog) {
  if (changelog === undefined) return;
  if (!Array.isArray(changelog) || changelog.length === 0) {
    fail(`${file}: changelog must be a non-empty array when present`);
    return;
  }
  for (const entry of changelog) {
    if (!isDate(entry?.date)) {
      fail(`${file}: changelog entry missing valid date`);
    }
    if (typeof entry?.summary !== "string" || entry.summary.trim() === "") {
      fail(`${file}: changelog entry missing summary`);
    }
  }
}

function isDate(value) {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function isUrl(value) {
  if (typeof value !== "string") return false;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function isPositiveInteger(value) {
  return Number.isInteger(value) && value > 0;
}

function loadJson(path) {
  try {
    return JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));
  } catch (error) {
    fail(`${path}: cannot parse JSON: ${error.message}`);
    return null;
  }
}

function validateVisaRules(file) {
  const data = loadJson(file);
  if (!data) return;
  if (!isDate(data.updatedAt)) fail(`${file}: updatedAt must be YYYY-MM-DD`);
  if (typeof data.disclaimer !== "string" || data.disclaimer.length === 0) {
    fail(`${file}: disclaimer is required`);
  }
  checkChangelog(file, data.changelog);
  if (!Array.isArray(data.countries) || data.countries.length === 0) {
    fail(`${file}: countries must be a non-empty array`);
    return;
  }

  const codes = new Set();
  for (const country of data.countries) {
    const code = country.countryCode;
    if (typeof code !== "string" || !/^[A-Z]{2}$/.test(code)) {
      fail(`${file}: ${country.countryName ?? "country"} has invalid countryCode`);
    } else if (codes.has(code)) {
      fail(`${file}: duplicate countryCode ${code}`);
    } else {
      codes.add(code);
    }
    if (typeof country.countryName !== "string" || !country.countryName.trim()) {
      fail(`${file}: ${code} is missing countryName`);
    }
    checkFreshness(`${file}: ${code}`, country.lastVerified);
    if (!isUrl(country.sourceUrl)) {
      fail(`${file}: ${code} has invalid sourceUrl`);
    }
    if (!Array.isArray(country.rules) || country.rules.length === 0) {
      fail(`${file}: ${code} must have at least one rule`);
      continue;
    }

    const types = new Set();
    for (const rule of country.rules) {
      if (!VISA_TYPES.has(rule.visaType)) {
        fail(`${file}: ${code} has unknown visaType ${rule.visaType}`);
      } else if (types.has(rule.visaType)) {
        fail(`${file}: ${code} has duplicate visaType ${rule.visaType}`);
      } else {
        types.add(rule.visaType);
      }
      if (!isPositiveInteger(rule.maxDays)) {
        fail(`${file}: ${code} ${rule.visaType} maxDays must be a positive integer`);
      }
    }

    if (country.byNationality !== undefined) {
      const nationalityKeys = Object.keys(country.byNationality);
      if (nationalityKeys.length === 0) {
        fail(`${file}: ${code} byNationality must not be empty when present`);
      }
      for (const nationality of nationalityKeys) {
        if (!NATIONALITIES.has(nationality)) {
          fail(`${file}: ${code} has unknown nationality ${nationality}`);
          continue;
        }
        const nationalRules = country.byNationality[nationality];
        if (!Array.isArray(nationalRules) || nationalRules.length === 0) {
          fail(`${file}: ${code} ${nationality} must have at least one rule`);
          continue;
        }
        const nationalTypes = new Set();
        for (const rule of nationalRules) {
          if (!VISA_TYPES.has(rule.visaType)) {
            fail(`${file}: ${code} ${nationality} has unknown visaType ${rule.visaType}`);
          } else if (nationalTypes.has(rule.visaType)) {
            fail(`${file}: ${code} ${nationality} has duplicate visaType ${rule.visaType}`);
          } else {
            nationalTypes.add(rule.visaType);
          }
          if (!isPositiveInteger(rule.maxDays)) {
            fail(`${file}: ${code} ${nationality} ${rule.visaType} maxDays must be a positive integer`);
          }
        }
      }
    }
  }
}

function validateDeadline(file, region, deadline, index) {
  const label = `${file}: ${region} deadline ${index + 1}`;
  if (typeof deadline.id !== "string" || !deadline.id.trim()) {
    fail(`${label} must have an id`);
  }
  if (!TAX_KINDS.has(deadline.kind)) {
    fail(`${label} has unknown kind ${deadline.kind}`);
  }
  if (!Number.isInteger(deadline.yearOffset)) {
    fail(`${label} yearOffset must be an integer`);
  }
  if (!Number.isInteger(deadline.month) || deadline.month < 1 || deadline.month > 12) {
    fail(`${label} month must be between 1 and 12`);
  }
  if (!Number.isInteger(deadline.day) || deadline.day < 1 || deadline.day > 31) {
    fail(`${label} day must be between 1 and 31`);
  }
  if (deadline.kind === "filing-window") {
    for (const edge of ["windowStart", "windowEnd"]) {
      const window = deadline[edge];
      if (
        !window ||
        !Number.isInteger(window.yearOffset) ||
        !Number.isInteger(window.month) ||
        window.month < 1 ||
        window.month > 12 ||
        !Number.isInteger(window.day) ||
        window.day < 1 ||
        window.day > 31
      ) {
        fail(`${label} ${edge} must have valid yearOffset/month/day`);
      }
    }
  }
}

function validateTaxRules(file) {
  const data = loadJson(file);
  if (!data) return;
  if (!isDate(data.updatedAt)) fail(`${file}: updatedAt must be YYYY-MM-DD`);
  if (typeof data.disclaimer !== "string" || data.disclaimer.length === 0) {
    fail(`${file}: disclaimer is required`);
  }
  checkChangelog(file, data.changelog);
  if (Array.isArray(data.countries)) {
    const codes = new Set();
    for (const country of data.countries) {
      const code = country.countryCode;
      if (typeof code !== "string" || !/^[A-Z]{2}$/.test(code)) {
        fail(`${file}: tax country has invalid countryCode`);
      } else if (codes.has(code)) {
        fail(`${file}: duplicate tax countryCode ${code}`);
      } else {
        codes.add(code);
      }
      if (typeof country.countryName !== "string" || !country.countryName.trim()) {
        fail(`${file}: ${code} is missing countryName`);
      }
      checkFreshness(`${file}: ${code}`, country.lastVerified);
      if (!isPositiveInteger(country.thresholdDays)) {
        fail(`${file}: ${code} thresholdDays must be a positive integer`);
      }
      if (!isUrl(country.sourceUrl)) {
        fail(`${file}: ${code} has invalid sourceUrl`);
      }
      if (country.window !== undefined && !TAX_WINDOWS.has(country.window)) {
        fail(`${file}: ${code} has unknown window ${country.window}`);
      }
      if (country.taxYearStart !== undefined) {
        const start = country.taxYearStart;
        if (
          !Number.isInteger(start?.month) ||
          start.month < 1 ||
          start.month > 12 ||
          !Number.isInteger(start?.day) ||
          start.day < 1 ||
          start.day > 31
        ) {
          fail(`${file}: ${code} taxYearStart must have valid month/day`);
        }
      }
    }
  }
  if (!Array.isArray(data.regions) || data.regions.length === 0) {
    fail(`${file}: regions must be a non-empty array`);
    return;
  }

  const regions = new Set();
  for (const regionData of data.regions) {
    const region = regionData.region;
    if (!KNOWN_REGIONS.has(region)) {
      fail(`${file}: unknown region ${region}`);
    } else if (regions.has(region)) {
      fail(`${file}: duplicate region ${region}`);
    } else {
      regions.add(region);
    }
    if (!isUrl(regionData.sourceUrl)) {
      fail(`${file}: ${region} has invalid sourceUrl`);
    }
    checkFreshness(`${file}: ${region}`, regionData.lastVerified);
    if (!Array.isArray(regionData.deadlines) || regionData.deadlines.length === 0) {
      fail(`${file}: ${region} must have at least one deadline`);
      continue;
    }
    const ids = new Set();
    regionData.deadlines.forEach((deadline, index) => {
      if (ids.has(deadline.id)) {
        fail(`${file}: ${region} has duplicate deadline id ${deadline.id}`);
      }
      ids.add(deadline.id);
      validateDeadline(file, region, deadline, index);
    });
  }
}

validateVisaRules("../src/data/visa-rules.json");
validateTaxRules("../src/data/tax-rules.json");

if (errors.length > 0) {
  console.error("Rule data validation failed:");
  for (const error of errors) console.error(`  - ${error}`);
  process.exit(1);
}

if (warnings.length > 0) {
  console.log("Rule data freshness warnings:");
  for (const warning of warnings) console.log(`  ! ${warning}`);
}

console.log("Rule data validation passed.");
