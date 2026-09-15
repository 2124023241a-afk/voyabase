"use client";

import { useCallback, useEffect, useState } from "react";
import { CalendarPlus, Check, Copy, Link2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { messages } from "@/lib/i18n";
import type { Language } from "@/lib/types";

type SubscribeState =
  | { status: "unconfigured" }
  | { status: "signed-out" }
  | { status: "ready"; url: string; webcalUrl: string }
  | { status: "error" };

export function CalendarSubscribe({
  language,
  accessToken,
}: {
  language: Language;
  accessToken: string | null;
}) {
  const ui = messages(language);
  const [state, setState] = useState<SubscribeState | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    if (!accessToken) {
      const timer = window.setTimeout(() => {
        if (!cancelled) setState({ status: "signed-out" });
      }, 0);
      return () => {
        cancelled = true;
        window.clearTimeout(timer);
      };
    }
    void fetch("/api/calendar/feed-url", {
      headers: { Authorization: `Bearer ${accessToken}` },
    })
      .then(async (response) => {
        if (cancelled) return;
        if (response.status === 501) {
          setState({ status: "unconfigured" });
          return;
        }
        if (!response.ok) {
          setState({ status: "error" });
          return;
        }
        const data = (await response.json()) as {
          url?: string;
          webcalUrl?: string;
        };
        if (data.url && data.webcalUrl) {
          setState({
            status: "ready",
            url: data.url,
            webcalUrl: data.webcalUrl,
          });
        } else {
          setState({ status: "error" });
        }
      })
      .catch(() => {
        if (!cancelled) setState({ status: "error" });
      });
    return () => {
      cancelled = true;
    };
  }, [accessToken]);

  const handleCopy = useCallback(async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard can be unavailable; the URL stays visible.
    }
  }, []);

  if (!state) return null;

  return (
    <section className="mt-8 rounded-md border border-border bg-card p-4 shadow-card">
      <div className="flex items-center gap-2">
        <CalendarPlus className="size-4 text-muted-foreground" />
        <h2 className="text-sm font-semibold">{ui.calendarSubscribe}</h2>
      </div>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
        {ui.calendarSubscribeHint}
      </p>

      {state.status === "signed-out" && (
        <p className="mt-3 text-xs text-muted-foreground">
          {ui.calendarSubscribeSignIn}
        </p>
      )}

      {state.status === "unconfigured" && (
        <p className="mt-3 text-xs text-muted-foreground">
          {ui.calendarSubscribeUnavailable}
        </p>
      )}

      {state.status === "error" && (
        <p className="mt-3 text-xs text-muted-foreground">
          {ui.calendarSubscribeSignIn}
        </p>
      )}

      {state.status === "ready" && (
        <div className="mt-3 space-y-2">
          <div className="flex items-center gap-2 rounded-md border border-border bg-muted/40 px-3 py-2">
            <Link2 className="size-3.5 shrink-0 text-muted-foreground" />
            <code className="min-w-0 flex-1 truncate text-xs">
              {state.url}
            </code>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void handleCopy(state.url)}
            >
              {copied ? (
                <Check className="size-3.5 text-emerald-700" />
              ) : (
                <Copy className="size-3.5" />
              )}
              {copied ? ui.calendarCopied : ui.calendarSubscribeCopy}
            </Button>
          </div>
          <a
            href={state.webcalUrl}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-input bg-card px-3 text-xs font-medium text-foreground transition-colors hover:bg-muted"
          >
            <CalendarPlus className="size-3.5" />
            {ui.calendarSubscribeWebcal}
          </a>
        </div>
      )}
    </section>
  );
}