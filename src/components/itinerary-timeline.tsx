"use client";

import { useMemo } from "react";
import { Clock, Plus } from "lucide-react";

import { Progress } from "@/components/ui/progress";
import type { BudgetSummary } from "@/lib/budget";
import { formatDate, formatMoney } from "@/lib/format";
import { messages, statusLabel } from "@/lib/i18n";
import { useLiveClock } from "@/lib/live-clock";
import { displayPlace } from "@/lib/localize";
import { daysUntilEnd, stayStatus } from "@/lib/stay-utils";
import { formatTimeInTimezone, timezoneForStay } from "@/lib/timezone";
import { calculateVisaDaysLeft } from "@/lib/visa";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Language, Nationality, Stay, Transaction } from "@/lib/types";

interface ItineraryTimelineProps {
  stays: Stay[];
  transactions: Transaction[];
  budgetSummaries: Map<string, BudgetSummary>;
  today: string;
  displayTimezone: string;
  language: Language;
  onAddTransaction: (stayId: string) => void;
  nationality?: Nationality;
}

export function ItineraryTimeline({
  stays,
  transactions,
  budgetSummaries,
  today,
  displayTimezone,
  language,
  onAddTransaction,
  nationality,
}: ItineraryTimelineProps) {
  const ui = messages(language);
  const clock = useLiveClock();
  const sorted = useMemo(
    () =>
      [...stays].sort((a, b) =>
        a.startDate.localeCompare(b.startDate),
      ),
    [stays],
  );
  const transactionCounts = useMemo(
    () =>
      transactions.reduce((counts, transaction) => {
        counts.set(
          transaction.stayId,
          (counts.get(transaction.stayId) ?? 0) + 1,
        );
        return counts;
      }, new Map<string, number>()),
    [transactions],
  );

  return (
    <section className="mt-6 rounded-md border border-border bg-card shadow-card">
      <div className="border-b border-border px-4 py-3">
        <h2 className="text-sm font-semibold">{ui.itinerary}</h2>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {ui.itineraryHint}
        </p>
      </div>

      {sorted.length === 0 ? (
        <div className="px-4 py-10 text-center text-sm text-muted-foreground">
          {ui.noStays}
        </div>
      ) : (
        <ol className="px-4 py-4">
          {sorted.map((stay, index) => {
            const status = stayStatus(stay, today);
            const timeZone = timezoneForStay(stay, displayTimezone);
            const visaDaysLeft =
              calculateVisaDaysLeft(stay, today, nationality) ?? stay.visaDaysLeft;
            const budgetSummary = budgetSummaries.get(stay.id);
            const transactionCount = transactionCounts.get(stay.id) ?? 0;
            const isLast = index === sorted.length - 1;

            return (
              <li
                key={stay.id}
                className={cn(
                  "flex gap-3",
                  !isLast && "pb-5",
                )}
              >
                <div className="flex flex-col items-center">
                  <span
                    className={cn(
                      "mt-1.5 size-2.5 shrink-0 rounded-full",
                      status === "active" && "bg-emerald-500",
                      status === "upcoming" && "bg-sky-500",
                      status === "ended" && "bg-neutral-300",
                    )}
                  />
                  {!isLast && <span className="w-px flex-1 bg-border" />}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <p className="text-sm font-semibold">
                      {displayPlace(stay, language)}
                    </p>
                    <Badge
                      variant={
                        status === "active"
                          ? "active"
                          : status === "upcoming"
                            ? "upcoming"
                            : "ended"
                      }
                    >
                      {statusLabel(language, status)}
                    </Badge>
                    {status === "active" && (
                      <Badge variant="outline" className="gap-1">
                        <Clock className="size-3" />
                        {ui.localTime}{" "}
                        {formatTimeInTimezone(timeZone, clock, language)}
                      </Badge>
                    )}
                  </div>

                  <p className="mt-1 text-xs text-muted-foreground">
                    {formatDate(stay.startDate, language)} -{" "}
                    {formatDate(stay.endDate, language)}
                    {status === "active" &&
                      ` · ${daysUntilEnd(stay, today)} ${ui.days} ${ui.endsIn}`}
                  </p>

                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <span>
                      {ui.visaRemaining} {visaDaysLeft} {ui.days}
                    </span>
                    <span>
                      {transactionCount} {ui.transactionsCount}
                    </span>
                    <span>
                      {ui.budget}{" "}
                      {formatMoney(
                        stay.budgetAmount,
                        stay.budgetCurrency,
                        language,
                      )}
                    </span>
                  </div>

                  {budgetSummary && budgetSummary.spent > 0 && (
                    <Progress
                      value={budgetSummary.ratio * 100}
                      tone={
                        budgetSummary.ratio >= 1 ? "critical" : "positive"
                      }
                      className="mt-2 h-1 max-w-56"
                    />
                  )}

                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-2"
                    onClick={() => onAddTransaction(stay.id)}
                  >
                    <Plus className="size-4" />
                    {ui.newTransaction}
                  </Button>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
