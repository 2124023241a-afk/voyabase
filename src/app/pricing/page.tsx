import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowUpRight,
  Check,
  Compass,
  Crown,
  Rocket,
  Users,
} from "lucide-react";

import { PageHeading } from "@/components/page-heading";
import { PublicSiteShell } from "@/components/public-site-shell";
import { messages } from "@/lib/i18n";
import type { Language } from "@/lib/types";

export const metadata: Metadata = {
  title: "Pricing · Voyabase",
  description:
    "Free local-first tools for digital nomads, Pro for unlimited stays, finance exports and compliance reminders.",
};

function tiersFor(ui: ReturnType<typeof messages>) {
  return [
    {
      id: "free",
      name: ui.planFree,
      price: ui.planFreePrice,
      period: ui.planFreePeriod,
      icon: Compass,
      features: [
        ui.freeFeatureStays,
        ui.freeFeatureTransactions,
        ui.freeFeatureVisa,
        ui.freeFeatureBackup,
        ui.freeFeatureLanguages,
      ],
      cta: ui.pricingOpenWorkbench,
      href: "/",
      highlighted: false,
    },
    {
      id: "pro",
      name: ui.planPro,
      price: ui.planProPrice,
      period: ui.planProPeriod,
      icon: Crown,
      features: [
        ui.proFeatureUnlimited,
        ui.proFeatureActualDays,
        ui.proFeatureThresholdDate,
        ui.proFeatureResidency,
        ui.proFeatureFeie,
        ui.proFeatureTravel,
        ui.proFeatureCsv,
        ui.proFeatureReports,
        ui.proFeatureCloud,
      ],
      cta: ui.pricingUpgrade,
      href: "/finance",
      highlighted: true,
    },
    {
      id: "team",
      name: ui.planTeam,
      price: ui.planTeamPrice,
      period: ui.planTeamPeriod,
      icon: Users,
      features: [
        ui.teamFeatureCompliance,
        ui.teamFeatureTaxCalendar,
        ui.teamFeatureTimezone,
        ui.teamFeatureInvites,
        ui.teamFeatureBilling,
      ],
      cta: ui.pricingTeamCta,
      href: "/team",
      highlighted: false,
    },
  ];
}

export default async function PricingPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}) {
  const params = await searchParams;
  const language: Language =
    params.lang === "zh" || params.lang === "ja" ? params.lang : "en";
  const ui = messages(language);
  const tiers = tiersFor(ui);
  const free = tiers[0];
  const pro = tiers[1];
  const team = tiers[2];

  return (
    <PublicSiteShell language={language}>
      <PageHeading
        language={language}
        path="/pricing"
        label={ui.pricing}
        title={ui.pricingTitle}
        titleClassName="mt-3 max-w-4xl text-4xl font-semibold tracking-[-0.045em] sm:text-5xl"
        description={ui.pricingSubtitle}
      />

      <div className="mt-10 grid gap-4 lg:grid-cols-2">
        <section className="flex flex-col rounded-lg border border-border bg-card p-6 shadow-card sm:p-7">
          <div className="flex items-center gap-2">
            <free.icon className="size-4 text-muted-foreground" />
            <h2 className="text-sm font-semibold">{free.name}</h2>
          </div>
          <div className="mt-5 flex items-end gap-2">
            <p className="text-4xl font-semibold tracking-[-0.04em] tabular-nums">
              {free.price}
            </p>
            <p className="pb-1 text-xs text-muted-foreground">{free.period}</p>
          </div>
          <ul className="mt-7 space-y-3 text-sm">
            {free.features.map((feature) => (
              <li key={feature} className="flex items-start gap-2">
                <Check className="mt-0.5 size-4 shrink-0 text-emerald-700" />
                {feature}
              </li>
            ))}
          </ul>
          <Link
            href={free.href}
            className="mt-10 inline-flex h-10 items-center justify-center gap-2 rounded-md border border-input bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted lg:mt-auto"
          >
            {free.cta}
            <ArrowUpRight className="size-3.5" />
          </Link>
        </section>

        <section className="surface-noise flex flex-col overflow-hidden rounded-lg border border-primary bg-primary p-6 text-primary-foreground shadow-panel sm:p-7">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <pro.icon className="size-4 text-emerald-200" />
              <h2 className="text-sm font-semibold">{pro.name}</h2>
            </div>
            <span className="rounded-md border border-white/10 bg-white/10 px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.14em] text-primary-foreground/75">
              {ui.pricingRecommended}
            </span>
          </div>
          <div className="mt-5 flex items-end gap-2">
            <p className="text-4xl font-semibold tracking-[-0.04em] tabular-nums">
              {pro.price}
            </p>
            <p className="pb-1 text-xs text-primary-foreground/60">
              {pro.period}
            </p>
          </div>
          <ul className="mt-7 grid gap-3 text-sm sm:grid-cols-2">
            {pro.features.map((feature) => (
              <li key={feature} className="flex items-start gap-2">
                <Check className="mt-0.5 size-4 shrink-0 text-emerald-200" />
                <span className="text-primary-foreground/88">{feature}</span>
              </li>
            ))}
          </ul>
          <Link
            href={pro.href}
            className="mt-10 inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary-foreground px-4 text-sm font-medium text-primary transition-transform active:translate-y-px lg:mt-auto"
          >
            <Crown className="size-4" />
            {pro.cta}
          </Link>
        </section>
      </div>

      <section className="mt-4 grid gap-6 rounded-lg border border-border bg-card p-6 shadow-card lg:grid-cols-[0.8fr_1.6fr_auto] lg:items-center">
        <div>
          <div className="flex items-center gap-2">
            <team.icon className="size-4 text-muted-foreground" />
            <h2 className="text-sm font-semibold">{team.name}</h2>
          </div>
          <p className="mt-3 text-3xl font-semibold tracking-[-0.04em] tabular-nums">
            {team.price}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">{team.period}</p>
        </div>
        <ul className="grid gap-2.5 text-sm sm:grid-cols-2">
          {team.features.map((feature) => (
            <li key={feature} className="flex items-start gap-2">
              <Check className="mt-0.5 size-4 shrink-0 text-emerald-700" />
              {feature}
            </li>
          ))}
        </ul>
        <Link
          href={team.href}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-input bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted"
        >
          <Users className="size-4" />
          {team.cta}
        </Link>
      </section>

      <div className="mt-8 flex items-start gap-2 rounded-lg border border-border bg-card/60 px-4 py-3 text-xs text-muted-foreground">
        <Rocket className="mt-0.5 size-3.5 shrink-0" />
        <p>{ui.pricingDisclaimer}</p>
      </div>
    </PublicSiteShell>
  );
}
