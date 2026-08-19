"use client";

import { Search, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { messages } from "@/lib/i18n";
import {
  DEFAULT_TRANSACTION_FILTERS,
  type TransactionFilters,
} from "@/lib/transactions-filter";
import type { Language, Stay } from "@/lib/types";

interface TransactionFilterBarProps {
  filters: TransactionFilters;
  onChange: (filters: TransactionFilters) => void;
  stays: Stay[];
  months: string[];
  language: Language;
}

export function TransactionFilterBar({
  filters,
  onChange,
  stays,
  months,
  language,
}: TransactionFilterBarProps) {
  const ui = messages(language);
  const isDefault =
    filters.query === DEFAULT_TRANSACTION_FILTERS.query &&
    filters.stayId === DEFAULT_TRANSACTION_FILTERS.stayId &&
    filters.type === DEFAULT_TRANSACTION_FILTERS.type &&
    filters.month === DEFAULT_TRANSACTION_FILTERS.month;

  return (
    <div className="rounded-md border border-border bg-card p-3 shadow-card">
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="transaction-search"
            value={filters.query}
            onChange={(event) =>
              onChange({ ...filters, query: event.target.value })
            }
            placeholder={ui.searchTransactions}
            aria-label={ui.searchTransactions}
            className="pl-8"
          />
        </div>

        <Select
          value={filters.stayId}
          onValueChange={(value) => onChange({ ...filters, stayId: value })}
        >
          <SelectTrigger aria-label={ui.filterStay}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{ui.allStaysFilter}</SelectItem>
            {stays.map((stay) => (
              <SelectItem key={stay.id} value={stay.id}>
                {stay.city}, {stay.country}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={filters.type}
          onValueChange={(value) =>
            onChange({
              ...filters,
              type: value as TransactionFilters["type"],
            })
          }
        >
          <SelectTrigger aria-label={ui.filterType}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{ui.allTypesFilter}</SelectItem>
            <SelectItem value="income">{ui.income}</SelectItem>
            <SelectItem value="expense">{ui.expense}</SelectItem>
          </SelectContent>
        </Select>

        <Select
          value={filters.month}
          onValueChange={(value) => onChange({ ...filters, month: value })}
        >
          <SelectTrigger aria-label={ui.filterMonth}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{ui.allMonthsFilter}</SelectItem>
            {months.map((month) => (
              <SelectItem key={month} value={month}>
                {month}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="mt-2 min-h-8">
        {!isDefault && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onChange({ ...DEFAULT_TRANSACTION_FILTERS })}
          >
            <X className="size-4" />
            {ui.clearFilters}
          </Button>
        )}
      </div>
    </div>
  );
}
