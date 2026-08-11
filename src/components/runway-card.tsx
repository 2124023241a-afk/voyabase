"use client";

import {
  CalendarClock,
  PiggyBank,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import type { UsdRateTable } from "@/lib/finance";
import { formatDate, formatMoney } from "@/lib/format";
import { messages } from "@/lib/i18n";
import { calculateRunway } from "@/lib/runway";
import { cn } from "@/lib/utils";
import type {
  CurrencyCode,
  Language,
  Transaction,
} from "@/lib/types";

const SAVINGS_KEY = "nomad-os:runway-savings:v1";

interface RunwayCardProps {
  transactions: Transaction[];
  defaultCurrency: CurrencyCode;
  rates: UsdRateTable;
  language: Language;
  today: string;
}

export function RunwayCard({
  transactions,
  defaultCurrency,
  rates,
  language,
  today,
}: RunwayCardProps) {
  const ui = messages(language);
  const [savings, setSavings] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        setSavings(window.localStorage.getItem(SAVINGS_KEY) ?? "");
      } catch {
        // Keep the empty state when local storage is unavailable.
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const result = useMemo(
    () =>
      calculateRunway({
        transactions,
        rates,
        defaultCurrency,
        savings: savings ? Number(savings) : undefined,
        today,
      }),
    [transactions, rates, defaultCurrency, savings, today],
  );

  const risk =
    result.runwayMonths == null
      ? "clear"
      : result.runwayMonths >= 12
        ? "good"
        : result.runwayMonths >= 6
          ? "watch"
          : "critical";

  function handleSavingsChange(value: string) {
    setSavings(value);
    window.localStorage.setItem(SAVINGS_KEY, value);
  }

  return (
    <section className="rounded-md border border-border bg-card p-4 shadow-card">
      <div className="flex items-center gap-2">
        <PiggyBank className="size-4 text-muted-foreground" />
        <p className="text-xs font-medium text-muted-foreground">
          {ui.runwayTitle}
        </p>
      </div>

      {result.monthsWithData === 0 ? (
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
          {ui.runwayNoData}
        </p>
      ) : (
        <>
          <div className="mt-3 space-y-1.5 text-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">
                {ui.runwayMonthlyExpense}
              </span>
              <span className="font-medium tabular-nums">
                {formatMoney(
                  result.monthlyExpense,
                  defaultCurrency,
                  language,
                )}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">
                {ui.runwayMonthlyIncome}
              </span>
              <span className="font-medium tabular-nums">
                {formatMoney(
                  result.monthlyIncome,
                  defaultCurrency,
                  language,
                )}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 border-t border-border pt-1.5">
              <span className="text-muted-foreground">{ui.runwayNet}</span>
              <span
                className={cn(
                  "flex items-center gap-1 font-medium tabular-nums",
                  result.netMonthly >= 0
                    ? "text-emerald-700"
                    : "text-red-700",
                )}
              >
                {result.netMonthly >= 0 ? (
                  <TrendingUp className="size-3.5" />
                ) : (
                  <TrendingDown className="size-3.5" />
                )}
                {formatMoney(result.netMonthly, defaultCurrency, language)}
              </span>
            </div>
          </div>

          <label className="mt-3 grid gap-1">
            <span className="text-xs font-medium text-muted-foreground">
              {ui.runwaySavings}
            </span>
            <input
              type="number"
              min="0"
              value={savings}
              onChange={(event) => handleSavingsChange(event.target.value)}
              placeholder="0"
              className="h-8 rounded-md border border-input bg-card px-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </label>

          <div className="mt-3 flex items-center justify-between gap-2">
            <div>
              <p className="text-2xl font-semibold tabular-nums">
                {result.runwayMonths == null
                  ? "—"
                  : Math.floor(result.runwayMonths)}
              </p>
              <p className="text-[11px] text-muted-foreground">
                {ui.runwayMonths}
              </p>
            </div>
            <Badge
              variant={
                risk === "good"
                  ? "active"
                  : risk === "watch"
                    ? "warning"
                    : "outline"
              }
            >
              {risk === "good"
                ? ui.runwayRiskHigh
                : risk === "watch"
                  ? ui.runwayRiskWatch
                  : ui.runwayRiskCritical}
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
            className="mt-2 h-1.5"
          />

          {result.runwayDate && (
            <p className="mt-2 flex items-center gap-1 text-[11px] text-muted-foreground">
              <CalendarClock className="size-3" />
              {ui.runwayDate}: {formatDate(result.runwayDate, language)}
            </p>
          )}
        </>
      )}
    </section>
  );
}
