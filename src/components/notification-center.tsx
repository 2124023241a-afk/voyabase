"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BellRing,
  CalendarClock,
  Landmark,
  ScrollText,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/format";
import { messages } from "@/lib/i18n";
import {
  buildAppNotifications,
  markNotificationsSeen,
  readSeenIds,
  unreadNotifications,
  type AppNotification,
} from "@/lib/notifications";
import { cn } from "@/lib/utils";
import type { Language, Nationality, Region, Stay } from "@/lib/types";

function kindLabel(
  notification: AppNotification,
  language: Language,
): string {
  const ui = messages(language);
  if (notification.kind === "visa") return ui.complianceVisaExpiry;
  if (notification.kind === "tax") return ui.complianceTaxDeadline;
  return ui.complianceResidencyTrigger;
}

function kindIcon(notification: AppNotification) {
  if (notification.kind === "visa") return ScrollText;
  if (notification.kind === "tax") return CalendarClock;
  return Landmark;
}

function hrefFor(notification: AppNotification): string {
  if (notification.kind === "visa") return "/itinerary";
  if (notification.kind === "residency") return "/";
  return "/calendar";
}

export function NotificationCenter({
  stays,
  region,
  today,
  language,
  nationality,
}: {
  stays: Stay[];
  region: Region;
  today: string;
  language: Language;
  nationality?: Nationality;
}) {
  const ui = messages(language);
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState<Set<string>>(() => readSeenIds());
  const items = useMemo(
    () => buildAppNotifications(stays, region, today, nationality),
    [stays, region, today, nationality],
  );
  const unread = useMemo(
    () => unreadNotifications(items, seen),
    [items, seen],
  );

  function handleOpen() {
    setOpen((current) => !current);
    if (!open) {
      markNotificationsSeen(items.map((item) => item.id));
      setSeen(readSeenIds());
    }
  }

  function go(item: AppNotification) {
    setOpen(false);
    router.push(hrefFor(item));
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={handleOpen}
        aria-label={ui.notifications}
        aria-expanded={open}
        className="relative flex size-9 items-center justify-center rounded-md border border-input bg-card text-foreground transition-colors hover:bg-muted"
      >
        <BellRing className="size-4" />
        {unread.length > 0 && (
          <span className="absolute -right-1 -top-1 flex size-4 items-center justify-center rounded-full bg-destructive text-[10px] font-semibold text-destructive-foreground">
            {unread.length > 9 ? "9+" : unread.length}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-11 z-50 w-80 overflow-hidden rounded-md border border-border bg-card shadow-panel">
          <div className="flex items-center justify-between border-b border-border px-3 py-2">
            <p className="text-xs font-medium text-muted-foreground">
              {ui.notifications}
            </p>
            {unread.length > 0 && (
              <Badge variant="warning">{unread.length}</Badge>
            )}
          </div>
          {items.length === 0 ? (
            <p className="px-3 py-8 text-center text-xs text-muted-foreground">
              {ui.noAlerts}
            </p>
          ) : (
            <ul className="max-h-80 divide-y divide-border overflow-y-auto">
              {items.map((item) => {
                const Icon = kindIcon(item);
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => go(item)}
                      className={cn(
                        "flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors hover:bg-muted/50",
                        !seen.has(item.id) && "bg-accent/40",
                      )}
                    >
                      <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-muted/50 text-muted-foreground">
                        <Icon className="size-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">
                          {kindLabel(item, language)} · {item.countryName}
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {formatDate(item.date, language)} ·{" "}
                          {item.daysAway} {ui.days}
                        </p>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}