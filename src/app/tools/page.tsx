import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowUpRight,
  BarChart3,
  Globe,
  Landmark,
  Medal,
  PiggyBank,
  Plane,
  ShieldCheck,
  Sparkles,
  Wrench,
} from "lucide-react";

import { PageHeading } from "@/components/page-heading";
import { PublicSiteShell } from "@/components/public-site-shell";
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

  const supportingTools = [
    {
      href: `/tools/feie?lang=${language}`,
      title: ui.toolsFeie,
      description: ui.toolsFeieDesc,
      icon: Plane,
      tone: "border-indigo-700/12 bg-indigo-50 text-indigo-700",
    },
    {
      href: "/compare",
      title: ui.compareTitle,
      description: ui.compareHint,
      icon: BarChart3,
      tone: "border-teal-700/12 bg-teal-50 text-teal-700",
    },
    {
      href: `/cities?lang=${language}`,
      title: ui.citiesTitle,
      description: ui.citiesHint,
      icon: Medal,
      tone: "border-amber-700/12 bg-amber-50 text-amber-700",
    },
    {
      href: `/tools/runway?lang=${language}`,
      title: ui.runwayTitle,
      description: ui.runwayHint,
      icon: PiggyBank,
      tone: "border-emerald-700/12 bg-emerald-50 text-emerald-700",
    },
  ];

  return (
    <PublicSiteShell language={language}>
      <PageHeading
        language={language}
        path="/tools"
        label={
          <span className="flex items-center gap-1.5">
            <Wrench className="size-3.5" />
            {ui.navTools}
          </span>
        }
        title={ui.toolsTitle}
        titleClassName="mt-3 max-w-3xl text-4xl font-semibold tracking-[-0.045em] sm:text-5xl"
        description={ui.toolsHint}
      />

      <div className="mt-10 grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
        <Link
          href={`/tools/tax-residency?lang=${language}`}
          className="surface-noise group flex min-h-80 flex-col overflow-hidden rounded-lg border border-primary bg-primary p-6 text-primary-foreground shadow-panel transition-transform duration-200 hover:-translate-y-0.5 sm:p-8"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex size-11 items-center justify-center rounded-md border border-white/10 bg-white/10 text-emerald-100">
              <Landmark className="size-5" />
            </div>
            <span className="rounded-md border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.14em] text-primary-foreground/60">
              {ui.toolsOpen}
            </span>
          </div>
          <h2 className="mt-8 max-w-md text-2xl font-semibold tracking-[-0.03em]">
            {ui.toolsResidency}
          </h2>
          <p className="mt-3 max-w-lg text-sm leading-relaxed text-primary-foreground/70">
            {ui.toolsResidencyDesc}
          </p>
          <span className="mt-auto inline-flex items-center gap-1.5 pt-7 text-xs font-medium">
            {ui.toolsOpen}
            <ArrowUpRight className="size-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </span>
        </Link>

        <Link
          href={`/tools/schengen?lang=${language}`}
          className="group flex min-h-80 flex-col rounded-lg border border-border bg-card p-6 shadow-card transition-[border-color,transform] duration-200 hover:-translate-y-0.5 hover:border-primary/25 sm:p-8"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex size-11 items-center justify-center rounded-md border border-sky-700/12 bg-sky-50 text-sky-700">
              <Globe className="size-5" />
            </div>
            <span className="rounded-md border border-border bg-muted/55 px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
              {ui.toolsOpen}
            </span>
          </div>
          <h2 className="mt-8 max-w-sm text-2xl font-semibold tracking-[-0.03em]">
            {ui.toolsSchengen}
          </h2>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted-foreground">
            {ui.toolsSchengenDesc}
          </p>
          <span className="mt-auto inline-flex items-center gap-1.5 pt-7 text-xs font-medium">
            {ui.toolsOpen}
            <ArrowUpRight className="size-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </span>
        </Link>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {supportingTools.map((tool) => (
          <Link
            key={tool.href}
            href={tool.href}
            className="group flex items-start gap-4 rounded-lg border border-border bg-card p-5 shadow-card transition-[border-color,transform] duration-200 hover:-translate-y-0.5 hover:border-primary/25"
          >
            <div
              className={`flex size-10 shrink-0 items-center justify-center rounded-md border ${tool.tone}`}
            >
              <tool.icon className="size-4" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-sm font-semibold">{tool.title}</h2>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                {tool.description}
              </p>
              <span className="mt-3 inline-flex items-center gap-1 text-xs font-medium">
                {ui.toolsOpen}
                <ArrowUpRight className="size-3" />
              </span>
            </div>
          </Link>
        ))}
      </div>

      <section className="mt-8 flex flex-col gap-5 rounded-lg border border-border bg-card p-5 shadow-card sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-accent text-accent-foreground">
            <Sparkles className="size-4" />
          </span>
          <div>
            <p className="text-sm font-semibold">{ui.workbench}</p>
            <p className="mt-1 max-w-xl text-xs leading-relaxed text-muted-foreground">
              {ui.toolsHint}
            </p>
          </div>
        </div>
        <Link
          href="/"
          className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-md bg-primary px-4 text-xs font-medium text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
        >
          <ShieldCheck className="size-4" />
          {ui.pricingOpenWorkbench}
          <ArrowUpRight className="size-3.5" />
        </Link>
      </section>
    </PublicSiteShell>
  );
}
