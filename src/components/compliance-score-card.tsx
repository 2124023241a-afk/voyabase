"use client";

import { ShieldAlert, ShieldCheck, TriangleAlert } from "lucide-react";

import type { ComplianceScoreResult } from "@/lib/compliance";
import { messages } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { Language } from "@/lib/types";

export function ComplianceScoreCard({
  result,
  language,
}: {
  result: ComplianceScoreResult;
  language: Language;
}) {
  const ui = messages(language);
  const levelLabel =
    result.level === "good"
      ? ui.complianceGood
      : result.level === "watch"
        ? ui.complianceWatch
        : ui.complianceRisk;
  const reasonLabels: Record<ComplianceScoreResult["reasons"][number], string> =
    {
      "stay-ending": ui.complianceReasonStayEnding,
      "visa-expiring": ui.complianceReasonVisaExpiring,
      "budget-over": ui.complianceReasonBudgetOver,
      "tax-deadline": ui.complianceReasonTaxSoon,
    };

  return (
    <section className="rounded-md border border-border bg-card p-4 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {result.level === "good" ? (
            <ShieldCheck className="size-4 text-emerald-600" />
          ) : result.level === "watch" ? (
            <TriangleAlert className="size-4 text-amber-600" />
          ) : (
            <ShieldAlert className="size-4 text-red-600" />
          )}
          <p className="text-xs font-medium text-muted-foreground">
            {ui.complianceScore}
          </p>
        </div>
        <p
          className={cn(
            "text-lg font-semibold tabular-nums",
            result.level === "good"
              ? "text-emerald-700"
              : result.level === "watch"
                ? "text-amber-700"
                : "text-red-700",
          )}
        >
          {result.score}
        </p>
      </div>

      <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
        <div
          className={cn(
            "h-full rounded-full",
            result.level === "good"
              ? "bg-emerald-600"
              : result.level === "watch"
                ? "bg-amber-500"
                : "bg-red-500",
          )}
          style={{ width: `${result.score}%` }}
        />
      </div>

      <p
        className={cn(
          "mt-2 text-sm font-medium",
          result.level === "good"
            ? "text-emerald-800"
            : result.level === "watch"
              ? "text-amber-800"
              : "text-red-800",
        )}
      >
        {levelLabel}
      </p>

      {result.reasons.length === 0 ? (
        <p className="mt-2 text-xs text-muted-foreground">
          {ui.complianceAllGood}
        </p>
      ) : (
        <ul className="mt-2 space-y-1">
          {result.reasons.map((reason) => (
            <li
              key={reason}
              className="flex items-center gap-1.5 text-xs text-muted-foreground"
            >
              <span className="size-1.5 shrink-0 rounded-full bg-current" />
              {reasonLabels[reason]}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
