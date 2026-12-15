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
    <section className="mb-6 overflow-hidden rounded-lg border border-border bg-card shadow-panel">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3.5 sm:px-5">
        <div className="flex items-center gap-2.5">
          <div className="flex size-8 items-center justify-center rounded-md border border-border bg-muted/70 text-foreground">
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

      <div className="grid lg:grid-cols-[1.45fr_0.85fr_0.7fr]">
        <div className="surface-noise relative bg-primary p-5 text-primary-foreground sm:p-6">
          <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-primary-foreground/65">
            {ui.activeNow}
          </p>
          {activeStay ? (
            <>
              <div className="mt-4 flex items-start gap-3">
                <MapPin className="mt-1 size-5 shrink-0 text-emerald-200" />
                <div className="min-w-0">
                  <p className="text-2xl font-semibold tracking-[-0.035em] sm:text-3xl">
                    {displayPlace(activeStay, language)}
                  </p>
                  <p className="mt-2 flex items-center gap-1.5 text-xs text-primary-foreground/70">
                    <Clock className="size-3" />
                    {formatTimeInTimezone(
                      timezoneForStay(activeStay, displayTimezone),
                      clock,
                      language,
                    )}
                  </p>
                </div>
              </div>
              <div className="mt-6 flex flex-wrap gap-2 text-xs">
                <span className="rounded-md border border-white/12 bg-white/8 px-2.5 py-1.5 text-primary-foreground/85">
                  {daysUntilEnd(activeStay, today)} {ui.days} {ui.endsIn}
                </span>
                <span className="rounded-md border border-white/12 bg-white/8 px-2.5 py-1.5 text-primary-foreground/85">
                  {ui.visaRemaining}{" "}
                  {calculateVisaDaysLeft(activeStay, today, nationality) ??
                    activeStay.visaDaysLeft}{" "}
                  {ui.days}
                </span>
              </div>
            </>
          ) : (
            <div className="mt-5">
              <p className="text-xl font-semibold tracking-tight">
                {ui.noActiveStay}
              </p>
              <Button
                size="sm"
                variant="secondary"
                className="mt-4"
                onClick={onNewStay}
              >
                <Plus className="size-4" />
                {ui.newStay}
              </Button>
            </div>
          )}
        </div>

        <div className="border-t border-border p-5 lg:border-l lg:border-t-0">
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
          <p className="mt-3 text-4xl font-semibold tracking-[-0.045em] tabular-nums">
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

        <div className="border-t border-border p-5 lg:border-l lg:border-t-0">
          <p className="text-xs font-medium text-muted-foreground">
            {ui.quickActions}
          </p>
          <div className="mt-3 flex flex-col items-stretch gap-2">
            <Button size="sm" onClick={onNewStay}>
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
