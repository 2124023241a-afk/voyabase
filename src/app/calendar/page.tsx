"use client";

import { CalendarClock } from "lucide-react";

import { AppHeader } from "@/components/app-header";
import { ComplianceCalendar } from "@/components/compliance-calendar";
import { ComplianceFooter } from "@/components/compliance-footer";
import { LoadingScreen } from "@/components/loading-screen";
import { MobileNav } from "@/components/mobile-nav";
import { useNomadData } from "@/hooks/use-nomad-data";

export default function CalendarPage() {
  const {
    state,
    syncStatus,
    language,
    ui,
    today,
    selectLanguage,
  } = useNomadData();

  if (!state) return <LoadingScreen />;

  return (
    <div className="min-h-screen bg-background pb-16 text-foreground md:pb-0">
      <AppHeader
        language={language}
        displayTimezone={state.settings.displayTimezone}
        syncStatus={syncStatus}
        onSelectLanguage={selectLanguage}
        stays={state.stays}
        transactions={state.transactions}
      />
      <main className="mx-auto w-full max-w-3xl px-4 py-8">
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

        <ComplianceCalendar
          stays={state.stays}
          region={state.settings.region}
          today={today}
          language={language}
        />
      </main>
      <ComplianceFooter language={language} />
      <MobileNav language={language} />
    </div>
  );
}