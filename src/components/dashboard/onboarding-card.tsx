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
    <section className="mb-8 rounded-lg border border-border bg-card p-5 shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold tracking-tight">
            {ui.getStarted}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {ui.getStartedHint}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1" aria-hidden>
            {[0, 1, 2].map((step) => (
              <span
                key={step}
                className={cn(
                  "size-1.5 rounded-full",
                  step === 0
                    ? "bg-foreground"
                    : "bg-border",
                )}
              />
            ))}
          </div>
          <Button variant="outline" size="sm" onClick={onDismiss}>
            {ui.gotIt}
          </Button>
        </div>
      </div>

      <ol className="mt-4 grid gap-3 sm:grid-cols-3">
        <li className="flex min-h-44 flex-col rounded-lg border border-border bg-muted/30 p-4">
          <div className="flex items-center gap-3">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-foreground text-xs font-semibold text-background">
              1
            </span>
            <div>
              <p className="text-sm font-semibold">{ui.stepCreateStay}</p>
              <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                {ui.stepCreateStayDesc}
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="mt-auto"
            onClick={onNewStay}
          >
            <Plus className="size-4" />
            {ui.newStay}
          </Button>
        </li>
        <li className="flex min-h-44 flex-col rounded-lg border border-border bg-muted/30 p-4">
          <div className="flex items-center gap-3">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-foreground text-xs font-semibold text-background">
              2
            </span>
            <div>
              <p className="text-sm font-semibold">
                {ui.stepAddTransaction}
              </p>
              <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                {ui.stepAddTransactionDesc}
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="mt-auto"
            onClick={onNewTransaction}
          >
            <Plus className="size-4" />
            {ui.newTransaction}
          </Button>
        </li>
        <li className="flex min-h-44 flex-col rounded-lg border border-border bg-muted/30 p-4">
          <div className="flex items-center gap-3">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-foreground text-xs font-semibold text-background">
              3
            </span>
            <div>
              <p className="text-sm font-semibold">
                {ui.stepEnableReminders}
              </p>
              <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                {ui.stepEnableRemindersDesc}
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="mt-auto"
            onClick={onOpenSettings}
          >
            <BellRing className="size-4" />
            {ui.settings}
          </Button>
        </li>
      </ol>
    </section>
  );
}
