import type { Metadata } from "next";

import { FeieCalculator } from "@/components/feie-calculator";
import { PublicSiteShell } from "@/components/public-site-shell";
import { ToolLanguageSwitch } from "@/components/tool-language-switch";
import { messages } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "FEIE 330-Day Calculator | Nomad OS",
  description:
    "Check any 12-month window against the 330-day physical presence test for the US foreign earned income exclusion. Free calculator for US digital nomads.",
};

export default async function FeiePage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}) {
  const params = await searchParams;
  const language =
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
            {ui.feieToolTitle}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            {ui.feieToolDesc}
          </p>
        </div>
        <ToolLanguageSwitch language={language} path="/tools/feie" />
      </div>

      <div className="mt-10">
        <FeieCalculator language={language} />
      </div>
    </PublicSiteShell>
  );
}
