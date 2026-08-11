"use client";

import { useEffect, useState } from "react";

import { messages } from "@/lib/i18n";
import { STORAGE_KEY } from "@/lib/data-store/local";
import type { Language } from "@/lib/types";

function languageFromStorage(): Language {
  if (typeof window === "undefined") return "zh";
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return "zh";
    const state = JSON.parse(raw) as {
      settings?: { language?: Language };
    };
    const saved = state.settings?.language;
    return saved === "en" || saved === "ja" || saved === "zh"
      ? saved
      : "zh";
  } catch {
    return "zh";
  }
}

export function NotFoundContent() {
  const [language, setLanguage] = useState<Language>("zh");
  const ui = messages(language);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setLanguage(languageFromStorage());
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <>
      <p className="mt-6 text-xs font-medium text-muted-foreground">404</p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight">
        {ui.notFoundTitle}
      </h1>
      <p className="mt-2 max-w-sm text-sm text-muted-foreground">
        {ui.notFoundDesc}
      </p>
    </>
  );
}

export function NotFoundBackLabel() {
  const [language, setLanguage] = useState<Language>("zh");
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setLanguage(languageFromStorage());
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);
  return <>{messages(language).notFoundBack}</>;
}
