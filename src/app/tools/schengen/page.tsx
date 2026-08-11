import type { Metadata } from "next";

import { PublicSiteShell } from "@/components/public-site-shell";
import { SchengenCalculator } from "@/components/schengen-calculator";
import { ToolLanguageSwitch } from "@/components/tool-language-switch";
import { messages } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Schengen 90/180 Calculator | Voyabase",
  description:
    "Count days inside any 180-day rolling window and see how many Schengen visa-free days remain. Free calculator for digital nomads.",
};

export default async function SchengenPage({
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
            {ui.schengenTitle}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            {ui.toolsSchengenDesc}
          </p>
        </div>
        <ToolLanguageSwitch language={language} path="/tools/schengen" />
      </div>

      <div className="mt-10">
        <SchengenCalculator language={language} />
      </div>
    </PublicSiteShell>
  );
}
