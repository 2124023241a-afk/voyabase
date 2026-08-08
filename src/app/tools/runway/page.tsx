import type { Metadata } from "next";

import { PublicSiteShell } from "@/components/public-site-shell";
import { RunwayCalculator } from "@/components/runway-calculator";
import { ToolLanguageSwitch } from "@/components/tool-language-switch";
import { messages } from "@/lib/i18n";
import type { Language } from "@/lib/types";

export const metadata: Metadata = {
  title: "Financial Runway Calculator for Digital Nomads | Nomad OS",
  description:
    "Calculate how long your savings last based on monthly spending. Free financial runway tool for digital nomads.",
};

export default async function RunwayPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}) {
  const params = await searchParams;
  const language: Language =
    params.lang === "zh" || params.lang === "ja" ? params.lang : "en";
  const ui = messages(language);

  return (
    <PublicSiteShell language={language}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-muted-foreground">
            {ui.navTools}
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight">
            {ui.runwayTitle}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            {ui.runwayHint}
          </p>
        </div>
        <ToolLanguageSwitch language={language} path="/tools/runway" />
      </div>

      <div className="mt-10">
        <RunwayCalculator
          language={language}
          today={new Date().toISOString().slice(0, 10)}
        />
      </div>
    </PublicSiteShell>
  );
}
