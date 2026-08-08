import type { Metadata } from "next";
import Link from "next/link";
import { Landmark, Globe, Wrench } from "lucide-react";

import { PublicSiteShell } from "@/components/public-site-shell";
import { ToolLanguageSwitch } from "@/components/tool-language-switch";
import { messages } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Digital Nomad Tools - Visa and Tax Calculators | Nomad OS",
  description:
    "Free 183-day tax residency calculator and Schengen 90/180 visa calculator for digital nomads. Instant results, no sign-up required.",
};

export default async function ToolsPage({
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
          <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <Wrench className="size-3.5" />
            {ui.navTools}
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight">
            {ui.toolsTitle}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            {ui.toolsHint}
          </p>
        </div>
        <ToolLanguageSwitch language={language} path="/tools" />
      </div>

      <div className="mt-10 grid gap-4 md:grid-cols-2">
        <Link
          href={`/tools/tax-residency?lang=${language}`}
          className="group rounded-md border border-border bg-card p-6 shadow-card transition-colors hover:border-foreground/30"
        >
          <div className="flex size-10 items-center justify-center rounded-md border border-emerald-200 bg-emerald-50 text-emerald-700">
            <Landmark className="size-5" />
          </div>
          <h2 className="mt-4 text-base font-semibold">
            {ui.toolsResidency}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            {ui.toolsResidencyDesc}
          </p>
          <span className="mt-4 inline-block text-xs font-medium text-foreground underline-offset-4 group-hover:underline">
            {ui.toolsOpen}
          </span>
        </Link>

        <Link
          href={`/tools/schengen?lang=${language}`}
          className="group rounded-md border border-border bg-card p-6 shadow-card transition-colors hover:border-foreground/30"
        >
          <div className="flex size-10 items-center justify-center rounded-md border border-sky-200 bg-sky-50 text-sky-700">
            <Globe className="size-5" />
          </div>
          <h2 className="mt-4 text-base font-semibold">
            {ui.toolsSchengen}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            {ui.toolsSchengenDesc}
          </p>
          <span className="mt-4 inline-block text-xs font-medium text-foreground underline-offset-4 group-hover:underline">
            {ui.toolsOpen}
          </span>
        </Link>
      </div>
    </PublicSiteShell>
  );
}
