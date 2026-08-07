"use client";

import { useMemo, useState } from "react";
import {
  Crown,
  ChevronLeft,
  ChevronRight,
  FileText,
  FileDown,
  Lock,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { UsdRateTable } from "@/lib/finance";
import { formatMoney } from "@/lib/format";
import { categoryLabel, messages } from "@/lib/i18n";
import type { Plan } from "@/lib/plan";
import {
  buildMonthReport,
  monthKey,
  shiftMonth,
  transactionsToCsv,
} from "@/lib/report";
import { cn } from "@/lib/utils";
import type {
  CurrencyCode,
  Language,
  Stay,
  Transaction,
} from "@/lib/types";

interface FinanceReportProps {
  transactions: Transaction[];
  stays: Stay[];
  today: string;
  defaultCurrency: CurrencyCode;
  rates: UsdRateTable;
  plan: Plan;
  language: Language;
  onUpgrade: () => void;
  customerEmail?: string;
  accessToken?: string | null;
}

function downloadCsv(csv: string, filename: string) {
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function FinanceReport({
  transactions,
  stays,
  today,
  defaultCurrency,
  rates,
  plan,
  language,
  onUpgrade,
  customerEmail,
  accessToken,
}: FinanceReportProps) {
  const ui = messages(language);
  const checkoutEnabled = Boolean(
    process.env.NEXT_PUBLIC_STRIPE_PRO_PRICE_ID,
  );
  const currentMonth = today.slice(0, 7);
  const [yearMonth, setYearMonth] = useState(currentMonth);
  const [upgradeOpen, setUpgradeOpen] = useState(false);

  const report = useMemo(
    () => buildMonthReport(transactions, yearMonth, defaultCurrency, rates),
    [transactions, yearMonth, defaultCurrency, rates],
  );

  const monthTransactions = useMemo(
    () =>
      transactions
        .filter((transaction) => monthKey(transaction.date) === yearMonth)
        .sort((a, b) => b.date.localeCompare(a.date)),
    [transactions, yearMonth],
  );

  function handleExport() {
    if (plan !== "pro") {
      setUpgradeOpen(true);
      return;
    }
    const csv = transactionsToCsv(monthTransactions, stays, language);
    downloadCsv(csv, `nomad-os-${yearMonth}.csv`);
  }

  function handlePdf() {
    if (plan !== "pro") {
      setUpgradeOpen(true);
      return;
    }
    window.open(`/print/monthly?month=${yearMonth}`, "_blank");
  }

  async function handleUpgrade() {
    if (!checkoutEnabled) {
      onUpgrade();
      return;
    }
    const response = await fetch("/api/checkout", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(accessToken
          ? { Authorization: `Bearer ${accessToken}` }
          : {}),
      },
      body: JSON.stringify({ email: customerEmail || undefined }),
    });
    const data = (await response.json().catch(() => ({}))) as { url?: string };
    if (data.url) window.location.href = data.url;
  }

  async function handlePortal() {
    if (!accessToken) return;
    const response = await fetch("/api/portal", {
      method: "POST",
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const data = (await response.json().catch(() => ({}))) as { url?: string };
    if (data.url) window.location.href = data.url;
  }

  const maxCategory = report.byCategory[0]?.amount ?? 1;

  return (
    <section className="rounded-md border border-border bg-card shadow-card">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <h2 className="text-sm font-semibold">{ui.financeReport}</h2>
        <Badge variant={plan === "pro" ? "active" : "secondary"}>
          {plan === "pro" ? ui.planPro : ui.planFree}
        </Badge>
      </div>

      <div className="p-4">
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            onClick={() => setYearMonth(shiftMonth(yearMonth, -1))}
            aria-label={ui.lastMonth}
          >
            <ChevronLeft className="size-4" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setYearMonth(currentMonth)}
          >
            {ui.thisMonth}
          </Button>
          <Button
            variant="outline"
            size="icon"
            disabled={yearMonth >= currentMonth}
            onClick={() => setYearMonth(shiftMonth(yearMonth, 1))}
            aria-label={ui.nextMonth}
          >
            <ChevronRight className="size-4" />
          </Button>
          <span className="ml-auto text-xs font-medium text-muted-foreground tabular-nums">
            {yearMonth}
          </span>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="rounded-md border border-emerald-200 bg-emerald-50/60 p-3">
            <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-800">
              <TrendingUp className="size-3.5" />
              {ui.income}
            </div>
            <p className="mt-1.5 text-sm font-semibold text-emerald-900 tabular-nums">
              {formatMoney(report.income, defaultCurrency, language)}
            </p>
          </div>
          <div className="rounded-md border border-neutral-200 bg-muted/50 p-3">
            <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <TrendingDown className="size-3.5" />
              {ui.expense}
            </div>
            <p className="mt-1.5 text-sm font-semibold text-foreground tabular-nums">
              {formatMoney(report.expense, defaultCurrency, language)}
            </p>
          </div>
          <div className="rounded-md border border-teal-200 bg-teal-50/60 p-3">
            <div className="flex items-center gap-1.5 text-xs font-medium text-teal-800">
              <Wallet className="size-3.5" />
              {ui.net}
            </div>
            <p
              className={cn(
                "mt-1.5 text-sm font-semibold tabular-nums",
                report.net >= 0 ? "text-teal-900" : "text-destructive",
              )}
            >
              {formatMoney(report.net, defaultCurrency, language)}
            </p>
          </div>
        </div>

        {report.byCategory.length > 0 && (
          <div className="mt-4">
            <p className="text-xs font-medium text-muted-foreground">
              {ui.byCategory}
            </p>
            <div className="mt-2 space-y-2.5">
              {report.byCategory.slice(0, 4).map((item) => (
                <div key={item.category}>
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <span className="truncate">
                      {categoryLabel(language, item.category)}
                    </span>
                    <span className="font-medium tabular-nums">
                      {formatMoney(item.amount, defaultCurrency, language)}
                    </span>
                  </div>
                  <Progress
                    value={Math.max(2, (item.amount / maxCategory) * 100)}
                    tone="accent"
                    className="mt-1 h-1.5"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mt-4 flex flex-wrap gap-2">
          <Button
            variant={plan === "pro" ? "default" : "outline"}
            size="sm"
            onClick={handleExport}
          >
            {plan === "pro" ? (
              <FileDown className="size-4" />
            ) : (
              <Lock className="size-4" />
            )}
            {plan === "pro" ? ui.csvExport : ui.upgradePro}
          </Button>

          <Button variant="outline" size="sm" onClick={handlePdf}>
            <FileText className="size-4" />
            {ui.pdfReport}
          </Button>
          {plan === "pro" && checkoutEnabled && (
            <Button variant="outline" size="sm" onClick={() => void handlePortal()}>
              {ui.manageSubscription}
            </Button>
          )}
        </div>
      </div>

      <Dialog open={upgradeOpen} onOpenChange={setUpgradeOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{ui.upgradePro}</DialogTitle>
            <DialogDescription>{ui.upgradeHint}</DialogDescription>
          </DialogHeader>
          <ul className="space-y-2 text-sm">
            <li className="flex items-center gap-2">
              <Crown className="size-4 text-amber-600" />
              {ui.proFeatureCsv}
            </li>
            <li className="flex items-center gap-2">
              <Crown className="size-4 text-amber-600" />
              {ui.proFeatureUnlimited}
            </li>
            <li className="flex items-center gap-2">
              <Crown className="size-4 text-amber-600" />
              {ui.proFeatureReports}
            </li>
          </ul>
          <DialogFooter>
            <Button variant="outline" onClick={() => setUpgradeOpen(false)}>
              {ui.cancel}
            </Button>
            <Button
              onClick={() => {
                void handleUpgrade();
                setUpgradeOpen(false);
              }}
            >
              {checkoutEnabled ? ui.upgradePro : ui.demoUpgrade}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
