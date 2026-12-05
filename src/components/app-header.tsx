"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  BarChart3,
  CheckCircle2,
  Clock,
  Cloud,
  CloudOff,
  Compass,
  CalendarClock,
  Map,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Users,
  Wallet,
  Wrench,
} from "lucide-react";

import { AccountControl } from "@/components/account-control";
import { CommandMenu } from "@/components/command-menu";
import { NotificationCenter } from "@/components/notification-center";
import { Button } from "@/components/ui/button";
import { formatTimezoneOffset } from "@/lib/format";
import { messages } from "@/lib/i18n";
import type { Language, Nationality, Region, Stay, Transaction } from "@/lib/types";
import { cn } from "@/lib/utils";

type SyncStatus = "local" | "syncing" | "synced" | "offline";

const SYNC_META: Record<
  SyncStatus,
  { icon: typeof Cloud; tone: string }
> = {
  local: { icon: Cloud, tone: "text-muted-foreground" },
  syncing: { icon: RefreshCw, tone: "text-amber-600" },
  synced: { icon: CheckCircle2, tone: "text-emerald-600" },
  offline: { icon: CloudOff, tone: "text-destructive" },
};

interface AppHeaderProps {
  language: Language;
  displayTimezone: string;
  syncStatus?: SyncStatus;
  syncPendingCount?: number;
  onSelectLanguage: (language: Language) => void;
  onNewStay?: () => void;
  onOpenSettings?: () => void;
  stays?: Stay[];
  transactions?: Transaction[];
  today?: string;
  region?: Region;
  nationality?: Nationality;
}

export function AppHeader({
  language,
  displayTimezone,
  syncStatus,
  syncPendingCount = 0,
  onSelectLanguage,
  onNewStay,
  onOpenSettings,
  stays = [],
  transactions = [],
  today,
  region,
  nationality,
}: AppHeaderProps) {
  const ui = messages(language);
  const pathname = usePathname();
  const languageOptions: Array<{ value: Language; label: string; title: string }> = [
    { value: "zh", label: "中文", title: ui.switchToChinese },
    { value: "en", label: "EN", title: ui.switchToEnglish },
    { value: "ja", label: "日本語", title: ui.switchToJapanese },
  ];
  const links = [
    { href: "/", label: ui.navOverview, icon: Compass },
    { href: "/finance", label: ui.navFinance, icon: Wallet },
    { href: "/itinerary", label: ui.navItinerary, icon: Map },
    { href: "/calendar", label: ui.navCalendar, icon: CalendarClock },
    { href: "/tools", label: ui.navTools, icon: Wrench },
    { href: "/cities", label: ui.navCities, icon: BarChart3 },
  ];
  const modeLinks = [
    { href: "/", label: ui.navPersonal, icon: Compass },
    { href: "/team", label: ui.navTeam, icon: Users },
  ];
  const effectiveSyncStatus =
    syncStatus === "synced" && syncPendingCount > 0 ? "syncing" : syncStatus;
  const syncMeta = effectiveSyncStatus
    ? SYNC_META[effectiveSyncStatus]
    : null;
  const syncLabel = effectiveSyncStatus
    ? effectiveSyncStatus === "local"
      ? ui.syncLocalOnly
      : effectiveSyncStatus === "syncing"
        ? ui.syncSyncing
        : effectiveSyncStatus === "synced"
          ? ui.syncSynced
          : ui.syncOffline
    : null;
  const [commandOpen, setCommandOpen] = useState(false);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (
        (event.metaKey || event.ctrlKey) &&
        event.key.toLowerCase() === "k" &&
        !document.querySelector('[role="dialog"]')
      ) {
        event.preventDefault();
        setCommandOpen((open) => !open);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-background/88 shadow-[0_1px_0_rgb(23_29_25/0.03)] backdrop-blur-xl supports-[backdrop-filter]:bg-background/80">
      <div className="mx-auto flex h-16 w-full max-w-[1440px] items-center justify-between gap-3 px-4 lg:px-6">
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <Link
            href="/"
            aria-label="Voyabase"
            className="flex min-w-0 items-center gap-2.5"
          >
            <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground shadow-card">
              <Compass className="size-4" />
            </div>
            <div className="hidden min-[480px]:block">
              <span className="block text-sm font-semibold leading-tight">
                Voyabase
              </span>
              <span className="hidden whitespace-nowrap text-xs text-muted-foreground lg:block 2xl:hidden">
                {ui.appSubtitle}
              </span>
            </div>
          </Link>
          <div className="ml-3 hidden items-center gap-0.5 rounded-md border border-border bg-card p-1 shadow-sm lg:flex">
            {modeLinks.map((mode) => {
              const active =
                mode.href === "/"
                  ? !pathname.startsWith("/team")
                  : pathname.startsWith(mode.href);
              return (
                <Link
                  key={mode.href}
                  href={mode.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "inline-flex min-w-20 items-center justify-center gap-1.5 whitespace-nowrap rounded px-3 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
                    active && "bg-primary text-primary-foreground",
                  )}
                >
                  <mode.icon className="size-3.5" />
                  {mode.label}
                </Link>
              );
            })}
          </div>
          <nav className="ml-3 hidden min-w-0 items-center gap-1 overflow-hidden 2xl:flex">
            {links.map((link) => {
              const active =
                link.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "inline-flex min-w-16 items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-3 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
                    active && "bg-accent text-accent-foreground",
                  )}
                >
                  <link.icon className="size-3.5" />
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setCommandOpen(true)}
            title={`${ui.commandHint} (⌘K)`}
            className="hidden w-36 gap-2 lg:inline-flex 2xl:w-9 2xl:justify-center 2xl:px-0"
          >
            <Search className="size-4" />
            <span className="hidden text-xs 2xl:hidden">
              {ui.commandHint}
            </span>
            <kbd className="hidden rounded border border-border bg-muted px-1 text-[10px] text-muted-foreground 2xl:hidden">
              ⌘K
            </kbd>
          </Button>
          <AccountControl language={language} />
          {today && region && (
            <NotificationCenter
              stays={stays}
              region={region}
              today={today}
              language={language}
              nationality={nationality}
            />
          )}
          {syncMeta && syncLabel && (
            <div
              className="hidden items-center gap-1.5 rounded-md border border-border bg-muted px-2.5 py-1.5 text-xs text-muted-foreground md:flex"
              title={syncLabel}
              role="status"
              aria-live="polite"
            >
              <syncMeta.icon
                className={cn(
                  "size-3.5",
                  syncMeta.tone,
                  effectiveSyncStatus === "syncing" && "animate-spin",
                )}
              />
              <span>{syncLabel}</span>
              {syncPendingCount > 0 && (
                <span className="rounded bg-background px-1.5 py-0.5 text-[10px] font-semibold tabular-nums">
                  {syncPendingCount}
                </span>
              )}
            </div>
          )}
          <div className="hidden items-center gap-1.5 rounded-md border border-border bg-muted px-2.5 py-1.5 text-xs text-muted-foreground xl:flex 2xl:hidden">
            <Clock className="size-3.5" />
            <span className="hidden md:inline">
              {formatTimezoneOffset(displayTimezone)}
            </span>
            <span className="md:hidden">{displayTimezone}</span>
          </div>
          {onNewStay && (
            <Button
              variant="outline"
              size="icon"
              onClick={onNewStay}
              title={ui.newStay}
              aria-label={ui.newStay}
              className="sm:min-w-28 sm:justify-center sm:px-3"
            >
              <Plus className="size-4" />
              <span className="hidden sm:inline">{ui.newStay}</span>
            </Button>
          )}
          {onOpenSettings && (
            <Button
              variant="outline"
              size="icon"
              onClick={onOpenSettings}
              title={ui.settings}
              aria-label={ui.settings}
            >
              <Settings className="size-4" />
            </Button>
          )}
          <div
            className="flex items-center rounded-md border border-border bg-muted p-1"
            role="group"
            aria-label="Language"
          >
            {languageOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => onSelectLanguage(option.value)}
                disabled={option.value === language}
                title={option.title}
                aria-pressed={option.value === language}
                className={cn(
                  "whitespace-nowrap rounded px-2.5 py-1.5 text-xs font-medium transition-colors",
                  option.value === language
                    ? "bg-foreground text-background shadow-sm"
                    : "text-muted-foreground hover:bg-background hover:text-foreground",
                )}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      </div>
      {commandOpen && (
        <CommandMenu
          stays={stays}
          transactions={transactions}
          language={language}
          onOpenChange={setCommandOpen}
        />
      )}
    </header>
  );
}
