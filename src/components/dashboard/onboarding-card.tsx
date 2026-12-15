import { BellRing, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { UiText } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export function OnboardingCard({
  ui,
  onNewStay,
  onNewTransaction,
  onOpenSettings,
  onDismiss,
}: {
  ui: UiText;
  onNewStay: () => void;
  onNewTransaction: () => void;
  onOpenSettings: () => void;
  onDismiss: () => void;
}) {
  return (
    <section className="mb-5 overflow-hidden rounded-lg border border-border bg-card shadow-card">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border bg-muted/35 px-4 py-3.5 sm:px-5">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="flex size-6 items-center justify-center rounded-md bg-primary text-[11px] font-semibold text-primary-foreground">
              3
            </span>
            <h2 className="text-sm font-semibold tracking-tight">
              {ui.getStarted}
            </h2>
          </div>
          <p className="mt-1 max-w-2xl text-xs leading-relaxed text-muted-foreground">
            {ui.getStartedHint}
          </p>
        </div>
        <Button variant="ghost" size="sm" onClick={onDismiss}>
          {ui.gotIt}
        </Button>
      </div>

      <ol className="grid divide-y divide-border sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <li className="flex items-center gap-3 px-4 py-3.5 sm:px-5">
          <span
            className={cn(
              "flex size-7 shrink-0 items-center justify-center rounded-md border border-border bg-background text-xs font-semibold",
            )}
          >
            1
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold">
              {ui.stepCreateStay}
            </p>
            <p className="mt-0.5 line-clamp-1 text-[11px] text-muted-foreground">
              {ui.stepCreateStayDesc}
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="px-2.5"
            onClick={onNewStay}
            aria-label={ui.newStay}
          >
            <Plus className="size-4" />
          </Button>
        </li>
        <li className="flex items-center gap-3 px-4 py-3.5 sm:px-5">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-md border border-border bg-background text-xs font-semibold">
            2
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold">
              {ui.stepAddTransaction}
            </p>
            <p className="mt-0.5 line-clamp-1 text-[11px] text-muted-foreground">
              {ui.stepAddTransactionDesc}
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="px-2.5"
            onClick={onNewTransaction}
            aria-label={ui.newTransaction}
          >
            <Plus className="size-4" />
          </Button>
        </li>
        <li className="flex items-center gap-3 px-4 py-3.5 sm:px-5">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-md border border-border bg-background text-xs font-semibold">
            3
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold">
              {ui.stepEnableReminders}
            </p>
            <p className="mt-0.5 line-clamp-1 text-[11px] text-muted-foreground">
              {ui.stepEnableRemindersDesc}
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="px-2.5"
            onClick={onOpenSettings}
            aria-label={ui.settings}
          >
            <BellRing className="size-4" />
          </Button>
        </li>
      </ol>
    </section>
  );
}
