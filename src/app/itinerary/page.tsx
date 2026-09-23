"use client";

import { useMemo, useState } from "react";

import { AppHeader } from "@/components/app-header";
import { ComplianceFooter } from "@/components/compliance-footer";
import { MobileNav } from "@/components/mobile-nav";
import { LoadingScreen } from "@/components/loading-screen";
import { ItineraryTimeline } from "@/components/itinerary-timeline";
import { TransactionFormDialog } from "@/components/transaction-form-dialog";
import { Badge } from "@/components/ui/badge";
import { calculateBudgetSummary } from "@/lib/budget";
import { formatDate } from "@/lib/format";
import { daysUntilEnd, dashboardSummary } from "@/lib/stay-utils";
import { formatTimeInTimezone, timezoneForStay } from "@/lib/timezone";
import { useLiveClock } from "@/lib/live-clock";
import { calculateVisaDaysLeft } from "@/lib/visa";
import { useNomadData } from "@/hooks/use-nomad-data";
import type { Transaction } from "@/lib/types";

export default function ItineraryPage() {
  const {
    store,
    state,
    reload,
    usdRates,
    plan,
    syncStatus,
    syncPendingCount,
    language,
    ui,
    today,
    selectLanguage,
  } = useNomadData();
  const clock = useLiveClock();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [transactionStayId, setTransactionStayId] = useState<string | null>(
    null,
  );

  const budgetSummaries = useMemo(() => {
    if (!state || !usdRates) return new Map();
    return new Map(
      state.stays.map((stay) => [
        stay.id,
        calculateBudgetSummary(stay, state.transactions, usdRates),
      ]),
    );
  }, [state, usdRates]);

  const summary = useMemo(
    () => (state ? dashboardSummary(state.stays, today) : null),
    [state, today],
  );
  const activeStay = summary?.activeStay ?? null;
  const nextStay = summary?.nextStay ?? null;

  if (!state || !usdRates) {
    return <LoadingScreen />;
  }

  async function handleSave(transaction: Transaction) {
    await store.saveTransaction(transaction);
    await reload();
    setDialogOpen(false);
    setTransactionStayId(null);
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
        nationality={state.settings.nationality}
      />
      <main className="mx-auto w-full max-w-7xl px-4 py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
            {ui.navItinerary}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {ui.today} · {formatDate(today, language)} ·{" "}
            {state.settings.displayTimezone}
          </p>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <ItineraryTimeline
            stays={state.stays}
            transactions={state.transactions}
            budgetSummaries={budgetSummaries}
            today={today}
            displayTimezone={state.settings.displayTimezone}
            language={language}
            nationality={state.settings.nationality}
            onAddTransaction={(stayId) => {
              setTransactionStayId(stayId);
              setDialogOpen(true);
            }}
          />

          <aside className="space-y-4">
            {activeStay && (
              <section className="rounded-md border border-border bg-card p-4 shadow-card">
                <p className="text-xs font-medium text-muted-foreground">
                  {ui.activeNow}
                </p>
                <p className="mt-1 truncate text-sm font-semibold">
                  {activeStay.city}, {activeStay.country}
                </p>
                <div className="mt-3 space-y-1.5 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-muted-foreground">
                      {ui.localTime}
                    </span>
                    <span className="font-medium tabular-nums">
                      {formatTimeInTimezone(
                        timezoneForStay(
                          activeStay,
                          state.settings.displayTimezone,
                        ),
                        clock,
                        language,
                      )}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-muted-foreground">
                      {ui.visaRemaining}
                    </span>
                    <span className="font-medium tabular-nums">
                      {calculateVisaDaysLeft(
                        activeStay,
                        today,
                        state.settings.nationality,
                      ) ??
                        activeStay.visaDaysLeft}{" "}
                      {ui.days}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-muted-foreground">{ui.endsIn}</span>
                    <span className="font-medium tabular-nums">
                      {daysUntilEnd(activeStay, today)} {ui.days}
                    </span>
                  </div>
                </div>
              </section>
            )}

            {nextStay && (
              <section className="rounded-md border border-border bg-card p-4 shadow-card">
                <p className="text-xs font-medium text-muted-foreground">
                  {ui.nextStay}
                </p>
                <p className="mt-1 truncate text-sm font-semibold">
                  {nextStay.city}, {nextStay.country}
                </p>
                <p className="mt-2 text-sm text-muted-foreground">
                  {formatDate(nextStay.startDate, language)} -{" "}
                  {formatDate(nextStay.endDate, language)}
                </p>
                <Badge variant="upcoming" className="mt-2">
                  {ui.upcoming}
                </Badge>
              </section>
            )}
          </aside>
        </div>
      </main>

      <ComplianceFooter language={language} />

      <MobileNav language={language} />

      {dialogOpen && (
        <TransactionFormDialog
          key={transactionStayId ?? "all"}
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          stays={state.stays}
          defaultStayId={transactionStayId}
          defaultCurrency={state.settings.defaultCurrency}
          displayTimezone={state.settings.displayTimezone}
          onSave={handleSave}
          language={language}
          plan={plan}
          existingTransactions={state.transactions.length}
        />
      )}
    </div>
  );
}
