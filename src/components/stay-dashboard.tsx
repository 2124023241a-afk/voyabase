"use client";

import {
  BellRing,
  CalendarDays,
  Compass,
  Database,
  MapPin,
} from "lucide-react";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { ActiveBudgetCard } from "@/components/dashboard/active-budget-card";
import { DashboardAlerts } from "@/components/dashboard/dashboard-alerts";
import { NextStayCard } from "@/components/dashboard/next-stay-card";
import { OnboardingCard } from "@/components/dashboard/onboarding-card";
import { StatCard } from "@/components/dashboard/stat-card";
import { StayTable } from "@/components/dashboard/stay-table";
import { ToolsStrip } from "@/components/dashboard/tools-strip";
import { FeieCard } from "@/components/feie-card";
import { ProValueCard } from "@/components/pro-value-card";
import { FinanceReport } from "@/components/finance-report";
import { ItineraryTimeline } from "@/components/itinerary-timeline";
import { LocationGuidePanel } from "@/components/location-guide-panel";
import { AppHeader } from "@/components/app-header";
import { ComplianceFooter } from "@/components/compliance-footer";
import { MobileNav } from "@/components/mobile-nav";
import { InstallPrompt } from "@/components/install-prompt";
import { StorageNotice } from "@/components/storage-notice";
import { LoadingScreen } from "@/components/loading-screen";
import { RemindersCard } from "@/components/reminders-card";
import { ComplianceScoreCard } from "@/components/compliance-score-card";
import { ResidencyTrackerCard } from "@/components/residency-tracker-card";
import { RunwayCard } from "@/components/runway-card";
import { TravelYearCard } from "@/components/travel-year-card";
import { TodayOverview } from "@/components/today-overview";
import { TransactionsSection } from "@/components/transactions-section";
import { useToast } from "@/components/toast";

const StayFormDialog = dynamic(
  () =>
    import("@/components/stay-form-dialog").then(
      (module) => module.StayFormDialog,
    ),
  { ssr: false },
);
const TransactionFormDialog = dynamic(
  () =>
    import("@/components/transaction-form-dialog").then(
      (module) => module.TransactionFormDialog,
    ),
  { ssr: false },
);
const UpgradeDialog = dynamic(
  () =>
    import("@/components/upgrade-dialog").then(
      (module) => module.UpgradeDialog,
    ),
  { ssr: false },
);
const SettingsDialog = dynamic(
  () =>
    import("@/components/settings-dialog").then(
      (module) => module.SettingsDialog,
    ),
  { ssr: false },
);
const ConfirmDialog = dynamic(
  () =>
    import("@/components/confirm-dialog").then(
      (module) => module.ConfirmDialog,
    ),
  { ssr: false },
);
const ImportCalendarDialog = dynamic(
  () =>
    import("@/components/import-calendar-dialog").then(
      (module) => module.ImportCalendarDialog,
    ),
  { ssr: false },
);
import { useNomadData } from "@/hooks/use-nomad-data";
import { track } from "@/lib/analytics";
import { calculateBudgetSummary } from "@/lib/budget";
import { backupFileName, serializeBackup } from "@/lib/backup";
import {
  clearSampleData,
  seedState,
  type NomadState,
} from "@/lib/data-store";
import {
  peekPendingStays,
  takePendingStay,
  type PendingStayImport,
} from "@/lib/tool-import";
import { formatDate } from "@/lib/format";
import { displayPlace, localizeCityName } from "@/lib/localize";
import { formatPlanUsage } from "@/lib/plan-limits";
import { safeGet, safeSet } from "@/lib/storage";
import { calculateVisaDaysLeft } from "@/lib/visa";
import { complianceScore } from "@/lib/compliance";
import { nextTaxDeadline } from "@/lib/regional";
import {
  dashboardSummary,
  daysUntilEnd,
  deriveAlerts,
  sortStaysForWorkbench,
} from "@/lib/stay-utils";
import { createId } from "@/lib/utils";
import type {
  DerivedAlert,
  Settings,
  Stay,
  Transaction,
} from "@/lib/types";

const ONBOARDING_KEY = "voyabase:onboarding-dismissed:v1";

function pendingStayToStay(pending: PendingStayImport): Stay {
  return {
    id: createId("stay"),
    city: pending.city ?? "",
    country: pending.country ?? "",
    countryCode: pending.countryCode ?? "",
    startDate: pending.startDate ?? "",
    endDate: pending.endDate ?? "",
    visaType: pending.visaType ?? "tourist",
    visaDaysLeft: pending.visaDaysLeft ?? 30,
    budgetCurrency: pending.budgetCurrency ?? "USD",
    budgetAmount: pending.budgetAmount ?? 0,
    notes: pending.notes ?? "",
  };
}

export function StayDashboard() {
  const {
    store,
    state,
    reload,
    usdRates,
    plan,
    upgrade,
    syncStatus,
    syncPendingCount,
    accessToken,
    language,
    ui,
    today,
    selectLanguage,
  } = useNomadData();
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingStay, setEditingStay] = useState<Stay | null>(null);
  const [transactionDialogOpen, setTransactionDialogOpen] = useState(false);
  const [transactionStayId, setTransactionStayId] = useState<string | null>(
    null,
  );
  const [editingTransaction, setEditingTransaction] =
    useState<Transaction | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [calendarImportOpen, setCalendarImportOpen] = useState(false);
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<
    | { kind: "stay"; stay: Stay }
    | { kind: "transaction"; transaction: Transaction }
    | null
  >(null);
  const [onboardingDismissed, setOnboardingDismissed] = useState(true);
  const pendingEditRef = useRef(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setOnboardingDismissed(
        safeGet(ONBOARDING_KEY) === "1",
      );
      const pending = peekPendingStays();
      if (pending.length > 0) {
        pendingEditRef.current = true;
        setEditingStay(pendingStayToStay(pending[0]));
        setDialogOpen(true);
        return;
      }
      const params = new URLSearchParams(window.location.search);
      if (params.get("checkout") === "success") {
        track("checkout_completed");
      } else if (params.get("new") === "1") {
        setEditingStay(null);
        setDialogOpen(true);
      } else if (params.get("tx") === "1") {
        setEditingTransaction(null);
        setTransactionStayId(null);
        setTransactionDialogOpen(true);
      } else if (params.get("settings") === "1") {
        setSettingsOpen(true);
      }
      window.history.replaceState({}, "", window.location.pathname);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const visaDaysLeftOf = useCallback(
    (stay: Stay) =>
      calculateVisaDaysLeft(stay, today, state?.settings.nationality) ??
      stay.visaDaysLeft,
    [state?.settings.nationality, today],
  );

  const sortedStays = useMemo(() => {
    if (!state) return [];
    return sortStaysForWorkbench(state.stays, today);
  }, [state, today]);

  const stayById = useMemo(
    () =>
      state
        ? new Map(state.stays.map((stay) => [stay.id, stay]))
        : new Map<string, Stay>(),
    [state],
  );

  const alerts = useMemo(
    () => (state ? deriveAlerts(state.stays, today, visaDaysLeftOf) : []),
    [state, today, visaDaysLeftOf],
  );

  const budgetAlerts = useMemo(() => {
    if (!state || !usdRates) return [] as DerivedAlert[];
    const result: DerivedAlert[] = [];
    for (const stay of state.stays) {
      const summary = calculateBudgetSummary(
        stay,
        state.transactions,
        usdRates,
      );
      if (summary.ratio >= 1) {
        result.push({
          id: `${stay.id}:budget-over`,
          stayId: stay.id,
          kind: "budget-over",
          severity: "critical",
          days: Math.round(summary.ratio * 100),
        });
      } else if (summary.ratio >= 0.9) {
        result.push({
          id: `${stay.id}:budget-near`,
          stayId: stay.id,
          kind: "budget-over",
          severity: "warning",
          days: Math.round(summary.ratio * 100),
        });
      }
    }
    return result;
  }, [state, usdRates]);

  const allAlerts = useMemo(
    () =>
      [...alerts, ...budgetAlerts].sort((a, b) => a.days - b.days),
    [alerts, budgetAlerts],
  );

  const complianceResult = useMemo(
    () =>
      complianceScore(
        allAlerts,
        state ? nextTaxDeadline(state.settings.region, today) : null,
        today,
      ),
    [allAlerts, state, today],
  );

  const budgetSummaries = useMemo(() => {
    if (!state || !usdRates) return new Map<string, ReturnType<typeof calculateBudgetSummary>>();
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
  const guideStay = summary
    ? (summary.activeStay ?? summary.nextStay ?? sortedStays[0])
    : null;
  const guideContext: "current" | "next" | "recent" = summary?.activeStay
    ? "current"
    : summary?.nextStay
      ? "next"
      : "recent";

  const activeBudgetSummary = summary?.activeStay
    ? budgetSummaries.get(summary.activeStay.id)
    : undefined;
  const sampleCount = state
    ? state.stays.filter((stay) => stay.sample).length +
      state.transactions.filter((transaction) => transaction.sample).length +
      (state.teamMembers ?? []).filter((member) => member.sample).length
    : 0;

  const alertTone: "default" | "warning" | "critical" =
    allAlerts.some((alert) => alert.severity === "critical")
      ? "critical"
      : allAlerts.length > 0
        ? "warning"
        : "default";
  const alertHint =
    allAlerts[0]?.severity === "critical"
      ? ui.stayEnding
      : allAlerts[0]?.severity === "warning"
        ? ui.visaExpiring
        : ui.noAlerts;

  const transactionsPanel = (
    <TransactionsSection
      transactions={state?.transactions ?? []}
      stays={state?.stays ?? []}
      language={language}
      onAdd={() => openNewTransaction()}
      onDelete={handleDeleteTransaction}
      onEdit={openEditTransaction}
      resultCount={state?.transactions.length ?? 0}
    />
  );

  async function handleSave(stay: Stay) {
    track(editingStay ? "stay_updated" : "stay_created", {
      stay_id: stay.id,
    });
    await store.saveStay(stay);
    await reload();
    if (pendingEditRef.current) {
      takePendingStay();
      const next = takePendingStay();
      if (next) {
        setEditingStay(pendingStayToStay(next));
        setDialogOpen(true);
      } else {
        pendingEditRef.current = false;
        setDialogOpen(false);
        setEditingStay(null);
      }
    } else {
      setDialogOpen(false);
      setEditingStay(null);
    }
  }

  async function handleDelete(stay: Stay) {
    setDeleteTarget({ kind: "stay", stay });
  }

  async function handleSaveTransaction(transaction: Transaction) {
    track(editingTransaction ? "transaction_updated" : "transaction_added", {
      transaction_id: transaction.id,
      stay_id: transaction.stayId,
    });
    await store.saveTransaction(transaction);
    await reload();
    setTransactionDialogOpen(false);
    setTransactionStayId(null);
    setEditingTransaction(null);
  }

  async function handleDeleteTransaction(transaction: Transaction) {
    setDeleteTarget({ kind: "transaction", transaction });
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    if (deleteTarget.kind === "stay") {
      const stay = deleteTarget.stay;
      await store.deleteStay(stay.id);
      toast({
        title: ui.stayDeleted,
        action: {
          label: ui.undo,
          onClick: () => {
            void store.saveStay(stay);
            void reload();
          },
        },
      });
    } else {
      const transaction = deleteTarget.transaction;
      await store.deleteTransaction(transaction.id);
      toast({
        title: ui.transactionDeleted,
        action: {
          label: ui.undo,
          onClick: () => {
            void store.saveTransaction(transaction);
            void reload();
          },
        },
      });
    }
    setDeleteTarget(null);
    await reload();
  }

  async function handleSaveSettings(settings: Settings) {
    await store.saveSettings(settings);
    await reload();
    setSettingsOpen(false);
  }

  function handleExportBackup() {
    if (!state) return;
    const blob = new Blob([serializeBackup(state)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = backupFileName();
    anchor.click();
    URL.revokeObjectURL(url);
  }

  async function handleRestoreBackup(backupState: NomadState) {
    await store.replaceState(backupState);
    await reload();
  }

  async function handleResetDemo() {
    await store.replaceState(seedState());
    safeSet(ONBOARDING_KEY, "1");
    setOnboardingDismissed(true);
    await reload();
    toast({ title: ui.demoWorkspaceReset });
  }

  async function handleClearSampleData() {
    if (!state) return;
    await store.replaceState(clearSampleData(state));
    await reload();
    toast({ title: ui.sampleDataCleared });
  }

  async function handleDeleteAccount() {
    if (!accessToken) return false;
    const response = await fetch("/api/account/delete", {
      method: "POST",
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    return response.ok;
  }

  async function handleSendReminderEmail(
    to: string,
    subject: string,
    text: string,
  ) {
    if (state && state.settings.reminderEmail !== to) {
      await store.saveSettings({ ...state.settings, reminderEmail: to });
      await reload();
    }
    const response = await fetch("/api/email/reminder", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
      body: JSON.stringify({ to, subject, text }),
    });
    const data = (await response.json().catch(() => ({}))) as {
      code?: string;
    };
    return { ok: response.ok, code: data.code };
  }

  async function handleImportCalendarStays(stays: Stay[]) {
    for (const stay of stays) {
      await store.saveStay(stay);
    }
    await reload();
    toast({
      title: `${ui.importCalendarSuccess}: ${stays.length}`,
    });
  }

  function openNewStay() {
    setEditingStay(null);
    setDialogOpen(true);
  }

  function openUpgrade() {
    track("open_pricing");
    setUpgradeOpen(true);
  }

  function openEditStay(stay: Stay) {
    setEditingStay(stay);
    setDialogOpen(true);
  }

  function openNewTransaction(stayId?: string) {
    setEditingTransaction(null);
    setTransactionStayId(stayId ?? summary?.activeStay?.id ?? null);
    setTransactionDialogOpen(true);
  }

  function openEditTransaction(transaction: Transaction) {
    setEditingTransaction(transaction);
    setTransactionStayId(transaction.stayId);
    setTransactionDialogOpen(true);
  }

  function dismissOnboarding() {
    safeSet(ONBOARDING_KEY, "1");
    setOnboardingDismissed(true);
  }

  if (!state || !summary) {
    return <LoadingScreen />;
  }

  return (
    <div className="min-h-screen bg-background pb-16 text-foreground md:pb-0">
<AppHeader
        language={language}
        displayTimezone={state.settings.displayTimezone}
        syncStatus={syncStatus}
        syncPendingCount={syncPendingCount}
        onSelectLanguage={selectLanguage}
        onOpenSettings={() => setSettingsOpen(true)}
        stays={state.stays}
        transactions={state.transactions}
        today={today}
        region={state.settings.region}
        nationality={state.settings.nationality}
      />

      <main className="mx-auto w-full max-w-[1440px] px-4 py-6 lg:px-6 lg:py-8">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-accent-foreground">
              Voyabase
            </p>
            <h1 className="text-3xl font-semibold tracking-[-0.045em] text-foreground md:text-4xl">
              {ui.workbench}
            </h1>
            <p className="mt-1.5 text-xs text-muted-foreground sm:text-sm">
              {ui.today} · {formatDate(today, language)} ·{" "}
              {state.settings.displayTimezone}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2 text-xs">
            {sampleCount > 0 && (
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card/80 px-2.5 py-1 text-muted-foreground transition-colors hover:border-primary/20 hover:text-foreground"
              >
                <Database className="size-3.5" />
                {ui.sampleNote}
                <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-semibold tabular-nums">
                  {sampleCount}
                </span>
              </button>
            )}
            {plan !== "pro" && (
              <>
              <span className="rounded-md border border-border bg-card/80 px-2.5 py-1 text-muted-foreground">
                {formatPlanUsage(state, language)}
              </span>
              <button
                type="button"
                onClick={openUpgrade}
                className="font-medium text-primary underline-offset-2 hover:underline"
              >
                {ui.upgradeToPro}
              </button>
              </>
            )}
          </div>
        </div>

        {!onboardingDismissed && (
          <OnboardingCard
            ui={ui}
            onNewStay={openNewStay}
            onNewTransaction={() => openNewTransaction()}
            onOpenSettings={() => setSettingsOpen(true)}
            onDismiss={dismissOnboarding}
          />
        )}

        <StorageNotice
          language={language}
          hasData={state.stays.length > 0 || state.transactions.length > 0}
          onOpenSettings={() => setSettingsOpen(true)}
        />

        <TodayOverview
          activeStay={summary.activeStay}
          nextStay={summary.nextStay}
          today={today}
          displayTimezone={state.settings.displayTimezone}
          language={language}
          compliance={complianceResult}
          nationality={state.settings.nationality}
          onNewStay={openNewStay}
          onNewTransaction={() => openNewTransaction()}
        />

        <section className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            icon={<MapPin className="size-4" />}
            label={ui.activeNow}
            value={
              summary.activeStay
                ? displayPlace(summary.activeStay, language)
                : "-"
            }
            hint={
              summary.activeStay
                ? `${daysUntilEnd(summary.activeStay, today)} ${ui.days} ${ui.endsIn}`
                : ui.noStays
            }
            tone="active"
          />
          <StatCard
            icon={<Compass className="size-4" />}
            label={ui.totalStays}
            value={`${summary.total}`}
            hint={`${summary.activeCount} ${ui.active} · ${summary.upcomingCount} ${ui.upcoming}`}
          />
          <StatCard
            icon={<CalendarDays className="size-4" />}
            label={ui.next30Days}
            value={`${summary.next30Count}`}
            hint={
              summary.nextStay
                ? localizeCityName(summary.nextStay.city, language)
                : "-"
            }
            tone="warning"
          />
          <StatCard
            icon={<BellRing className="size-4" />}
            label={ui.alerts}
            value={`${allAlerts.length}`}
            hint={alertHint}
            tone={alertTone}
          />
        </section>

        {plan !== "pro" && (
          <div className="mt-6">
            <ProValueCard
              ui={ui}
              onUpgrade={openUpgrade}
            />
          </div>
        )}

        <ToolsStrip ui={ui} />

        <ItineraryTimeline
          stays={state.stays}
          transactions={state.transactions}
          budgetSummaries={budgetSummaries}
          today={today}
          displayTimezone={state.settings.displayTimezone}
          language={language}
          nationality={state.settings.nationality}
          onAddTransaction={(stayId) => openNewTransaction(stayId)}
        />

        <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="min-w-0 space-y-6">
            <StayTable
              ui={ui}
              language={language}
              stays={sortedStays}
              today={today}
              budgetSummaries={budgetSummaries}
              visaDaysLeftOf={visaDaysLeftOf}
              onNewStay={openNewStay}
              onEditStay={openEditStay}
              onDeleteStay={(stay) => void handleDelete(stay)}
              onImportCalendar={() => setCalendarImportOpen(true)}
            />

            {usdRates ? (
              <div className="grid gap-6 xl:grid-cols-2">
                {transactionsPanel}
                <FinanceReport
                  transactions={state.transactions}
                  stays={state.stays}
                  today={today}
                  defaultCurrency={state.settings.defaultCurrency}
                  rates={usdRates}
                  plan={plan}
                  language={language}
                  onUpgrade={upgrade}
                  customerEmail={state.settings.reminderEmail}
                  accessToken={accessToken}
                />
              </div>
            ) : (
              transactionsPanel
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              {summary.activeStay && activeBudgetSummary && (
                <ActiveBudgetCard
                  ui={ui}
                  language={language}
                  stay={summary.activeStay}
                  summary={activeBudgetSummary}
                />
              )}
              {summary.nextStay && (
                <NextStayCard
                  ui={ui}
                  language={language}
                  stay={summary.nextStay}
                  today={today}
                />
              )}
            </div>
          </div>

          <aside className="space-y-4">
            <ResidencyTrackerCard
              stays={state.stays}
              language={language}
              today={today}
              plan={plan}
              onUpgrade={openUpgrade}
            />

            <FeieCard
              stays={state.stays}
              language={language}
              today={today}
              plan={plan}
              onUpgrade={openUpgrade}
            />
          </aside>
        </div>

        <section className="mt-8 grid gap-4 md:grid-cols-2">
          <div className="space-y-4">
            <DashboardAlerts
              ui={ui}
              language={language}
              alerts={allAlerts}
              stayById={stayById}
            />
            <ComplianceScoreCard
              result={complianceResult}
              language={language}
            />
            {usdRates && (
              <RunwayCard
                transactions={state.transactions}
                defaultCurrency={state.settings.defaultCurrency}
                rates={usdRates}
                language={language}
                today={today}
              />
            )}
          </div>

          <div className="space-y-4">
            <RemindersCard
              key={state.settings.reminderEmail ?? "no-email"}
              region={state.settings.region}
              today={today}
              displayTimezone={state.settings.displayTimezone}
              language={language}
              alerts={alerts}
              reminderEmail={state.settings.reminderEmail}
              onSendEmail={handleSendReminderEmail}
            />
            <TravelYearCard
              stays={state.stays}
              language={language}
              today={today}
              plan={plan}
              onUpgrade={openUpgrade}
            />
          </div>
        </section>

        {guideStay && (
          <div className="mt-6">
            <LocationGuidePanel
              stay={guideStay}
              language={language}
              context={guideContext}
            />
          </div>
        )}
      </main>

      <ComplianceFooter language={language} />

      <MobileNav language={language} />
      <InstallPrompt language={language} />

      {dialogOpen && (
        <StayFormDialog
          key={editingStay?.id ?? "new"}
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          initialStay={editingStay}
          onSave={handleSave}
          language={language}
          displayTimezone={state.settings.displayTimezone}
          plan={plan}
          existingStays={state.stays.length}
          nationality={state.settings.nationality}
        />
      )}

      {transactionDialogOpen && (
        <TransactionFormDialog
          key={editingTransaction?.id ?? "new"}
          open={transactionDialogOpen}
          onOpenChange={setTransactionDialogOpen}
          stays={state.stays}
          defaultStayId={transactionStayId}
          defaultCurrency={state.settings.defaultCurrency}
          displayTimezone={state.settings.displayTimezone}
          onSave={handleSaveTransaction}
          language={language}
          initial={editingTransaction}
          plan={plan}
          existingTransactions={state.transactions.length}
        />
      )}

      {calendarImportOpen && (
        <ImportCalendarDialog
          open={calendarImportOpen}
          onOpenChange={setCalendarImportOpen}
          language={language}
          plan={plan}
          existingStays={
            state.stays.filter((stay) => !stay.sample).length
          }
          onImport={(stays) => void handleImportCalendarStays(stays)}
        />
      )}

      {settingsOpen && (
        <SettingsDialog
          key="settings"
          open={settingsOpen}
          onOpenChange={setSettingsOpen}
          settings={state.settings}
          onSave={handleSaveSettings}
          onExportBackup={handleExportBackup}
          onRestoreBackup={handleRestoreBackup}
          onResetDemo={handleResetDemo}
          onClearSampleData={handleClearSampleData}
          sampleCount={sampleCount}
          deleteAccountEnabled={Boolean(accessToken)}
          onDeleteAccount={handleDeleteAccount}
          language={language}
          accessToken={accessToken}
        />
      )}

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title={
          deleteTarget?.kind === "stay"
            ? ui.deleteStay
            : ui.deleteTransaction
        }
        description={
          deleteTarget?.kind === "stay"
            ? ui.confirmDelete
            : ui.confirmDeleteTransaction
        }
        confirmLabel={
          deleteTarget?.kind === "stay"
            ? ui.deleteStay
            : ui.deleteTransaction
        }
        language={language}
        onConfirm={() => void confirmDelete()}
      />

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
