"use client";

import { useEffect, useState } from "react";
import { HardDrive, Share, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { messages } from "@/lib/i18n";
import { safeGet, safeSet } from "@/lib/storage";
import {
  classifyStorageRisk,
  isInstalledPwa,
  isIosUserAgent,
  requestPersistentStorage,
} from "@/lib/storage-risk";
import type { Language } from "@/lib/types";

const DISMISS_KEY = "voyabase:ios-storage-notice:v1";

export function StorageNotice({
  language,
  hasData,
  onOpenSettings,
}: {
  language: Language;
  hasData: boolean;
  onOpenSettings?: () => void;
}) {
  const ui = messages(language);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    void requestPersistentStorage();
    const timer = window.setTimeout(() => {
      const risk = classifyStorageRisk({
        isIos: isIosUserAgent(navigator.userAgent),
        isStandalone: isInstalledPwa(),
        hasData,
        dismissed: safeGet(DISMISS_KEY) === "1",
      });
      setVisible(risk === "warn");
    }, 0);
    return () => window.clearTimeout(timer);
  }, [hasData]);

  if (!visible) return null;

  function dismiss() {
    safeSet(DISMISS_KEY, "1");
    setVisible(false);
  }

  return (
    <div className="mb-6 rounded-md border border-amber-200 bg-amber-50/70 p-4">
      <div className="flex items-start gap-2">
        <HardDrive className="mt-0.5 size-4 shrink-0 text-amber-700" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-amber-900">
            {ui.iosStorageTitle}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-amber-800">
            {ui.iosStorageBody}
          </p>
          <p className="mt-2 flex items-center gap-1 text-xs text-amber-800">
            <Share className="size-3.5" />
            {ui.iosStorageInstall}
          </p>
        </div>
        <button
          type="button"
          onClick={dismiss}
          aria-label={ui.commandClose}
          className="shrink-0 rounded p-0.5 text-amber-700 transition-colors hover:bg-amber-100"
        >
          <X className="size-4" />
        </button>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {onOpenSettings && (
          <Button size="sm" onClick={onOpenSettings}>
            {ui.iosStorageBackup}
          </Button>
        )}
        <Button variant="outline" size="sm" onClick={dismiss}>
          {ui.gotIt}
        </Button>
      </div>
    </div>
  );
}