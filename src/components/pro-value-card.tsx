"use client";

import {
  BadgeDollarSign,
  CalendarRange,
  Crown,
  Flag,
  Sparkles,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import type { UiText } from "@/lib/i18n";

interface ProValueCardProps {
  ui: UiText;
  onUpgrade: () => void;
}

const VALUES = [
  {
    key: "days",
    icon: CalendarRange,
    titleKey: "upgradeValueDays",
    descKey: "upgradeValueDaysDesc",
  },
  {
    key: "threshold",
    icon: Flag,
    titleKey: "upgradeValueThreshold",
    descKey: "upgradeValueThresholdDesc",
  },
  {
    key: "feie",
    icon: BadgeDollarSign,
    titleKey: "upgradeValueFeie",
    descKey: "upgradeValueFeieDesc",
  },
] as const;

export function ProValueCard({ ui, onUpgrade }: ProValueCardProps) {
  return (
    <section className="rounded-md border border-border bg-card p-4 shadow-card">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-3 lg:max-w-xs">
          <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md bg-accent text-accent-foreground">
            <Sparkles className="size-4" />
          </div>
          <div>
            <p className="text-sm font-semibold">{ui.upgradeValueTitle}</p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              {ui.upgradeValueHint}
            </p>
          </div>
        </div>

        <ul className="grid flex-1 gap-2 sm:grid-cols-3">
          {VALUES.map((item) => (
            <li
              key={item.key}
              className="rounded-md border border-border bg-muted/30 px-3 py-2.5"
            >
              <div className="flex items-center gap-2">
                <item.icon className="size-3.5 text-muted-foreground" />
                <p className="text-xs font-medium">{ui[item.titleKey]}</p>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                {ui[item.descKey]}
              </p>
            </li>
          ))}
        </ul>

        <Button
          className="w-full shrink-0 lg:w-auto"
          onClick={onUpgrade}
        >
          <Crown className="size-4" />
          {ui.upgradePro}
        </Button>
      </div>
    </section>
  );
}
