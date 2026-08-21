"use client";

import { useEffect, useState } from "react";
import { Download, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { messages } from "@/lib/i18n";
import { safeGet, safeSet } from "@/lib/storage";
import type { Language } from "@/lib/types";

const DISMISS_KEY = "voyabase:install-dismissed:v1";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function InstallPrompt({ language }: { language: Language }) {
  const ui = messages(language);
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(
    null,
  );

  useEffect(() => {
    if (safeGet(DISMISS_KEY) === "1") return;
    function onPrompt(event: Event) {
      event.preventDefault();
      setDeferred(event as BeforeInstallPromptEvent);
    }
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", () => setDeferred(null));
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", () => setDeferred(null));
    };
  }, []);

  if (!deferred) return null;

  function dismiss() {
    safeSet(DISMISS_KEY, "1");
    setDeferred(null);
  }

  return (
    <div className="fixed bottom-20 left-1/2 z-40 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 rounded-md border border-border bg-card p-3 shadow-panel xl:bottom-4">
      <div className="flex items-start gap-2">
        <Download className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
        <p className="min-w-0 flex-1 text-xs leading-relaxed text-foreground">
          {ui.installHint}
        </p>
        <Button
          variant="ghost"
          size="icon"
          onClick={dismiss}
          aria-label={ui.commandClose}
          className="-mr-1 -mt-1 size-7 shrink-0 text-muted-foreground"
        >
          <X className="size-4" />
        </Button>
      </div>
      <div className="mt-2 flex gap-2">
        <Button
          size="sm"
          className="flex-1"
          onClick={() => {
            void deferred.prompt();
            void deferred.userChoice.then(() => setDeferred(null));
          }}
        >
          <Download className="size-4" />
          {ui.installApp}
        </Button>
        <Button variant="outline" size="sm" onClick={dismiss}>
          {ui.notNow}
        </Button>
      </div>
    </div>
  );
}