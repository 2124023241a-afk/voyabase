"use client";

import {
  BellRing,
  CalendarDays,
  Compass,
  MapPin,
  Pencil,
  Plus,
  ReceiptText,
  Trash2,
  Wallet,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";

import { StayFormDialog } from "@/components/stay-form-dialog";
import { TransactionFormDialog } from "@/components/transaction-form-dialog";
import { FinanceReport } from "@/components/finance-report";
import { ItineraryTimeline } from "@/components/itinerary-timeline";
import { AppHeader } from "@/components/app-header";
import { ComplianceFooter } from "@/components/compliance-footer";
import { MobileNav } from "@/components/mobile-nav";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { LoadingScreen } from "@/components/loading-screen";
import { SettingsDialog } from "@/components/settings-dialog";
import { RemindersCard } from "@/components/reminders-card";
import { ComplianceScoreCard } from "@/components/compliance-score-card";
import { TodayOverview } from "@/components/today-overview";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { calculateBudgetSummary } from "@/lib/budget";
import { backupFileName, serializeBackup } from "@/lib/backup";
import {
  createDataStore,
  type NomadState,
} from "@/lib/data-store";
import { getUsdRates, type UsdRateTable } from "@/lib/finance";
import { formatDate, formatMoney } from "@/lib/format";
import {
  messages,
  statusLabel,
  visaTypeLabel,
} from "@/lib/i18n";
import { readPlan, writePlan, type Plan } from "@/lib/plan";
import { calculateVisaDaysLeft } from "@/lib/visa";
import { complianceScore } from "@/lib/compliance";
import { nextTaxDeadline } from "@/lib/regional";
import {
  dashboardSummary,
  daysUntilEnd,
  daysUntilStart,
  deriveAlerts,
  stayDurationDays,
  stayStatus,
  todayInTimezone,
} from "@/lib/stay-utils";
import { cn } from "@/lib/utils";
import type {
  DerivedAlert,
  Language,
  Settings,
  Stay,
  Transaction,
} from "@/lib/types";

const ONBOARDING_KEY = "nomad-os:onboarding-dismissed:v1";

function StatCard({
  icon,
  label,
  value,
  hint,
  tone = "default",
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  hint?: string;
  tone?: "default" | "active" | "warning" | "critical";
}) {
  return (
    <div className="flex items-start gap-3 rounded-md border border-border bg-card p-4 shadow-sm transition-shadow hover:shadow-md">
      <div
        className={cn(
          "flex size-9 shrink-0 items-center justify-center rounded-md border",
          tone === "active" && "border-emerald-200 bg-emerald-50 text-emerald-700",
          tone === "warning" && "border-amber-200 bg-amber-50 text-amber-700",
          tone === "critical" && "border-red-200 bg-red-50 text-red-700",
          tone === "default" && "border-border bg-muted text-muted-foreground",
        )}
      >
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-xs font-medium text-muted-foreground">{label}</p>
        <p className="mt-1 truncate text-lg font-semibold text-foreground tabular-nums">
          {value}
        </p>
        {hint && <p className="mt-0.5 truncate text-xs text-muted-foreground">{hint}</p>}
      </div>
    </div>
  );
}

function statusVariant(stay: Stay, today: string) {
  const status = stayStatus(stay, today);
  return status === "active"
    ? ("active" as const)
    : status === "upcoming"
      ? ("upcoming" as const)
      : ("ended" as const);
}

export function StayDashboard() {
  const [store] = useState(() => createDataStore());

  const [state, setState] = useState<NomadState | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingStay, setEditingStay] = useState<Stay | null>(null);
  const [transactionDialogOpen, setTransactionDialogOpen] = useState(false);
  const [transactionStayId, setTransactionStayId] = useState<string | null>(
    null,
  );
  const [editingTransaction, setEditingTransaction] =
    useState<Transaction | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<
    | { kind: "stay"; stay: Stay }
    | { kind: "transaction"; transaction: Transaction }
    | null
  >(null);
  const [usdRates, setUsdRates] = useState<UsdRateTable | null>(null);
  const [onboardingDismissed, setOnboardingDismissed] = useState(true);
  const [plan, setPlan] = useState<Plan>("free");
  const [clock, setClock] = useState(() => new Date());

  const reload = useCallback(async () => {
    const next = await store.getState();
    setState(next);
  }, [store]);

  useEffect(() => {
    let cancelled = false;
    void store.getState().then((next) => {
      if (!cancelled) {
        setState(next);
        setOnboardingDismissed(
          window.localStorage.getItem(ONBOARDING_KEY) === "1",
        );
        setPlan(readPlan());
      }
    });
    const unsubscribe = store.subscribe(reload);
    const interval = window.setInterval(() => setClock(new Date()), 60_000);
    return () => {
      cancelled = true;
      unsubscribe();
      window.clearInterval(interval);
    };
  }, [reload, store]);

  useEffect(() => {
    let cancelled = false;
    void getUsdRates().then((rates) => {
      if (!cancelled) setUsdRates(rates);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams(window.location.search);
      if (params.get("new") === "1") {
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

  const language: Language = state?.settings.language ?? "zh";
  const ui = messages(language);
  const today = state
    ? todayInTimezone(state.settings.displayTimezone, clock)
    : "";
  const visaDaysLeftOf = useCallback(
    (stay: Stay) => calculateVisaDaysLeft(stay, today) ?? stay.visaDaysLeft,
    [today],
  );

  const sortedStays = useMemo(() => {
    if (!state) return [];
    const order = { active: 0, upcoming: 1, ended: 2 };
    return [...state.stays].sort((a, b) => {
      const statusDiff =
        order[stayStatus(a, today)] - order[stayStatus(b, today)];
      if (statusDiff !== 0) return statusDiff;
      return a.startDate.localeCompare(b.startDate);
    });
  }, [state, today]);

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

  const sortedTransactions = useMemo(() => {
    if (!state) return [] as Transaction[];
    return [...state.transactions].sort((a, b) =>
      b.date.localeCompare(a.date),
    );
  }, [state]);

  const summary = useMemo(
    () => (state ? dashboardSummary(state.stays, today) : null),
    [state, today],
  );

  const activeBudgetSummary = summary?.activeStay
    ? budgetSummaries.get(summary.activeStay.id)
    : undefined;

  async function handleSave(stay: Stay) {
    await store.saveStay(stay);
    await reload();
    setDialogOpen(false);
    setEditingStay(null);
  }

  async function handleDelete(stay: Stay) {
    setDeleteTarget({ kind: "stay", stay });
  }

  async function handleSaveTransaction(transaction: Transaction) {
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
      await store.deleteStay(deleteTarget.stay.id);
    } else {
      await store.deleteTransaction(deleteTarget.transaction.id);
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
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ to, subject, text }),
    });
    const data = (await response.json().catch(() => ({}))) as {
      code?: string;
    };
    return { ok: response.ok, code: data.code };
  }

  async function toggleLanguage() {
    if (!state) return;
    const next: Language =
      language === "zh" ? "en" : language === "en" ? "ja" : "zh";
    await store.saveSettings({ ...state.settings, language: next });
    await reload();
  }

  function openNewStay() {
    setEditingStay(null);
    setDialogOpen(true);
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
    window.localStorage.setItem(ONBOARDING_KEY, "1");
    setOnboardingDismissed(true);
  }

  function handleUpgrade() {
    writePlan("pro");
    setPlan("pro");
  }

  if (!state || !summary) {
    return <LoadingScreen />;
  }

  return (
    <div className="min-h-screen bg-background pb-16 text-foreground md:pb-0">
      <AppHeader
        language={language}
        displayTimezone={state.settings.displayTimezone}
        onToggleLanguage={toggleLanguage}
        onNewStay={openNewStay}
        onOpenSettings={() => setSettingsOpen(true)}
        stays={state.stays}
        transactions={state.transactions}
      />

      <main className="mx-auto w-full max-w-7xl px-4 py-6">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold text-foreground">
              {ui.workbench}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {ui.today} · {formatDate(today, language)} ·{" "}
              {state.settings.displayTimezone}
            </p>
          </div>
        </div>

        {!onboardingDismissed && (
          <section className="mb-6 rounded-md border border-border bg-card p-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold">{ui.getStarted}</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {ui.getStartedHint}
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={dismissOnboarding}>
                {ui.gotIt}
              </Button>
            </div>

            <ol className="mt-4 grid gap-3 sm:grid-cols-3">
              <li className="flex gap-3">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-foreground text-xs font-semibold text-background">
                  1
                </span>
                <div>
                  <p className="text-sm font-medium">{ui.stepCreateStay}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {ui.stepCreateStayDesc}
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-2"
                    onClick={openNewStay}
                  >
                    <Plus className="size-4" />
                    {ui.newStay}
                  </Button>
                </div>
              </li>
              <li className="flex gap-3">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-foreground text-xs font-semibold text-background">
                  2
                </span>
                <div>
                  <p className="text-sm font-medium">{ui.stepAddTransaction}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {ui.stepAddTransactionDesc}
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-2"
                    onClick={() => openNewTransaction()}
                  >
                    <Plus className="size-4" />
                    {ui.newTransaction}
                  </Button>
                </div>
              </li>
              <li className="flex gap-3">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-foreground text-xs font-semibold text-background">
                  3
                </span>
                <div>
                  <p className="text-sm font-medium">{ui.stepCheckAlerts}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {ui.stepCheckAlertsDesc}
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-2"
                    onClick={() =>
                      document
                        .getElementById("alerts")
                        ?.scrollIntoView({ behavior: "smooth" })
                    }
                  >
                    <BellRing className="size-4" />
                    {ui.alerts}
                  </Button>
                </div>
              </li>
            </ol>
          </section>
        )}

        <TodayOverview
          activeStay={summary.activeStay}
          nextStay={summary.nextStay}
          today={today}
          displayTimezone={state.settings.displayTimezone}
          language={language}
          clock={clock}
          compliance={complianceResult}
          onNewStay={openNewStay}
          onNewTransaction={() => openNewTransaction()}
        />

        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            icon={<MapPin className="size-4" />}
            label={ui.activeNow}
            value={
              summary.activeStay
                ? `${summary.activeStay.city}, ${summary.activeStay.country}`
                : "—"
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
            hint={summary.nextStay ? summary.nextStay.city : "—"}
            tone="warning"
          />
          <StatCard
            icon={<BellRing className="size-4" />}
            label={ui.alerts}
            value={`${allAlerts.length}`}
            hint={
              allAlerts[0]?.severity === "critical"
                ? ui.stayEnding
                : allAlerts[0]?.severity === "warning"
                  ? ui.visaExpiring
                  : ui.noAlerts
            }
            tone={allAlerts.some((alert) => alert.severity === "critical") ? "critical" : allAlerts.length > 0 ? "warning" : "default"}
          />
        </section>

        <ItineraryTimeline
          stays={state.stays}
          transactions={state.transactions}
          budgetSummaries={budgetSummaries}
          today={today}
          displayTimezone={state.settings.displayTimezone}
          language={language}
          clock={clock}
          onAddTransaction={(stayId) => openNewTransaction(stayId)}
        />

        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="min-w-0 space-y-6">
            <section className="rounded-md border border-border bg-card shadow-sm transition-shadow hover:shadow-md">
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <h2 className="text-sm font-semibold">{ui.allStays}</h2>
              <span className="text-xs text-muted-foreground">
                {sortedStays.length} · {ui.current}
              </span>
            </div>

            {sortedStays.length === 0 ? (
              <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
                <div className="flex size-12 items-center justify-center rounded-md border border-emerald-200 bg-emerald-50 text-emerald-700">
                  <MapPin className="size-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold">{ui.noStays}</p>
                  <p className="mx-auto mt-1 max-w-xs text-xs text-muted-foreground">
                    {ui.emptyStaysHint}
                  </p>
                </div>
                <Button onClick={openNewStay}>
                  <Plus className="size-4" />
                  {ui.createFirstStay}
                </Button>
              </div>
            ) : (
              <div>
                <div className="hidden grid-cols-[minmax(140px,1.6fr)_minmax(180px,1.4fr)_100px_130px_130px_104px] gap-3 border-b border-border bg-muted/50 px-4 py-2 text-xs font-medium text-muted-foreground md:grid">
                  <span>{ui.cityCountry}</span>
                  <span>{ui.period}</span>
                  <span>{ui.status}</span>
                  <span>{ui.visa}</span>
                  <span>{ui.budget}</span>
                  <span className="text-right">{ui.actions}</span>
                </div>

                <ul className="divide-y divide-border">
                  {sortedStays.map((stay) => {
                    const status = stayStatus(stay, today);
                    const endDays = daysUntilEnd(stay, today);
                    const duration = stayDurationDays(stay);
                    const budgetSummary = budgetSummaries.get(stay.id);
                    const visaDaysLeft = visaDaysLeftOf(stay);
                    const visaAtRisk =
                      status !== "ended" && visaDaysLeft <= 14;

                    return (
                      <li
                        key={stay.id}
                        className="grid gap-3 px-4 py-3.5 md:grid-cols-[minmax(140px,1.6fr)_minmax(180px,1.4fr)_100px_130px_130px_104px] md:items-center md:gap-3 md:px-4"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold">
                            {stay.city}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">
                            {stay.country} · {stay.countryCode}
                          </p>
                        </div>

                        <div className="min-w-0 text-sm">
                          <p className="truncate">
                            {formatDate(stay.startDate, language)} –{" "}
                            {formatDate(stay.endDate, language)}
                          </p>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {duration} {ui.nights}
                            {status === "active" &&
                              ` · ${endDays} ${ui.days} ${ui.endsIn}`}
                            {status === "upcoming" &&
                              ` · ${daysUntilStart(stay, today)} ${ui.days} ${ui.startsIn}`}
                            {status === "ended" &&
                              ` · ${Math.abs(endDays)} ${ui.days} ${ui.endedAgo}`}
                          </p>
                        </div>

                        <div>
                          <Badge variant={statusVariant(stay, today)}>
                            {statusLabel(language, status)}
                          </Badge>
                        </div>

                        <div className="min-w-0 text-sm">
                          <p className="truncate">
                            {visaTypeLabel(language, stay.visaType)}
                          </p>
                          <p
                            className={cn(
                              "mt-0.5 text-xs",
                              visaAtRisk
                                ? "font-medium text-amber-700"
                                : "text-muted-foreground",
                            )}
                          >
                            {status === "ended"
                              ? ui.noVisaDays
                              : `${visaDaysLeft} ${ui.days}`}
                          </p>
                        </div>

                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium tabular-nums">
                            {formatMoney(
                              stay.budgetAmount,
                              stay.budgetCurrency,
                              language,
                            )}
                          </p>
                          {budgetSummary && budgetSummary.spent > 0 && (
                            <div className="mt-1 h-1 w-24 overflow-hidden rounded-full bg-muted">
                              <div
                                className={cn(
                                  "h-full",
                                  budgetSummary.ratio >= 1
                                    ? "bg-red-500"
                                    : "bg-emerald-600",
                                )}
                                style={{
                                  width: `${Math.min(100, budgetSummary.ratio * 100)}%`,
                                }}
                              />
                            </div>
                          )}
                        </div>

                        <div className="flex items-center justify-start gap-1 md:justify-end">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => openEditStay(stay)}
                            title={ui.editStay}
                            aria-label={ui.editStay}
                          >
                            <Pencil className="size-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDelete(stay)}
                            title={ui.deleteStay}
                            aria-label={ui.deleteStay}
                            className="text-destructive hover:text-destructive"
                          >
                            <Trash2 className="size-4" />
                          </Button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </section>

            <section className="rounded-md border border-border bg-card shadow-sm transition-shadow hover:shadow-md">
              <div className="flex items-center justify-between border-b border-border px-4 py-3">
                <h2 className="text-sm font-semibold">{ui.transactions}</h2>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => openNewTransaction()}
                >
                  <Plus className="size-4" />
                  {ui.newTransaction}
                </Button>
              </div>

              {sortedTransactions.length === 0 ? (
                <div className="flex flex-col items-center gap-2 px-6 py-10 text-center">
                  <ReceiptText className="size-7 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">
                    {ui.noTransactions}
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => openNewTransaction()}
                  >
                    <Plus className="size-4" />
                    {ui.newTransaction}
                  </Button>
                </div>
              ) : (
                <ul className="divide-y divide-border">
                  {sortedTransactions.map((transaction) => {
                    const stay = state.stays.find(
                      (item) => item.id === transaction.stayId,
                    );
                    return (
                      <li
                        key={transaction.id}
                        className="flex items-center justify-between gap-3 px-4 py-3"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <div
                            className={cn(
                              "flex size-8 shrink-0 items-center justify-center rounded-md border",
                              transaction.type === "income"
                                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                : "border-neutral-200 bg-muted text-muted-foreground",
                            )}
                          >
                            {transaction.type === "income" ? (
                              <Wallet className="size-4" />
                            ) : (
                              <ReceiptText className="size-4" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium">
                              <Badge
                                variant={
                                  transaction.type === "income"
                                    ? "active"
                                    : "ended"
                                }
                              >
                                {transaction.type === "income"
                                  ? ui.income
                                  : ui.expense}
                              </Badge>
                              <span className="ml-2">
                                {stay?.city ?? "—"}
                              </span>
                            </p>
                            <p className="mt-0.5 truncate text-xs text-muted-foreground">
                              {transaction.category ||
                                transaction.note ||
                                "—"}{" "}
                              · {formatDate(transaction.date, language)}
                            </p>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <p
                            className={cn(
                              "text-sm font-semibold tabular-nums",
                              transaction.type === "income"
                                ? "text-emerald-700"
                                : "text-foreground",
                            )}
                          >
                            {transaction.type === "income" ? "+" : "−"}{" "}
                            {formatMoney(
                              transaction.amount,
                              transaction.currency,
                              language,
                            )}
                          </p>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => openEditTransaction(transaction)}
                            title={ui.edit}
                            aria-label={ui.edit}
                          >
                            <Pencil className="size-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDeleteTransaction(transaction)}
                            title={ui.deleteTransaction}
                            aria-label={ui.deleteTransaction}
                          >
                            <Trash2 className="size-4" />
                          </Button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            {usdRates && (
              <FinanceReport
                transactions={state.transactions}
                stays={state.stays}
                today={today}
                defaultCurrency={state.settings.defaultCurrency}
                rates={usdRates}
              plan={plan}
              language={language}
              onUpgrade={handleUpgrade}
              customerEmail={state.settings.reminderEmail}
            />
            )}
          </div>

          <aside className="space-y-4">
            <ComplianceScoreCard
              result={complianceResult}
              language={language}
            />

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

            {summary.activeStay && activeBudgetSummary && (
              <section className="rounded-md border border-border bg-card p-4 shadow-sm">
                <p className="text-xs font-medium text-muted-foreground">
                  {ui.financeOverview}
                </p>
                <p className="mt-1 truncate text-sm font-semibold">
                  {summary.activeStay.city}, {summary.activeStay.country}
                </p>

                <div className="mt-3 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">
                      {ui.budgetProgress}
                    </span>
                    <span className="font-medium">
                      {Math.round(activeBudgetSummary.ratio * 100)}%
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-muted">
                    <div
                      className={cn(
                        "h-full",
                        activeBudgetSummary.ratio >= 1
                          ? "bg-red-500"
                          : "bg-emerald-600",
                      )}
                      style={{
                        width: `${Math.min(
                          100,
                          activeBudgetSummary.ratio * 100,
                        )}%`,
                      }}
                    />
                  </div>
                </div>

                <dl className="mt-3 space-y-1.5 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-muted-foreground">{ui.spent}</dt>
                    <dd className="font-medium">
                      {formatMoney(
                        activeBudgetSummary.spent,
                        summary.activeStay.budgetCurrency,
                        language,
                      )}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-muted-foreground">{ui.remaining}</dt>
                    <dd
                      className={cn(
                        "font-medium",
                        activeBudgetSummary.ratio >= 1
                          ? "text-destructive"
                          : "text-emerald-700",
                      )}
                    >
                      {formatMoney(
                        summary.activeStay.budgetAmount -
                          activeBudgetSummary.spent,
                        summary.activeStay.budgetCurrency,
                        language,
                      )}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2 border-t border-border pt-1.5">
                    <dt className="text-muted-foreground">{ui.net}</dt>
                    <dd className="font-medium">
                      {formatMoney(
                        activeBudgetSummary.net,
                        summary.activeStay.budgetCurrency,
                        language,
                      )}
                    </dd>
                  </div>
                </dl>
              </section>
            )}

            <section
              id="alerts"
              className="rounded-md border border-border bg-card shadow-sm transition-shadow hover:shadow-md"
            >
              <div className="border-b border-border px-4 py-3">
                <h2 className="text-sm font-semibold">{ui.alerts}</h2>
              </div>
              <div className="space-y-2 p-3">
                {allAlerts.length === 0 ? (
                  <p className="px-1 py-2 text-sm text-muted-foreground">
                    {ui.noAlerts}
                  </p>
                ) : (
                  allAlerts.map((alert) => {
                    const stay = state.stays.find(
                      (item) => item.id === alert.stayId,
                    );
                    if (!stay) return null;
                    return (
                      <div
                        key={alert.id}
                        className={cn(
                          "rounded-md border px-3 py-2.5",
                          alert.severity === "critical"
                            ? "border-red-200 bg-red-50/60"
                            : "border-amber-200 bg-amber-50/60",
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-medium text-foreground">
                            {stay.city}
                          </p>
                          <Badge
                            variant={
                              alert.severity === "critical"
                                ? "critical"
                                : "warning"
                            }
                          >
                            {alert.days} {ui.days}
                          </Badge>
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {alert.kind === "budget-over"
                            ? `${ui.overBudget} · ${alert.days}%`
                            : alert.kind === "visa-expiring"
                              ? `${ui.visaExpiring} · ${ui.visaRemaining} ${alert.days} ${ui.days}`
                              : `${ui.stayEnding} · ${alert.days} ${ui.days} ${ui.endsIn}`}
                        </p>
                      </div>
                    );
                  })
                )}
              </div>
            </section>

            {summary.nextStay && (
              <section className="rounded-md border border-border bg-card p-4 shadow-sm">
                <p className="text-xs font-medium text-muted-foreground">
                  {ui.nextStay}
                </p>
                <div className="mt-2 flex items-center gap-3">
                  <div className="flex size-9 items-center justify-center rounded-md border border-sky-200 bg-sky-50 text-sky-700">
                    <CalendarDays className="size-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">
                      {summary.nextStay.city}, {summary.nextStay.country}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {daysUntilStart(summary.nextStay, today)} {ui.days}{" "}
                      {ui.startsIn}
                    </p>
                  </div>
                </div>
              </section>
            )}
          </aside>
        </div>
      </main>

      <ComplianceFooter language={language} />

      <MobileNav language={language} />

      {dialogOpen && (
        <StayFormDialog
          key={editingStay?.id ?? "new"}
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          initialStay={editingStay}
          onSave={handleSave}
          language={language}
          displayTimezone={state.settings.displayTimezone}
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
          language={language}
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
    </div>
  );
}
