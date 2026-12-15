"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Cookie } from "lucide-react";

import {
  CONSENT_KEY,
  enableAnalytics,
  track,
} from "@/lib/analytics";
import { messages } from "@/lib/i18n";
import { STORAGE_KEY } from "@/lib/data-store/local";
import type { Language } from "@/lib/types";

function readLanguage(): Language {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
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

export function CookieConsent() {
  const [mounted, setMounted] = useState(false);
  const [language, setLanguage] = useState<Language>("en");
  const [hasConsent, setHasConsent] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const ui = messages(language);

  useEffect(() => {
    const listener = () => setHasConsent(readConsent());
    window.addEventListener("storage", listener);
    const timer = window.setTimeout(() => {
      setLanguage(readLanguage());
      setHasConsent(readConsent());
      setMounted(true);
    }, 0);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("storage", listener);
    };
  }, []);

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

  if (!mounted || hasConsent || dismissed) return null;

  return (
    <div className="fixed inset-x-4 bottom-4 z-30 ml-auto mr-4 max-w-md rounded-lg border border-border bg-card/96 p-4 shadow-panel backdrop-blur-xl sm:bottom-5 sm:right-5 sm:left-auto">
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
        <div className="flex shrink-0 flex-col gap-2">
          <button
            type="button"
            onClick={decline}
            className="whitespace-nowrap rounded-md border border-input px-3 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted"
          >
            {ui.cookieConsentDecline}
          </button>
          <button
            type="button"
            onClick={accept}
            className="whitespace-nowrap rounded-md bg-foreground px-3 py-1.5 text-xs font-medium text-background"
          >
            {ui.cookieConsentAccept}
          </button>
        </div>
      </div>
    </div>
  );
}
