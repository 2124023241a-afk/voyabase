"use client";

import { useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { CalendarCheck, CalendarClock, FileText } from "lucide-react";

import { AppHeader } from "@/components/app-header";
import { CalendarSubscribe } from "@/components/calendar-subscribe";
import { ComplianceCalendar } from "@/components/compliance-calendar";
import { ComplianceFooter } from "@/components/compliance-footer";
import { LoadingScreen } from "@/components/loading-screen";
import { MobileNav } from "@/components/mobile-nav";
import { TaxChecklist } from "@/components/tax-checklist";
import { useNomadData } from "@/hooks/use-nomad-data";
import { track } from "@/lib/analytics";

const UpgradeDialog = dynamic(
  () =>
    import("@/components/upgrade-dialog").then(
      (module) => module.UpgradeDialog,
    ),
  { ssr: false },
);

export default function CalendarPage() {
  const {
    state,
    syncStatus,
    syncPendingCount,
    accessToken,
    plan,
    upgrade,
    language,
    ui,
    today,
    selectLanguage,
  } = useNomadData();
  const [upgradeOpen, setUpgradeOpen] = useState(false);

  if (!state) return <LoadingScreen />;

  function openUpgrade() {
    track("open_pricing");
    setUpgradeOpen(true);
  }

  return (
    <div className="min-h-screen bg-background pb-16 text-foreground md:pb-0">
      <AppHeader
        language={language}
        displayTimezone={state.settings.displayTimezone}
        syncStatus={syncStatus}
        syncPendingCount={syncPendingCount}
        onSelectLanguage={selectLanguage}
        stays={state.stays}
        transactions={state.transactions}
        today={today}
        region={state.settings.region}
      />
      <main className="mx-auto w-full max-w-3xl px-4 py-8">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-foreground text-background shadow-card">
              <CalendarClock className="size-5" />
            </div>
            <div>
              <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
                {ui.complianceCalendarTitle}
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                {ui.complianceCalendarSubtitle}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/planner"
              className="inline-flex h-9 shrink-0 items-center gap-2 rounded-md border border-input bg-card px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted"
            >
              <CalendarCheck className="size-4" />
              {ui.plannerOpen}
            </Link>
            <Link
              href={`/print/tax-pack?year=${new Date().getFullYear()}`}
              className="inline-flex h-9 shrink-0 items-center gap-2 rounded-md border border-input bg-card px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted"
            >
              <FileText className="size-4" />
              {ui.taxPackOpen}
            </Link>
          </div>
        </div>

        <div className="mt-6">
          <TaxChecklist
            stays={state.stays}
            region={state.settings.region}
            today={today}
            language={language}
            plan={plan}
            onUpgrade={openUpgrade}
          />
        </div>

        <ComplianceCalendar
          stays={state.stays}
          region={state.settings.region}
          today={today}
          language={language}
          nationality={state.settings.nationality}
        />

        <CalendarSubscribe language={language} accessToken={accessToken} />
      </main>
      <ComplianceFooter language={language} />
      <MobileNav language={language} />

      <UpgradeDialog
        open={upgradeOpen}
        onOpenChange={setUpgradeOpen}
        language={language}
        checkoutEnabled={Boolean(
          process.env.NEXT_PUBLIC_STRIPE_PRO_PRICE_ID ||
            process.env.NEXT_PUBLIC_CREEM_CHECKOUT_PRO,
        )}
        accessToken={accessToken}
        customerEmail={state.settings.reminderEmail}
        onDemoUpgrade={upgrade}
      />
    </div>
  );
}
