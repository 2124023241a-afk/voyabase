"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Command } from "cmdk";
import {
  CalendarClock,
  Compass,
  Map,
  Plus,
  ReceiptText,
  Search,
  Settings,
  Users,
  Wallet,
  X,
} from "lucide-react";

import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { categoryLabel, messages } from "@/lib/i18n";
import type { Language, Stay, Transaction } from "@/lib/types";

interface CommandMenuProps {
  stays: Stay[];
  transactions: Transaction[];
  language: Language;
  onOpenChange: (open: boolean) => void;
}

export function CommandMenu({
  stays,
  transactions,
  language,
  onOpenChange,
}: CommandMenuProps) {
  const ui = messages(language);
  const router = useRouter();
  const [query, setQuery] = useState("");

  const filteredStays = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return stays.slice(0, 5);
    return stays
      .filter((stay) =>
        `${stay.city} ${stay.country} ${stay.countryCode}`
          .toLowerCase()
          .includes(q),
      )
      .slice(0, 5);
  }, [query, stays]);

  const filteredTransactions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return transactions.slice(0, 5);
    return transactions
      .filter((transaction) =>
        [
          transaction.description,
          transaction.category,
          transaction.note,
          transaction.currency,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(q),
      )
      .slice(0, 5);
  }, [query, transactions]);

  function run(href: string) {
    router.push(href);
    onOpenChange(false);
  }

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="p-0" hideCloseButton>
        <DialogTitle className="sr-only">{ui.commandSearch}</DialogTitle>
        <Command
          className="overflow-hidden rounded-md bg-popover text-popover-foreground"
          shouldFilter={false}
        >
          <div className="flex items-center gap-2 border-b border-border px-3 pr-10">
            <Search className="size-4 shrink-0 text-muted-foreground" />
            <Command.Input
              value={query}
              onValueChange={setQuery}
              placeholder={ui.commandSearch}
              aria-label={ui.commandSearch}
              className="h-12 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
          </div>
          <DialogClose
            className="absolute right-4 top-4 rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label={ui.commandClose}
          >
            <X className="size-4" />
          </DialogClose>

          <Command.List className="max-h-80 overflow-y-auto p-1">
            <Command.Empty className="px-3 py-6 text-center text-sm text-muted-foreground">
              {ui.commandNoResults}
            </Command.Empty>

            <Command.Group
              heading={ui.commandGoTo}
              className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-muted-foreground"
            >
              <Command.Item
                onSelect={() => run("/")}
                className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-sm data-[selected=true]:bg-accent data-[selected=true]:text-accent-foreground"
              >
                <Compass className="size-4 text-muted-foreground" />
                {ui.navOverview}
              </Command.Item>
              <Command.Item
                onSelect={() => run("/finance")}
                className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-sm data-[selected=true]:bg-accent data-[selected=true]:text-accent-foreground"
              >
                <Wallet className="size-4 text-muted-foreground" />
                {ui.navFinance}
              </Command.Item>
              <Command.Item
                onSelect={() => run("/itinerary")}
                className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-sm data-[selected=true]:bg-accent data-[selected=true]:text-accent-foreground"
              >
                <Map className="size-4 text-muted-foreground" />
                {ui.navItinerary}
              </Command.Item>
              <Command.Item
                onSelect={() => run("/calendar")}
                className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-sm data-[selected=true]:bg-accent data-[selected=true]:text-accent-foreground"
              >
                <CalendarClock className="size-4 text-muted-foreground" />
                {ui.navCalendar}
              </Command.Item>
              <Command.Item
                onSelect={() => run("/team")}
                className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-sm data-[selected=true]:bg-accent data-[selected=true]:text-accent-foreground"
              >
                <Users className="size-4 text-muted-foreground" />
                {ui.navTeam}
              </Command.Item>
            </Command.Group>

            <Command.Group
              heading={ui.commandActions}
              className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-muted-foreground"
            >
              <Command.Item
                onSelect={() => run("/?new=1")}
                className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-sm data-[selected=true]:bg-accent data-[selected=true]:text-accent-foreground"
              >
                <Plus className="size-4 text-muted-foreground" />
                {ui.newStay}
              </Command.Item>
              <Command.Item
                onSelect={() => run("/?tx=1")}
                className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-sm data-[selected=true]:bg-accent data-[selected=true]:text-accent-foreground"
              >
                <ReceiptText className="size-4 text-muted-foreground" />
                {ui.newTransaction}
              </Command.Item>
              <Command.Item
                onSelect={() => run("/?settings=1")}
                className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-sm data-[selected=true]:bg-accent data-[selected=true]:text-accent-foreground"
              >
                <Settings className="size-4 text-muted-foreground" />
                {ui.settings}
              </Command.Item>
            </Command.Group>

            {filteredStays.length > 0 && (
              <Command.Group
                heading={ui.allStays}
                className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-muted-foreground"
              >
                {filteredStays.map((stay) => (
                  <Command.Item
                    key={stay.id}
                    onSelect={() => run("/")}
                    className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-sm data-[selected=true]:bg-accent data-[selected=true]:text-accent-foreground"
                  >
                    <Compass className="size-4 text-muted-foreground" />
                    <span>
                      {stay.city}, {stay.country}
                    </span>
                  </Command.Item>
                ))}
              </Command.Group>
            )}

            {filteredTransactions.length > 0 && (
              <Command.Group
                heading={ui.transactions}
                className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-muted-foreground"
              >
                {filteredTransactions.map((transaction) => (
                  <Command.Item
                    key={transaction.id}
                    onSelect={() =>
                      run(
                        `/finance?q=${encodeURIComponent(
                          transaction.description ||
                            transaction.category ||
                            "",
                        )}`,
                      )
                    }
                    className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-sm data-[selected=true]:bg-accent data-[selected=true]:text-accent-foreground"
                  >
                    <ReceiptText className="size-4 text-muted-foreground" />
                    <span className="truncate">
                      {transaction.description ||
                        categoryLabel(language, transaction.category)}
                    </span>
                  </Command.Item>
                ))}
              </Command.Group>
            )}
          </Command.List>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
