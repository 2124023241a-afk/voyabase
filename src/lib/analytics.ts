export const CONSENT_KEY = "voyabase-cookie-consent";
const LEGACY_CONSENT_KEY = "nomad-os-cookie-consent";

declare global {
  interface Window {
    __voyabaseAnalyticsEnabled?: boolean;
    plausible?: (
      event: string,
      options?: { props?: Record<string, string | number | boolean> },
    ) => void;
  }
}

function consentValue(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return (
      window.localStorage.getItem(CONSENT_KEY) ??
      window.localStorage.getItem(LEGACY_CONSENT_KEY)
    );
  } catch {
    return null;
  }
}

export function hasAnalyticsConsent(): boolean {
  return consentValue() === "accepted";
}

function analyticsProvider(): string {
  return process.env.NEXT_PUBLIC_ANALYTICS_PROVIDER ?? "";
}

export function enableAnalytics(): void {
  if (typeof window === "undefined") return;
  const provider = analyticsProvider();
  if (!provider || window.__voyabaseAnalyticsEnabled) return;
  if (document.getElementById("voyabase-analytics")) return;
  window.__voyabaseAnalyticsEnabled = true;

  const script = document.createElement("script");
  script.id = "voyabase-analytics";
  script.async = true;
  script.defer = true;
  const nonce = document
    .querySelector('meta[name="csp-nonce"]')
    ?.getAttribute("content");
  if (nonce) script.nonce = nonce;

  if (provider === "plausible") {
    script.src = "https://plausible.io/js/script.js";
    script.dataset.domain = process.env.NEXT_PUBLIC_ANALYTICS_DOMAIN ?? "";
  } else if (provider === "umami") {
    const url = process.env.NEXT_PUBLIC_UMAMI_URL;
    if (!url) return;
    script.src = url;
    script.dataset.websiteId =
      process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID ?? "";
  } else {
    return;
  }

  document.head.appendChild(script);
}

export function track(
  event: string,
  props: Record<string, string | number | boolean> = {},
): void {
  if (typeof window === "undefined" || !hasAnalyticsConsent()) return;
  if (window.plausible) window.plausible(event, { props });
}
