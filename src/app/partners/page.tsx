import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Compass,
  ExternalLink,
  Home,
  Landmark,
  ShieldCheck,
} from "lucide-react";

import { PublicSiteShell } from "@/components/public-site-shell";
import { ToolLanguageSwitch } from "@/components/tool-language-switch";
import { messages } from "@/lib/i18n";
import { PARTNERS } from "@/lib/partners";
import type { Language } from "@/lib/types";

export const metadata: Metadata = {
  title: "Partners - Nomad OS",
  description:
    "Curated services for digital nomads: money, insurance, city research and mid-term housing.",
};

const partnerIcons = {
  wise: Landmark,
  safetywing: ShieldCheck,
  nomadlist: BarChart3,
  flatio: Home,
} as const;

const partnerTones = {
  wise: "border-emerald-200 bg-emerald-50 text-emerald-700",
  safetywing: "border-sky-200 bg-sky-50 text-sky-700",
  nomadlist: "border-amber-200 bg-amber-50 text-amber-700",
  flatio: "border-teal-200 bg-teal-50 text-teal-700",
} as const;

export default async function PartnersPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}) {
  const params = await searchParams;
  const language: Language =
    params.lang === "zh" || params.lang === "ja" ? params.lang : "en";
  const ui = messages(language);

  const benefits = [
    {
      icon: Landmark,
      text: ui.partnerBenefitFinance,
      tone: "border-emerald-200 bg-emerald-50 text-emerald-700",
    },
    {
      icon: ShieldCheck,
      text: ui.partnerBenefitInsurance,
      tone: "border-sky-200 bg-sky-50 text-sky-700",
    },
    {
      icon: BarChart3,
      text: ui.partnerBenefitResearch,
      tone: "border-amber-200 bg-amber-50 text-amber-700",
    },
  ];

  return (
    <PublicSiteShell language={language}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-muted-foreground">
            {ui.navPartners}
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight">
            {ui.partnersTitle}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            {ui.partnersSubtitle}
          </p>
        </div>
        <ToolLanguageSwitch language={language} path="/partners" />
      </div>

      <div className="mt-10 grid gap-4 md:grid-cols-2">
        {PARTNERS.map((partner) => {
          const PartnerIcon =
            partnerIcons[partner.id as keyof typeof partnerIcons] ?? Compass;
          const tone =
            partnerTones[partner.id as keyof typeof partnerTones] ??
            "border-border bg-muted text-muted-foreground";
          return (
            <a
              key={partner.id}
              href={partner.url}
              target="_blank"
              rel="noreferrer"
              className="group flex flex-col rounded-md border border-border bg-card p-5 shadow-card transition-colors hover:border-foreground/30"
            >
              <div className="flex items-start justify-between gap-3">
                <div
                  className={`flex size-10 items-center justify-center rounded-md border ${tone}`}
                >
                  <PartnerIcon className="size-5" />
                </div>
                <ExternalLink className="size-4 text-muted-foreground transition-colors group-hover:text-foreground" />
              </div>
              <h2 className="mt-4 text-base font-semibold">{partner.name}</h2>
              <p className="mt-1 text-xs font-medium text-muted-foreground">
                {ui[partner.categoryKey]}
              </p>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                {ui[partner.taglineKey]}
              </p>
              <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-medium text-foreground underline-offset-4 group-hover:underline">
                {ui.partnerVisit}
                <ArrowRight className="size-3.5" />
              </span>
            </a>
          );
        })}
      </div>

      <section className="mt-12">
        <h2 className="text-lg font-semibold">{ui.partnersBenefitsTitle}</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {benefits.map((benefit, index) => (
            <div
              key={index}
              className="rounded-md border border-border bg-card p-5"
            >
              <div
                className={`flex size-9 items-center justify-center rounded-md border ${benefit.tone}`}
              >
                <benefit.icon className="size-4" />
              </div>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                {benefit.text}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-12 rounded-md border border-border bg-card p-6 sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-xl">
            <h2 className="text-xl font-semibold">{ui.partnersCtaTitle}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {ui.partnersCtaDesc}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/"
              className="inline-flex h-9 items-center gap-2 rounded-md bg-foreground px-4 text-sm font-medium text-background transition-transform active:scale-[0.98]"
            >
              {ui.partnersCtaOpen}
              <ArrowRight className="size-4" />
            </Link>
            <Link
              href="/pricing"
              className="inline-flex h-9 items-center rounded-md border border-input bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted"
            >
              {ui.pricing}
            </Link>
          </div>
        </div>
      </section>

      <p className="mt-6 text-xs leading-relaxed text-muted-foreground">
        {ui.partnerDisclaimer}
      </p>
    </PublicSiteShell>
  );
}
