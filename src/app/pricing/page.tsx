import type { Metadata } from "next";
import Link from "next/link";
import { Compass, Crown, Rocket, Users } from "lucide-react";

export const metadata: Metadata = {
  title: "Pricing · Nomad OS",
  description:
    "Free local-first tools for digital nomads, Pro for unlimited stays, finance exports and compliance reminders.",
};

const tiers = [
  {
    id: "free",
    name: "Free",
    price: "$0",
    period: "forever",
    icon: Compass,
    features: [
      "2 active stays",
      "30 transactions",
      "Visa and tax reminders",
      "Local backup and restore",
      "English, Chinese and Japanese",
    ],
    cta: "Open workbench",
    href: "/",
    highlighted: false,
  },
  {
    id: "pro",
    name: "Pro",
    price: "$9",
    period: "per month",
    icon: Crown,
    features: [
      "Unlimited stays and transactions",
      "183-day tax residency tracker",
      "Annual travel overview and destination ranking",
      "CSV export and PDF reports",
      "Bank CSV import",
      "Customer Portal billing",
      "Cloud sync with Supabase",
    ],
    cta: "Upgrade to Pro",
    href: "/finance",
    highlighted: true,
  },
  {
    id: "team",
    name: "Team",
    price: "Contact",
    period: "per member",
    icon: Users,
    features: [
      "Remote compliance dashboard",
      "Team tax calendar",
      "Timezone availability links",
      "Invite-based member management",
      "Billed per member",
    ],
    cta: "Coming soon",
    href: "#",
    highlighted: false,
  },
];

export default function PricingPage() {
  return (
    <div className="min-h-dvh bg-background text-foreground">
      <header className="border-b border-border bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between px-4">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex size-8 items-center justify-center rounded-md bg-foreground text-background">
              <Compass className="size-4" />
            </div>
            <span className="text-sm font-semibold">Nomad OS</span>
          </Link>
          <Link
            href="/"
            className="inline-flex h-8 items-center rounded-md border border-input bg-card px-3 text-xs font-medium text-foreground transition-colors hover:bg-muted"
          >
            Open workbench
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl px-4 py-14">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-muted-foreground">Pricing</p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight">
            A workbench that pays for itself in one visa headache
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Start free with local-first privacy. Upgrade when you need unlimited
            stays, finance exports and cloud sync.
          </p>
        </div>

        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {tiers.map((tier) => (
            <section
              key={tier.id}
              className={
                tier.highlighted
                  ? "rounded-lg border-2 border-primary bg-card p-5 shadow-card"
                  : "rounded-lg border border-border bg-card p-5"
              }
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <tier.icon className="size-4 text-muted-foreground" />
                  <h2 className="text-sm font-semibold">{tier.name}</h2>
                </div>
                {tier.highlighted && (
                  <span className="rounded-md bg-accent px-2 py-0.5 text-xs font-medium text-accent-foreground">
                    Recommended
                  </span>
                )}
              </div>

              <p className="mt-4 text-2xl font-semibold tabular-nums">
                {tier.price}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">{tier.period}</p>

              <ul className="mt-4 space-y-2 text-sm">
                {tier.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2">
                    <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-foreground" />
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
                      ? "mt-5 inline-flex h-9 w-full cursor-not-allowed items-center justify-center gap-2 rounded-md border border-input px-4 text-sm font-medium text-muted-foreground"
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
          <p>
            Visa and tax figures are informational only and do not constitute
            legal or tax advice. Cloud sync and payments activate when Supabase
            and Stripe are configured.
          </p>
        </div>
      </main>
    </div>
  );
}
