"use client";

import { useSyncExternalStore, useState } from "react";
import Link from "next/link";
import { Cookie } from "lucide-react";

import {
  CONSENT_KEY,
  enableAnalytics,
  track,
} from "@/lib/analytics";
import { messages } from "@/lib/i18n";
import type { Language } from "@/lib/types";

function readLanguage(): Language {
  try {
    const raw = window.localStorage.getItem("nomad-os:state:v3");
    if (raw) {
      const parsed = JSON.parse(raw) as {
        settings?: { language?: Language };
      };
      const language = parsed.settings?.language;
      if (language === "zh" || language === "ja" || language === "en") {
        return language;
      }
    }
  } catch {
    // Fall back to English when state is unavailable or malformed.
  }
  return "en";
}

function readConsent(): boolean {
  try {
    const value = window.localStorage.getItem(CONSENT_KEY);
    return value === "accepted" || value === "declined";
  } catch {
    return false;
  }
}

function subscribeConsent(callback: () => void) {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

export function CookieConsent() {
  const ui = messages(readLanguage());
  const hasConsent = useSyncExternalStore(
    subscribeConsent,
    readConsent,
    () => false,
  );
  const [dismissed, setDismissed] = useState(false);

  function accept() {
    try {
      window.localStorage.setItem(CONSENT_KEY, "accepted");
    } catch {
      // Local storage may be unavailable; hide the notice anyway.
    }
    enableAnalytics();
    track("analytics_consent", { value: "accepted" });
    setDismissed(true);
  }

  function decline() {
    try {
      window.localStorage.setItem(CONSENT_KEY, "declined");
    } catch {
      // Local storage may be unavailable; hide the notice anyway.
    }
    setDismissed(true);
  }

  if (hasConsent || dismissed) return null;

  return (
    <div className="fixed inset-x-4 bottom-4 z-50 mx-auto max-w-xl rounded-lg border border-border bg-card p-4 shadow-card">
      <div className="flex items-start gap-3">
        <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-accent">
          <Cookie className="size-4 text-accent-foreground" />
        </div>
        <div className="min-w-0 flex-1 text-xs leading-relaxed text-muted-foreground">
          <p className="font-medium text-foreground">{ui.cookieConsentTitle}</p>
          <p className="mt-1">
            {ui.cookieConsentBody}{" "}
            <Link
              href="/privacy"
              className="font-medium text-foreground underline"
            >
              {ui.cookieConsentPrivacy}
            </Link>
            .
          </p>
        </div>
        <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={decline}
            className="rounded-md border border-input px-3 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted"
          >
            {ui.cookieConsentDecline}
          </button>
          <button
            type="button"
            onClick={accept}
            className="rounded-md bg-foreground px-3 py-1.5 text-xs font-medium text-background"
          >
            {ui.cookieConsentAccept}
          </button>
        </div>
      </div>
    </div>
  );
}
