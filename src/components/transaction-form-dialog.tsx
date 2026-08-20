"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CURRENCIES } from "@/lib/finance";
import { rememberCategory } from "@/lib/category-rules";
import { messages } from "@/lib/i18n";
import { FREE_TRANSACTION_LIMIT } from "@/lib/plan-limits";
import type { Plan } from "@/lib/plan";
import { todayInTimezone } from "@/lib/stay-utils";
import { createId } from "@/lib/utils";
import type {
  CurrencyCode,
  Language,
  Stay,
  Transaction,
  TransactionType,
} from "@/lib/types";

interface TransactionFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  stays: Stay[];
  defaultStayId: string | null;
  defaultCurrency: CurrencyCode;
  displayTimezone: string;
  onSave: (transaction: Transaction) => void;
  language: Language;
  initial?: Transaction | null;
  plan?: Plan;
  existingTransactions?: number;
}

export function TransactionFormDialog({
  open,
  onOpenChange,
  stays,
  defaultStayId,
  defaultCurrency,
  displayTimezone,
  onSave,
  language,
  initial,
  plan = "free",
  existingTransactions = 0,
}: TransactionFormDialogProps) {
  const ui = messages(language);
  const [stayId, setStayId] = useState(
    initial?.stayId ?? defaultStayId ?? stays[0]?.id ?? "",
  );
  const [type, setType] = useState<TransactionType>(
    initial?.type ?? "expense",
  );
  const [amount, setAmount] = useState(initial?.amount ?? 0);
  const [currency, setCurrency] = useState<CurrencyCode>(
    initial?.currency ?? defaultCurrency,
  );
  const [category, setCategory] = useState(initial?.category ?? "");
  const [date, setDate] = useState(
    initial?.date ?? todayInTimezone(displayTimezone),
  );
  const [note, setNote] = useState(initial?.note ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [error, setError] = useState("");

  function handleSubmit() {
    if (
      !initial &&
      plan === "free" &&
      existingTransactions >= FREE_TRANSACTION_LIMIT
    ) {
      setError(ui.planLimitTransactions);
      return;
    }
    if (!stayId) {
      setError(ui.required);
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      setError(ui.invalidBudgetAmount);
      return;
    }
    if (!date) {
      setError(ui.required);
      return;
    }

    if (description.trim() && category.trim()) {
      rememberCategory(description, category.trim());
    }

    onSave({
      id: initial?.id ?? createId("tx"),
      stayId,
      type,
      amount,
      currency,
      category: category.trim(),
      date,
      note: note.trim(),
      description: description.trim() || undefined,
      source: initial?.source,
      importKey: initial?.importKey,
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {initial ? ui.editTransaction : ui.newTransaction}
          </DialogTitle>
          <DialogDescription>{ui.transactionDialogHint}</DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-2 sm:col-span-2">
            <Label htmlFor="tx-stay">{ui.transactionStay}</Label>
            <Select value={stayId} onValueChange={setStayId}>
              <SelectTrigger id="tx-stay">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {stays.map((stay) => (
                  <SelectItem key={stay.id} value={stay.id}>
                    {stay.city}, {stay.country}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="tx-type">{ui.transactionType}</Label>
            <Select
              value={type}
              onValueChange={(value) => setType(value as TransactionType)}
            >
              <SelectTrigger id="tx-type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="expense">{ui.expense}</SelectItem>
                <SelectItem value="income">{ui.income}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="tx-currency">{ui.budgetCurrency}</Label>
            <Select
              value={currency}
              onValueChange={(value) => setCurrency(value as CurrencyCode)}
            >
              <SelectTrigger id="tx-currency">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CURRENCIES.map((item) => (
                  <SelectItem key={item} value={item}>
                    {item}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-2 sm:col-span-2">
            <Label htmlFor="tx-amount">{ui.amount}</Label>
            <Input
              id="tx-amount"
              type="number"
              min={0}
              step="any"
              value={amount}
              onChange={(event) => setAmount(Number(event.target.value))}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="tx-category">{ui.category}</Label>
            <Input
              id="tx-category"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              placeholder={ui.placeholderCategory}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="tx-description">{ui.descriptionField}</Label>
            <Input
              id="tx-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Airbnb Bangkok"
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="tx-date">{ui.transactionDate}</Label>
            <Input
              id="tx-date"
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
            />
          </div>

          <div className="grid gap-2 sm:col-span-2">
            <Label htmlFor="tx-note">{ui.notes}</Label>
            <Input
              id="tx-note"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder={ui.placeholderNote}
            />
          </div>

          <div className="min-h-4 text-xs sm:col-span-2">
            {error && <p className="text-destructive">{error}</p>}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {ui.cancel}
          </Button>
          <Button onClick={handleSubmit}>{ui.save}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
