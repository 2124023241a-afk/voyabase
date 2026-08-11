import { fileURLToPath } from "node:url";
import path from "node:path";

const COMMON_REQUIRED = [
  "NEXT_PUBLIC_APP_URL",
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
];

const CREEM_REQUIRED = [
  "NEXT_PUBLIC_CREEM_CHECKOUT_PRO",
  "CREEM_API_KEY",
  "CREEM_WEBHOOK_SECRET",
  "CREEM_PRO_PRODUCT_IDS",
];

const CREEM_EMPLOYER_REQUIRED = ["CREEM_EMPLOYER_PRODUCT_IDS"];

const STRIPE_REQUIRED = [
  "STRIPE_SECRET_KEY",
  "NEXT_PUBLIC_STRIPE_PRO_PRICE_ID",
  "STRIPE_WEBHOOK_SECRET",
];

function isLocalhostHostname(hostname) {
  return (
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname === "::1" ||
    hostname === "0.0.0.0"
  );
}

export function checkProductionEnv(env = process.env) {
  const missing = COMMON_REQUIRED.filter((key) => !env[key]);

  const creemConfigured = Boolean(
    env.CREEM_CHECKOUT_PRO || env.NEXT_PUBLIC_CREEM_CHECKOUT_PRO,
  );
  const mode = creemConfigured ? "creem" : "stripe";
  if (creemConfigured) {
    for (const key of CREEM_REQUIRED) {
      if (!env[key]) missing.push(key);
    }
  } else {
    for (const key of STRIPE_REQUIRED) {
      if (!env[key]) missing.push(key);
    }
  }
  if (
    env.CREEM_CHECKOUT_EMPLOYER ||
    env.NEXT_PUBLIC_CREEM_CHECKOUT_EMPLOYER
  ) {
    for (const key of CREEM_EMPLOYER_REQUIRED) {
      if (!env[key]) missing.push(key);
    }
  }

  let appUrlError = null;
  const appUrl = env.NEXT_PUBLIC_APP_URL;
  if (appUrl) {
    try {
      const parsed = new URL(appUrl);
      if (parsed.protocol !== "https:") {
        appUrlError = "NEXT_PUBLIC_APP_URL must use https in production";
      } else if (isLocalhostHostname(parsed.hostname)) {
        appUrlError = "NEXT_PUBLIC_APP_URL must not point to localhost";
      }
    } catch {
      appUrlError = "NEXT_PUBLIC_APP_URL is not a valid URL";
    }
  }

  return {
    ok: missing.length === 0 && appUrlError === null,
    missing,
    appUrlError,
    mode,
  };
}

export function main() {
  const result = checkProductionEnv();
  if (result.ok) {
    console.log(
      `Production environment check passed (${result.mode} payment mode).`,
    );
    return;
  }

  console.error("Missing or invalid production environment variables:");
  for (const key of result.missing) console.error(`  - ${key}`);
  if (result.appUrlError) console.error(`  - ${result.appUrlError}`);
  process.exitCode = 1;
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  main();
}
