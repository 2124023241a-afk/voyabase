"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { FileUp } from "lucide-react";

import { AppHeader } from "@/components/app-header";
import { ComplianceFooter } from "@/components/compliance-footer";
import { MobileNav } from "@/components/mobile-nav";
import { LoadingScreen } from "@/components/loading-screen";
import { FinanceReport } from "@/components/finance-report";
import { TransactionsSection } from "@/components/transactions-section";
import { TransactionFilterBar } from "@/components/transaction-filter-bar";
import { PartnerReferrals } from "@/components/partner-referrals";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate, formatMoney } from "@/lib/format";
import { formatPlanUsage } from "@/lib/plan-limits";
import { buildMonthReport } from "@/lib/report";
import {
  DEFAULT_TRANSACTION_FILTERS,
  availableTransactionMonths,
  filterTransactions,
  type TransactionFilters,
} from "@/lib/transactions-filter";
import { useNomadData } from "@/hooks/use-nomad-data";
import type { Transaction } from "@/lib/types";

const ConfirmDialog = dynamic(
  () =>
    import("@/components/confirm-dialog").then(
      (module) => module.ConfirmDialog,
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
const ImportTransactionsDialog = dynamic(
  () =>
    import("@/components/import-transactions-dialog").then(
      (module) => module.ImportTransactionsDialog,
    ),
  { ssr: false },
);

export function FinanceView({ initialQuery }: { initialQuery: string }) {
  const {
    store,
    state,
    reload,
    usdRates,
    plan,
    upgrade,
    accessToken,
    syncStatus,
    syncPendingCount,
    language,
    ui,
    today,
    selectLanguage,
  } = useNomadData();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] =
    useState<Transaction | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Transaction | null>(null);
  const [filters, setFilters] = useState<TransactionFilters>(() => ({
    ...DEFAULT_TRANSACTION_FILTERS,
    query: initialQuery,
  }));

  const filteredTransactions = useMemo(
    () => filterTransactions(state?.transactions ?? [], filters),
    [state, filters],
  );
  const months = useMemo(
    () => availableTransactionMonths(state?.transactions ?? []),
    [state],
  );

  const currentMonth = today.slice(0, 7);
  const monthReport = useMemo(
    () =>
      state && usdRates
        ? buildMonthReport(
            state.transactions,
            currentMonth,
            state.settings.defaultCurrency,
            usdRates,
          )
        : null,
    [state, currentMonth, usdRates],
  );

  if (!state || !usdRates || !monthReport) {
    return <LoadingScreen />;
  }

  async function handleSave(transaction: Transaction) {
    await store.saveTransaction(transaction);
    await reload();
    setDialogOpen(false);
    setEditingTransaction(null);
  }

  async function handleDelete(transaction: Transaction) {
    setDeleteTarget(transaction);
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    await store.deleteTransaction(deleteTarget.id);
    setDeleteTarget(null);
    await reload();
  }

  async function handleImport(transactions: Transaction[]) {
    for (const transaction of transactions) {
      await store.saveTransaction(transaction);
    }
    await reload();
    setImportOpen(false);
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
      <main className="mx-auto w-full max-w-7xl px-4 py-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
            {ui.navFinance}
          </h1>
          <div>
            <p className="mt-1 text-sm text-muted-foreground">
              {ui.today} · {formatDate(today, language)} ·{" "}
              {state.settings.displayTimezone}
            </p>
            <Button
              variant="outline"
              size="sm"
              className="mt-2"
              onClick={() => setImportOpen(true)}
            >
              <FileUp className="size-4" />
              {ui.importCsv}
            </Button>
          </div>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="min-w-0 space-y-6">
            <TransactionFilterBar
              filters={filters}
              onChange={setFilters}
              stays={state.stays}
              months={months}
              language={language}
            />
            <TransactionsSection
              transactions={filteredTransactions}
              stays={state.stays}
              language={language}
              onAdd={() => {
                setEditingTransaction(null);
                setDialogOpen(true);
              }}
              onDelete={handleDelete}
              onEdit={(transaction) => {
                setEditingTransaction(transaction);
                setDialogOpen(true);
              }}
              resultCount={filteredTransactions.length}
            />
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

          <aside className="space-y-4">
            <section className="rounded-md border border-border bg-card p-4 shadow-card">
              <p className="text-xs font-medium text-muted-foreground">
                {currentMonth}
              </p>
              <dl className="mt-3 space-y-2 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-muted-foreground">{ui.income}</dt>
                  <dd className="font-medium tabular-nums text-emerald-700">
                    {formatMoney(
                      monthReport.income,
                      state.settings.defaultCurrency,
                      language,
                    )}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-muted-foreground">{ui.expense}</dt>
                  <dd className="font-medium tabular-nums">
                    {formatMoney(
                      monthReport.expense,
                      state.settings.defaultCurrency,
                      language,
                    )}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2 border-t border-border pt-2">
                  <dt className="text-muted-foreground">{ui.net}</dt>
                  <dd className="font-medium tabular-nums">
                    {formatMoney(
                      monthReport.net,
                      state.settings.defaultCurrency,
                      language,
                    )}
                  </dd>
                </div>
              </dl>
            </section>

            <section className="rounded-md border border-border bg-card p-4 shadow-card">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-muted-foreground">
                  {ui.planPro}
                </p>
                <Badge variant={plan === "pro" ? "active" : "secondary"}>
                  {plan === "pro" ? ui.planPro : ui.planFree}
                </Badge>
              </div>
              <p className="mt-2 text-sm text-muted-foreground">
                {plan === "pro"
                  ? ui.csvExport
                  : formatPlanUsage(state, language)}
              </p>
            </section>

            <PartnerReferrals language={language} />
          </aside>
        </div>
      </main>

      <ComplianceFooter language={language} />

      <MobileNav language={language} />

      {dialogOpen && (
        <TransactionFormDialog
          key={editingTransaction?.id ?? "new"}
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          stays={state.stays}
          defaultStayId={null}
          defaultCurrency={state.settings.defaultCurrency}
          displayTimezone={state.settings.displayTimezone}
          onSave={handleSave}
          language={language}
          initial={editingTransaction}
          plan={plan}
          existingTransactions={state.transactions.length}
        />
      )}

      {importOpen && (
        <ImportTransactionsDialog
          key="import"
          open={importOpen}
          onOpenChange={setImportOpen}
          stays={state.stays}
          existing={state.transactions}
          defaultStayId={null}
          language={language}
          onImport={handleImport}
          plan={plan}
        />
      )}

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title={ui.deleteTransaction}
        description={ui.confirmDeleteTransaction}
        confirmLabel={ui.deleteTransaction}
        language={language}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  );
}
