"use client";

import { Languages } from "lucide-react";
import { useRouter } from "next/navigation";

import type { Language } from "@/lib/types";

export function ToolLanguageSwitch({
  language,
  path,
}: {
  language: Language;
  path: string;
}) {
  const router = useRouter();
  const next: Record<Language, Language> = {
    en: "zh",
    zh: "ja",
    ja: "en",
  };

  return (
    <button
      type="button"
      onClick={() => router.push(`${path}?lang=${next[language]}`)}
      className="inline-flex h-8 items-center gap-1.5 rounded-md border border-input bg-card px-3 text-xs font-medium text-foreground transition-colors hover:bg-muted"
      aria-label={`Switch language to ${next[language]}`}
    >
      <Languages className="size-3.5" />
      {next[language].toUpperCase()}
    </button>
  );
}
