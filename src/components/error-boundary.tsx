"use client";

import { Component, type ReactNode } from "react";

import { reportClientError } from "@/lib/error-report";
import { messages } from "@/lib/i18n";
import { STORAGE_KEY } from "@/lib/data-store/local";
import type { Language } from "@/lib/types";

function languageFromStorage(): Language {
  if (typeof window === "undefined") return "en";
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return "en";
    const state = JSON.parse(raw) as {
      settings?: { language?: Language };
    };
    const saved = state.settings?.language;
    return saved === "en" || saved === "ja" || saved === "zh" ? saved : "en";
  } catch {
    return "en";
  }
}

export class ErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean; language: Language }
> {
  state = { hasError: false, language: "en" as Language };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: { componentStack?: string }) {
    reportClientError({
      message: error?.message ?? "Unknown boundary error",
      stack: error?.stack,
      source: info?.componentStack,
    });
  }

  componentDidMount() {
    this.setState({ language: languageFromStorage() });
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    const ui = messages(this.state.language);
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center bg-background px-4 text-center text-foreground">
        <p className="text-xs font-medium text-muted-foreground">500</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">
          {ui.errorTitle}
        </h1>
        <p className="mt-2 max-w-sm text-sm text-muted-foreground">
          {ui.errorDesc}
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-6 inline-flex h-9 items-center rounded-md bg-foreground px-4 text-sm font-medium text-background transition-transform active:scale-[0.98]"
        >
          {ui.errorRefresh}
        </button>
      </main>
    );
  }
}
