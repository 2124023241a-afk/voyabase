"use client";

import { Crown, FileCheck2, Landmark, Lock, Plane, ReceiptText, Wallet } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { formatDate } from "@/lib/format";
import { messages } from "@/lib/i18n";
import { countryName } from "@/lib/localize";
import type { Plan } from "@/lib/plan";
import {
  buildTaxChecklist,
  checklistProgress,
  type TaxChecklistItem,
  type TaxChecklistKind,
} from "@/lib/tax-checklist";
import { cn } from "@/lib/utils";
import type { Language, Region, Stay } from "@/lib/types";

const KIND_META: Record<
  TaxChecklistKind,
  { icon: typeof Wallet; labelKey: keyof ReturnType<typeof messages> }
> = {
  quarterly: { icon: Wallet, labelKey: "taxChecklistQuarterly" },
  filing: { icon: ReceiptText, labelKey: "taxChecklistFiling" },
  fbar: { icon: FileCheck2, labelKey: "taxChecklistFbar" },
  feie: { icon: Plane, labelKey: "taxChecklistFeie" },
  residency: { icon: Landmark, labelKey: "taxChecklistResidency" },
};

export function TaxChecklist({
  stays,
  region,
  today,
  language,
  plan,
  onUpgrade,
}: {
  stays: Stay[];
  region: Region;
  today: string;
  language: Language;
  plan: Plan;
  onUpgrade: () => void;
}) {
  const ui = messages(language);
  const items = buildTaxChecklist(stays, region, today);
  const { done, total } = checklistProgress(items);
  const percent = total > 0 ? (done / total) * 100 : 0;
  const previewItems = plan === "pro" ? items : items.slice(0, 2);

  return (
    <section className="rounded-md border border-border bg-card p-4 shadow-card">
      <div className="flex items-center gap-2">
        <ReceiptText className="size-4 text-muted-foreground" />
        <p className="text-xs font-medium text-muted-foreground">
          {ui.taxChecklistTitle}
        </p>
      </div>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
        {ui.taxChecklistSubtitle}
      </p>

      <div className="mt-3 flex items-center justify-between text-sm">
        <span className="text-muted-foreground">
          {done} {ui.taxChecklistOf} {total}
        </span>
        <span className="font-medium tabular-nums">
          {Math.round(percent)}%
        </span>
      </div>
      <Progress
        value={percent}
        tone={percent >= 100 ? "positive" : "auto"}
        className="mt-1.5 h-2"
      />

      <ul className="mt-4 space-y-2">
        {previewItems.map((item) => (
          <li key={item.id}>
            <ChecklistRow item={item} language={language} />
          </li>
        ))}
      </ul>

      {plan !== "pro" && items.length > 2 && (
        <div className="mt-3 rounded-md border border-dashed border-border p-3">
          <div className="flex items-start gap-2">
            <Lock className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
            <p className="text-xs leading-relaxed text-muted-foreground">
              {ui.taxChecklistProTeaser}
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="mt-2 w-full"
            onClick={onUpgrade}
          >
            <Crown className="size-4" />
            {ui.residencyUpgradeCta}
          </Button>
        </div>
      )}

      {plan === "pro" && done === total && total > 0 && (
        <p className="mt-3 rounded-md bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">
          {ui.taxChecklistComplete}
        </p>
      )}
    </section>
  );
}

function ChecklistRow({
  item,
  language,
}: {
  item: TaxChecklistItem;
  language: Language;
}) {
  const ui = messages(language);
  const meta = KIND_META[item.kind];
  const Icon = meta.icon;
  const statusTone = item.done
    ? "active"
    : item.daysAway <= 14
      ? "critical"
      : item.daysAway <= 30
        ? "warning"
        : "outline";
  const sublabel =
    item.kind === "residency"
      ? countryName(item.detail ?? "", language)
      : item.kind === "feie"
        ? `${ui.taxChecklistFeie} · ${item.detail} ${ui.days}`
        : item.windowStart && item.windowEnd
          ? `${formatDate(item.windowStart, language)} - ${formatDate(
              item.windowEnd,
              language,
            )}`
          : null;

  return (
    <div
      className={cn(
        "flex items-center gap-3 rounded-md border border-border bg-muted/30 p-3",
        item.done && "opacity-70",
      )}
    >
      <div
        className={cn(
          "flex size-9 shrink-0 items-center justify-center rounded-md bg-card",
          item.done ? "text-emerald-700" : "text-muted-foreground",
        )}
      >
        <Icon className="size-4" />
      </div>
      <div className="min-w-0 flex-1">
        <p
          className={cn(
            "truncate text-sm font-medium",
            item.done && "line-through",
          )}
        >
          {ui[meta.labelKey]}
        </p>
        {sublabel && (
          <p className="mt-0.5 truncate text-xs text-muted-foreground">
            {sublabel}
          </p>
        )}
      </div>
      <div className="shrink-0 text-right">
        <p
          className={cn(
            "text-sm font-medium tabular-nums",
            item.done && "text-muted-foreground line-through",
          )}
        >
          {formatDate(item.date, language)}
        </p>
        <Badge variant={statusTone} className="mt-1">
          {item.done
            ? ui.taxChecklistComplete
            : item.daysAway < 0
              ? ui.taxChecklistOverdue
              : `${item.daysAway} ${ui.days} ${ui.taxChecklistDue}`}
        </Badge>
      </div>
    </div>
  );
}