import type { Metadata } from "next";
import Link from "next/link";
import { Check, Compass, Crown, Rocket, Users } from "lucide-react";

import { PublicSiteShell } from "@/components/public-site-shell";
import { ToolLanguageSwitch } from "@/components/tool-language-switch";
import { messages } from "@/lib/i18n";
import type { Language } from "@/lib/types";

export const metadata: Metadata = {
  title: "Pricing · Nomad OS",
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

  return (
    <PublicSiteShell language={language}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-muted-foreground">
            {ui.pricing}
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight">
            {ui.pricingTitle}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            {ui.pricingSubtitle}
          </p>
        </div>
        <ToolLanguageSwitch language={language} path="/pricing" />
      </div>

      <div className="mt-10 grid gap-4 md:grid-cols-3">
        {tiers.map((tier) => (
          <section
            key={tier.id}
            className={
              tier.highlighted
                ? "rounded-lg border-2 border-primary bg-card p-5 shadow-card"
                : "rounded-lg border border-border bg-card p-6 shadow-card"
            }
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <tier.icon className="size-4 text-muted-foreground" />
                <h2 className="text-sm font-semibold">{tier.name}</h2>
              </div>
              {tier.highlighted && (
                <span className="rounded-md bg-accent px-2 py-0.5 text-xs font-medium text-accent-foreground">
                  {ui.pricingRecommended}
                </span>
              )}
            </div>

            <p className="mt-4 text-2xl font-semibold tabular-nums">
              {tier.price}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {tier.period}
            </p>

              <ul className="mt-5 space-y-2.5 text-sm">
                {tier.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2">
                    <Check className="mt-0.5 size-4 shrink-0 text-emerald-700" />
                  {feature}
                  </li>
                ))}
            </ul>

            <Link
              href={tier.href}
              className={
                tier.highlighted
                  ? "mt-5 inline-flex h-9 w-full items-center justify-center gap-2 rounded-md bg-foreground px-4 text-sm font-medium text-background transition-transform active:scale-[0.98]"
                  : tier.id === "team"
                    ? "mt-5 inline-flex h-9 w-full items-center justify-center gap-2 rounded-md border border-input bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                    : "mt-5 inline-flex h-9 w-full items-center justify-center gap-2 rounded-md border border-input bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted"
              }
            >
              {tier.id === "pro" && <Crown className="size-4" />}
              {tier.id === "team" && <Users className="size-4" />}
              {tier.cta}
            </Link>
          </section>
        ))}
      </div>

      <div className="mt-12 flex items-start gap-2 rounded-lg border border-border bg-card/60 px-4 py-3 text-xs text-muted-foreground">
        <Rocket className="mt-0.5 size-3.5 shrink-0" />
        <p>{ui.pricingDisclaimer}</p>
      </div>
    </PublicSiteShell>
  );
}
