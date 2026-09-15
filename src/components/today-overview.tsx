"use client";

import Link from "next/link";
import {
  CalendarDays,
  Clock,
  MapPin,
  Plus,
  ReceiptText,
  ShieldCheck,
  TriangleAlert,
  Wallet,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import type { ComplianceScoreResult } from "@/lib/compliance";
import { formatDate } from "@/lib/format";
import { messages } from "@/lib/i18n";
import { useLiveClock } from "@/lib/live-clock";
import { displayPlace } from "@/lib/localize";
import { daysUntilEnd } from "@/lib/stay-utils";
import { formatTimeInTimezone, timezoneForStay } from "@/lib/timezone";
import { calculateVisaDaysLeft } from "@/lib/visa";
import type { Language, Nationality, Stay } from "@/lib/types";

interface TodayOverviewProps {
  activeStay: Stay | null;
  nextStay: Stay | null;
  today: string;
  displayTimezone: string;
  language: Language;
  compliance: ComplianceScoreResult;
  nationality?: Nationality;
  onNewStay: () => void;
  onNewTransaction: () => void;
}

export function TodayOverview({
  activeStay,
  nextStay,
  today,
  displayTimezone,
  language,
  compliance,
  nationality,
  onNewStay,
  onNewTransaction,
}: TodayOverviewProps) {
  const ui = messages(language);
  const clock = useLiveClock();
  const levelLabel =
    compliance.level === "good"
      ? ui.complianceGood
      : compliance.level === "watch"
        ? ui.complianceWatch
        : ui.complianceRisk;

  return (
    <section className="mb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex size-10 items-center justify-center rounded-lg border border-border bg-card text-foreground shadow-card">
            <CalendarDays className="size-4" />
          </div>
          <div>
            <p className="text-base font-semibold tracking-tight">
              {ui.todayOverview}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {formatDate(today, language)} · {displayTimezone}
            </p>
          </div>
        </div>
        <Badge
          variant={
            compliance.level === "good"
              ? "active"
              : compliance.level === "watch"
                ? "warning"
                : "critical"
          }
        >
          {compliance.score} · {levelLabel}
        </Badge>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-3">
        <div className="card-interactive min-h-44 rounded-lg border border-border bg-card p-5 shadow-card">
          <p className="text-xs font-medium text-muted-foreground">
            {ui.activeNow}
          </p>
          {activeStay ? (
            <>
              <div className="mt-2 flex items-start gap-2">
                <MapPin className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">
                    {displayPlace(activeStay, language)}
                  </p>
                  <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                    <Clock className="size-3" />
                    {formatTimeInTimezone(
                      timezoneForStay(activeStay, displayTimezone),
                      clock,
                      language,
                    )}
                  </p>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                <span>
                  {daysUntilEnd(activeStay, today)} {ui.days} {ui.endsIn}
                </span>
                <span>
                  {ui.visaRemaining}{" "}
                  {calculateVisaDaysLeft(activeStay, today, nationality) ??
                    activeStay.visaDaysLeft}{" "}
                  {ui.days}
                </span>
              </div>
            </>
          ) : (
            <p className="mt-2 text-sm text-muted-foreground">
              {ui.noActiveStay}
            </p>
          )}
        </div>

        <div className="card-interactive min-h-44 rounded-lg border border-border bg-card p-5 shadow-card">
          <div className="flex items-center gap-2">
            {compliance.level === "good" ? (
              <ShieldCheck className="size-4 text-emerald-600" />
            ) : compliance.level === "watch" ? (
              <TriangleAlert className="size-4 text-amber-600" />
            ) : (
              <TriangleAlert className="size-4 text-red-600" />
            )}
            <p className="text-xs font-medium text-muted-foreground">
              {ui.complianceScore}
            </p>
          </div>
          <p className="mt-2 text-3xl font-semibold tracking-tight tabular-nums">
            {compliance.score}
          </p>
          <Progress
            value={compliance.score}
            tone={
              compliance.level === "good"
                ? "positive"
                : compliance.level === "watch"
                  ? "warning"
                  : "critical"
            }
            className="mt-2 h-1.5"
          />
          <p className="mt-2 text-xs text-muted-foreground">
            {nextStay
              ? `${ui.nextStay}: ${displayPlace(nextStay, language)}`
              : ui.complianceAllGood}
          </p>
        </div>

        <div className="card-interactive min-h-44 rounded-lg border border-border bg-card p-5 shadow-card">
          <p className="text-xs font-medium text-muted-foreground">
            {ui.quickActions}
          </p>
          <div className="mt-3 flex flex-col items-stretch gap-2">
            <Button variant="outline" size="sm" onClick={onNewStay}>
              <Plus className="size-4" />
              {ui.newStay}
            </Button>
            <Button variant="outline" size="sm" onClick={onNewTransaction}>
              <ReceiptText className="size-4" />
              {ui.newTransaction}
            </Button>
            <Link
              href="/finance"
              className="inline-flex h-8 items-center justify-center gap-2 whitespace-nowrap rounded-md px-3 text-xs font-medium text-foreground hover:bg-muted"
            >
              <Wallet className="size-4" />
              {ui.openFinance}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
