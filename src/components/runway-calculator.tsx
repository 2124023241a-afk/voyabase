"use client";

import Link from "next/link";
import {
  CalendarClock,
  PiggyBank,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { useMemo, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { formatDate } from "@/lib/format";
import { messages } from "@/lib/i18n";
import { addMonths } from "@/lib/runway";
import { cn } from "@/lib/utils";
import type { Language } from "@/lib/types";

interface RunwayCalculatorProps {
  language: Language;
  today: string;
}

export function RunwayCalculator({
  language,
  today,
}: RunwayCalculatorProps) {
  const ui = messages(language);
  const [savings, setSavings] = useState("5000");
  const [expense, setExpense] = useState("1500");
  const [income, setIncome] = useState("");

  const result = useMemo(() => {
    const savingsValue = Number(savings) || 0;
    const expenseValue = Number(expense) || 0;
    const incomeValue = Number(income) || 0;
    const netMonthly = incomeValue - expenseValue;
    const runwayMonths =
      savingsValue > 0 && expenseValue > 0
        ? savingsValue / expenseValue
        : null;
    return {
      savingsValue,
      expenseValue,
      incomeValue,
      netMonthly,
      runwayMonths,
      runwayDate: runwayMonths != null ? addMonths(today, runwayMonths) : null,
    };
  }, [savings, expense, income, today]);

  const risk =
    result.runwayMonths == null
      ? "clear"
      : result.runwayMonths >= 12
        ? "good"
        : result.runwayMonths >= 6
          ? "watch"
          : "critical";

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <section className="rounded-md border border-border bg-card p-5 shadow-card">
        <div className="flex items-center gap-2">
          <Wallet className="size-4 text-muted-foreground" />
          <h2 className="text-sm font-semibold">{ui.runwayTitle}</h2>
        </div>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          {ui.runwayHint}
        </p>

        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          <label className="grid gap-1.5">
            <span className="text-xs font-medium text-muted-foreground">
              {ui.runwaySavings}
            </span>
            <input
              type="number"
              min="0"
              value={savings}
              onChange={(event) => setSavings(event.target.value)}
              className="h-9 rounded-md border border-input bg-card px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label={ui.runwaySavings}
            />
          </label>
          <label className="grid gap-1.5">
            <span className="text-xs font-medium text-muted-foreground">
              {ui.runwayMonthlyExpense}
            </span>
            <input
              type="number"
              min="0"
              value={expense}
              onChange={(event) => setExpense(event.target.value)}
              className="h-9 rounded-md border border-input bg-card px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label={ui.runwayMonthlyExpense}
            />
          </label>
          <label className="grid gap-1.5">
            <span className="text-xs font-medium text-muted-foreground">
              {ui.runwayMonthlyIncome}
            </span>
            <input
              type="number"
              min="0"
              value={income}
              onChange={(event) => setIncome(event.target.value)}
              className="h-9 rounded-md border border-input bg-card px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label={ui.runwayMonthlyIncome}
            />
          </label>
        </div>

        <p className="mt-4 text-xs text-muted-foreground">
          {ui.runwayUsdHint}
        </p>

        <div className="mt-5 flex flex-wrap items-center gap-3 rounded-md border border-border bg-muted/30 p-4">
          <div className="flex items-center gap-2">
            {result.netMonthly >= 0 ? (
              <TrendingUp className="size-4 text-emerald-600" />
            ) : (
              <TrendingDown className="size-4 text-red-600" />
            )}
            <p className="text-sm text-muted-foreground">{ui.runwayNet}</p>
          </div>
          <p
            className={cn(
              "text-lg font-semibold tabular-nums",
              result.netMonthly >= 0 ? "text-emerald-700" : "text-red-700",
            )}
          >
            ${result.netMonthly.toLocaleString("en-US")}
          </p>
        </div>
      </section>

      <section className="rounded-md border border-border bg-card p-5 shadow-card">
        <div className="flex items-center gap-2">
          <PiggyBank className="size-4 text-muted-foreground" />
          <h2 className="text-sm font-semibold">{ui.runwayMonths}</h2>
        </div>

        <div className="mt-4 flex items-center justify-between gap-2">
          <p className="text-3xl font-semibold tabular-nums">
            {result.runwayMonths == null
              ? "—"
              : Math.floor(result.runwayMonths)}
          </p>
          <Badge
            variant={
              risk === "good"
                ? "active"
                : risk === "watch"
                  ? "warning"
                  : risk === "critical"
                    ? "critical"
                    : "outline"
            }
          >
            {risk === "good"
              ? ui.runwayRiskHigh
              : risk === "watch"
                ? ui.runwayRiskWatch
                : risk === "critical"
                  ? ui.runwayRiskCritical
                  : ui.toolNoStays}
          </Badge>
        </div>

        <Progress
          value={
            result.runwayMonths == null
              ? 0
              : Math.min(100, (result.runwayMonths / 12) * 100)
          }
          tone={
            risk === "good"
              ? "positive"
              : risk === "watch"
                ? "warning"
                : "critical"
          }
          className="mt-4 h-2"
        />

        {result.runwayDate && (
          <div className="mt-4 flex items-center gap-2 rounded-md border border-border bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
            <CalendarClock className="size-3.5" />
            {ui.runwayDate}: {formatDate(result.runwayDate, language)}
          </div>
        )}

        <Link
          href="/"
          className="mt-5 inline-flex h-9 w-full items-center justify-center gap-2 rounded-md bg-foreground px-4 text-sm font-medium text-background transition-transform active:scale-[0.98]"
        >
          {ui.runwayOpenWorkbench}
        </Link>
      </section>
    </div>
  );
}
