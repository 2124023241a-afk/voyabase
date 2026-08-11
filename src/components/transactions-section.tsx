"use client";

import { useMemo } from "react";
import { Pencil, Plus, ReceiptText, Trash2, Wallet } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate, formatMoney } from "@/lib/format";
import { categoryLabel, messages } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { Language, Stay, Transaction } from "@/lib/types";

interface TransactionsSectionProps {
  transactions: Transaction[];
  stays: Stay[];
  language: Language;
  onAdd: () => void;
  onDelete: (transaction: Transaction) => void;
  onEdit: (transaction: Transaction) => void;
  resultCount?: number;
}

export function TransactionsSection({
  transactions,
  stays,
  language,
  onAdd,
  onDelete,
  onEdit,
  resultCount,
}: TransactionsSectionProps) {
  const ui = messages(language);
  const staysById = useMemo(
    () => new Map(stays.map((stay) => [stay.id, stay])),
    [stays],
  );
  const sorted = useMemo(
    () =>
      [...transactions].sort((a, b) =>
        b.date.localeCompare(a.date),
      ),
    [transactions],
  );

  return (
    <section className="rounded-md border border-border bg-card shadow-card">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <h2 className="text-sm font-semibold">{ui.transactions}</h2>
        <div className="flex items-center gap-3">
          {resultCount != null && (
            <span className="text-xs text-muted-foreground tabular-nums">
              {resultCount} {ui.resultsCount}
            </span>
          )}
          <Button variant="outline" size="sm" onClick={onAdd}>
            <Plus className="size-4" />
            {ui.newTransaction}
          </Button>
        </div>
      </div>

      {sorted.length === 0 ? (
        <div className="flex flex-col items-center gap-3 px-6 py-12 text-center">
          <div className="flex size-12 items-center justify-center rounded-md border border-sky-200 bg-sky-50 text-sky-700">
            <ReceiptText className="size-5" />
          </div>
          <div>
            <p className="text-sm font-semibold">{ui.noTransactions}</p>
            <p className="mx-auto mt-1 max-w-xs text-xs text-muted-foreground">
              {ui.emptyTransactionsHint}
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={onAdd}>
            <Plus className="size-4" />
            {ui.newTransaction}
          </Button>
        </div>
      ) : (
        <ul className="divide-y divide-border">
          {sorted.map((transaction) => {
            const stay = staysById.get(transaction.stayId);
            return (
              <li
                key={transaction.id}
                className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-4 py-3 sm:flex-nowrap sm:items-center"
              >
                <div className="flex min-w-0 flex-1 basis-52 items-center gap-3">
                  <div
                    className={cn(
                      "flex size-8 shrink-0 items-center justify-center rounded-md border",
                      transaction.type === "income"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : "border-neutral-200 bg-muted text-muted-foreground",
                    )}
                  >
                    {transaction.type === "income" ? (
                      <Wallet className="size-4" />
                    ) : (
                      <ReceiptText className="size-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      <Badge
                        variant={
                          transaction.type === "income" ? "active" : "ended"
                        }
                      >
                        {transaction.type === "income"
                          ? ui.income
                          : ui.expense}
                      </Badge>
                      <span className="ml-2">{stay?.city ?? "-"}</span>
                    </p>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                      {[
                        transaction.description,
                        categoryLabel(language, transaction.category),
                        transaction.note,
                      ]
                        .filter(Boolean)
                        .join(" · ") || "-"}{" "}
                      ·{" "}
                      {formatDate(transaction.date, language)}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2 sm:ml-auto">
                  <p
                    className={cn(
                      "text-sm font-semibold tabular-nums",
                      transaction.type === "income"
                        ? "text-emerald-700"
                        : "text-foreground",
                    )}
                  >
                    {transaction.type === "income" ? "+" : "−"}{" "}
                    {formatMoney(
                      transaction.amount,
                      transaction.currency,
                      language,
                    )}
                  </p>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => onEdit(transaction)}
                    title={ui.edit}
                    aria-label={ui.edit}
                  >
                    <Pencil className="size-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => onDelete(transaction)}
                    title={ui.deleteTransaction}
                    aria-label={ui.deleteTransaction}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
