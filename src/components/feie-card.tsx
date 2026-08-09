"use client";

import {
  CalendarClock,
  CheckCircle2,
  Crown,
  Landmark,
  Lock,
} from "lucide-react";
import { useMemo } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { formatDate } from "@/lib/format";
import { messages } from "@/lib/i18n";
import type { Plan } from "@/lib/plan";
import { FEIE_MIN_DAYS, feieProgress } from "@/lib/travel-days";
import type { Language, Stay } from "@/lib/types";

interface FeieCardProps {
  stays: Stay[];
  language: Language;
  today: string;
  plan: Plan;
  onUpgrade: () => void;
}

export function FeieCard({
  stays,
  language,
  today,
  plan,
  onUpgrade,
}: FeieCardProps) {
  const ui = messages(language);
  const progress = useMemo(
    () => feieProgress(stays, today),
    [stays, today],
  );
  const completed = progress.bestDays >= FEIE_MIN_DAYS;

  return (
    <section className="rounded-md border border-border bg-card p-4 shadow-card">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Landmark className="size-4 text-muted-foreground" />
          <p className="text-xs font-medium text-muted-foreground">
            {ui.feieCardTitle}
          </p>
        </div>
        {completed && (
          <Badge variant="active">
            <CheckCircle2 className="mr-1 size-3" />
            {ui.feieCompleted}
          </Badge>
        )}
      </div>

      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
        {ui.feieHint}
      </p>

      <div className="mt-3 rounded-md border border-border bg-muted/30 p-3">
        <div className="flex items-end justify-between gap-2">
          <div>
            <p className="text-[11px] text-muted-foreground">
              {ui.feieBestWindow}
            </p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">
              {progress.bestDays}
              <span className="text-sm font-normal text-muted-foreground">
                {" / "}
                {FEIE_MIN_DAYS} {ui.days}
              </span>
            </p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              {ui.feieTarget}
            </p>
          </div>
          <span className="text-xs tabular-nums text-muted-foreground">
            {Math.round(progress.progressPercent)}%
          </span>
        </div>
        <Progress
          value={progress.progressPercent}
          tone={
            completed
              ? "positive"
              : progress.progressPercent >= 80
                ? "warning"
                : "auto"
          }
          className="mt-2 h-2"
        />
      </div>

      {plan === "pro" ? (
        <div className="mt-3 space-y-2">
          {progress.projectedCompletionDate && (
            <div className="flex items-center justify-between gap-2 rounded-md border border-border bg-muted/30 px-3 py-2 text-xs">
              <span className="flex items-center gap-2 font-medium">
                <CalendarClock className="size-3.5 text-muted-foreground" />
                {ui.feieProjectedDate}
              </span>
              <span className="tabular-nums">
                {formatDate(progress.projectedCompletionDate, language)}
              </span>
            </div>
          )}
          {progress.bestWindowStart && progress.bestWindowEnd && (
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              {formatDate(progress.bestWindowStart, language)} –{" "}
              {formatDate(progress.bestWindowEnd, language)}
            </p>
          )}
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            {ui.feieCurrentWindow}:{" "}
            <span className="font-medium tabular-nums text-foreground">
              {progress.currentWindowDays}
            </span>{" "}
            {ui.days}
          </p>
        </div>
      ) : (
        <div className="mt-3 rounded-md border border-dashed border-border p-3">
          <div className="flex items-start gap-2">
            <Lock className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
            <p className="text-xs leading-relaxed text-muted-foreground">
              {ui.feieProTeaser}
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="mt-2 w-full whitespace-normal leading-4"
            onClick={onUpgrade}
          >
            <Crown className="size-4" />
            {ui.residencyUpgradeCta}
          </Button>
        </div>
      )}

      <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
        {ui.feieDisclaimer}
      </p>
    </section>
  );
}
