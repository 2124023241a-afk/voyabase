import type { Metadata } from "next";
import Link from "next/link";
import {
  BarChart3,
  Globe,
  Landmark,
  Medal,
  PiggyBank,
  Plane,
  Wrench,
} from "lucide-react";

import { PublicSiteShell } from "@/components/public-site-shell";
import { ToolLanguageSwitch } from "@/components/tool-language-switch";
import { messages } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Digital Nomad Tools - Visa and Tax Calculators | Voyabase",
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
          className="group flex min-h-72 flex-col rounded-md border border-border bg-card p-6 shadow-card transition-colors hover:border-foreground/30"
        >
          <div className="flex size-10 items-center justify-center rounded-md border border-emerald-200 bg-emerald-50 text-emerald-700">
            <Landmark className="size-5" />
          </div>
          <h2 className="mt-4 text-base font-semibold">
            {ui.toolsResidency}
          </h2>
          <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
            {ui.toolsResidencyDesc}
          </p>
          <span className="mt-auto inline-block pt-4 text-xs font-medium text-foreground underline-offset-4 group-hover:underline">
            {ui.toolsOpen}
          </span>
        </Link>

        <Link
          href={`/tools/schengen?lang=${language}`}
          className="group flex min-h-72 flex-col rounded-md border border-border bg-card p-6 shadow-card transition-colors hover:border-foreground/30"
        >
          <div className="flex size-10 items-center justify-center rounded-md border border-sky-200 bg-sky-50 text-sky-700">
            <Globe className="size-5" />
          </div>
          <h2 className="mt-4 text-base font-semibold">
            {ui.toolsSchengen}
          </h2>
          <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
            {ui.toolsSchengenDesc}
          </p>
          <span className="mt-auto inline-block pt-4 text-xs font-medium text-foreground underline-offset-4 group-hover:underline">
            {ui.toolsOpen}
          </span>
        </Link>

        <Link
          href={`/tools/feie?lang=${language}`}
          className="group flex min-h-72 flex-col rounded-md border border-border bg-card p-6 shadow-card transition-colors hover:border-foreground/30"
        >
          <div className="flex size-10 items-center justify-center rounded-md border border-indigo-200 bg-indigo-50 text-indigo-700">
            <Plane className="size-5" />
          </div>
          <h2 className="mt-4 text-base font-semibold">{ui.toolsFeie}</h2>
          <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
            {ui.toolsFeieDesc}
          </p>
          <span className="mt-auto inline-block pt-4 text-xs font-medium text-foreground underline-offset-4 group-hover:underline">
            {ui.toolsOpen}
          </span>
        </Link>

        <Link
          href="/compare"
          className="group rounded-md border border-border bg-card p-6 shadow-card transition-colors hover:border-foreground/30 md:col-span-2"
        >
          <div className="flex items-center gap-4">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-md border border-teal-200 bg-teal-50 text-teal-700">
              <BarChart3 className="size-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-semibold">{ui.compareTitle}</h2>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                {ui.compareHint}
              </p>
            </div>
            <span className="ml-auto hidden shrink-0 text-xs font-medium text-foreground underline-offset-4 group-hover:underline sm:inline-block">
              {ui.toolsOpen}
            </span>
          </div>
        </Link>

        <Link
          href={`/cities?lang=${language}`}
          className="group rounded-md border border-border bg-card p-6 shadow-card transition-colors hover:border-foreground/30 md:col-span-2"
        >
          <div className="flex items-center gap-4">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-md border border-amber-200 bg-amber-50 text-amber-700">
              <Medal className="size-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-semibold">{ui.citiesTitle}</h2>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                {ui.citiesHint}
              </p>
            </div>
            <span className="ml-auto hidden shrink-0 text-xs font-medium text-foreground underline-offset-4 group-hover:underline sm:inline-block">
              {ui.toolsOpen}
            </span>
          </div>
        </Link>

        <Link
          href={`/tools/runway?lang=${language}`}
          className="group rounded-md border border-border bg-card p-6 shadow-card transition-colors hover:border-foreground/30 md:col-span-2"
        >
          <div className="flex items-center gap-4">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-md border border-emerald-200 bg-emerald-50 text-emerald-700">
              <PiggyBank className="size-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-semibold">{ui.runwayTitle}</h2>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                {ui.runwayHint}
              </p>
            </div>
            <span className="ml-auto hidden shrink-0 text-xs font-medium text-foreground underline-offset-4 group-hover:underline sm:inline-block">
              {ui.toolsOpen}
            </span>
          </div>
        </Link>
      </div>
    </PublicSiteShell>
  );
}
