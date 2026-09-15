"use client";

import { useState } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { messages, visaTypeLabel } from "@/lib/i18n";
import { CURRENCIES } from "@/lib/finance";
import { FREE_STAY_LIMIT } from "@/lib/plan-limits";
import type { Plan } from "@/lib/plan";
import { todayInTimezone } from "@/lib/stay-utils";
import { calculateVisaDaysLeft } from "@/lib/visa";
import { createId } from "@/lib/utils";
import type {
  CurrencyCode,
  Nationality,
  Language,
  Stay,
  VisaType,
} from "@/lib/types";

const VISA_TYPES: VisaType[] = [
  "visa-free",
  "tourist",
  "digital-nomad",
  "work",
  "e-visa",
  "other",
];

function emptyStay(): Stay {
  return {
    id: "",
    city: "",
    country: "",
    countryCode: "",
    startDate: "",
    endDate: "",
    visaType: "tourist",
    visaDaysLeft: 30,
    budgetCurrency: "USD",
    budgetAmount: 0,
    notes: "",
  };
}

interface StayFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialStay: Stay | null;
  onSave: (stay: Stay) => void;
  language: Language;
  displayTimezone: string;
  plan?: Plan;
  existingStays?: number;
  nationality?: Nationality;
}

export function StayFormDialog({
  open,
  onOpenChange,
  initialStay,
  onSave,
  language,
  displayTimezone,
  plan = "free",
  existingStays = 0,
  nationality,
}: StayFormDialogProps) {
  const ui = messages(language);
  const [form, setForm] = useState<Stay>(() =>
    initialStay ? { ...initialStay } : emptyStay(),
  );
  const [errors, setErrors] = useState<Record<string, string>>({});

  function update<K extends keyof Stay>(key: K, value: Stay[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function handleSubmit() {
    if (!initialStay && plan === "free" && existingStays >= FREE_STAY_LIMIT) {
      setErrors({ city: ui.planLimitStays });
      return;
    }
    const nextErrors: Record<string, string> = {};
    if (!form.city.trim()) nextErrors.city = ui.required;
    if (!form.country.trim()) nextErrors.country = ui.required;
    if (!/^[A-Za-z]{2}$/.test(form.countryCode)) {
      nextErrors.countryCode = ui.invalidCountryCode;
    }
    if (!form.startDate || !form.endDate) {
      nextErrors.endDate = ui.required;
    } else if (form.endDate < form.startDate) {
      nextErrors.endDate = ui.invalidDates;
    }
    if (!Number.isFinite(form.budgetAmount) || form.budgetAmount < 0) {
      nextErrors.budgetAmount = ui.invalidBudgetAmount;
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const nextStay: Stay = {
      ...form,
      id: form.id || createId("stay"),
      city: form.city.trim(),
      country: form.country.trim(),
      countryCode: form.countryCode.toUpperCase(),
      notes: form.notes.trim(),
    };
    const fallbackVisaDays = initialStay ? initialStay.visaDaysLeft : 30;
    onSave({
      ...nextStay,
      visaDaysLeft:
        calculateVisaDaysLeft(
          nextStay,
          todayInTimezone(displayTimezone),
          nationality,
        ) ??
        fallbackVisaDays,
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {initialStay ? ui.editStay : ui.newStay}
          </DialogTitle>
          <DialogDescription>{ui.stayDialogHint}</DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-2">
            <Label htmlFor="stay-city">{ui.city}</Label>
            <Input
              id="stay-city"
              value={form.city}
              onChange={(event) => update("city", event.target.value)}
              placeholder={ui.placeholderCity}
            />
            <div className="min-h-4 text-xs">
              {errors.city && (
                <p className="text-destructive">{errors.city}</p>
              )}
            </div>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="stay-country">{ui.country}</Label>
            <Input
              id="stay-country"
              value={form.country}
              onChange={(event) => update("country", event.target.value)}
              placeholder={ui.placeholderCountry}
            />
            <div className="min-h-4 text-xs">
              {errors.country && (
                <p className="text-destructive">{errors.country}</p>
              )}
            </div>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="stay-country-code">{ui.countryCode}</Label>
            <Input
              id="stay-country-code"
              value={form.countryCode}
              onChange={(event) =>
                update(
                  "countryCode",
                  event.target.value.toUpperCase().slice(0, 2),
                )
              }
              placeholder={ui.placeholderCountryCode}
              maxLength={2}
              className="uppercase"
            />
            <div className="min-h-4 text-xs">
              {errors.countryCode && (
                <p className="text-destructive">{errors.countryCode}</p>
              )}
            </div>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="stay-visa-type">{ui.visaType}</Label>
            <Select
              value={form.visaType}
              onValueChange={(value) => update("visaType", value as VisaType)}
            >
              <SelectTrigger id="stay-visa-type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {VISA_TYPES.map((type) => (
                  <SelectItem key={type} value={type}>
                    {visaTypeLabel(language, type)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="stay-start">{ui.startDate}</Label>
            <Input
              id="stay-start"
              type="date"
              value={form.startDate}
              onChange={(event) => update("startDate", event.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="stay-end">{ui.endDate}</Label>
            <Input
              id="stay-end"
              type="date"
              value={form.endDate}
              onChange={(event) => update("endDate", event.target.value)}
            />
            <div className="min-h-4 text-xs">
              {errors.endDate && (
                <p className="text-destructive">{errors.endDate}</p>
              )}
            </div>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="stay-budget-currency">{ui.budgetCurrency}</Label>
            <Select
              value={form.budgetCurrency}
              onValueChange={(value) =>
                update("budgetCurrency", value as CurrencyCode)
              }
            >
              <SelectTrigger id="stay-budget-currency">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CURRENCIES.map((currency) => (
                  <SelectItem key={currency} value={currency}>
                    {currency}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-2 sm:col-span-2">
            <Label htmlFor="stay-budget-amount">{ui.budgetAmount}</Label>
            <Input
              id="stay-budget-amount"
              type="number"
              min={0}
              step="any"
              value={form.budgetAmount}
              onChange={(event) =>
                update("budgetAmount", Number(event.target.value))
              }
            />
            <div className="min-h-4 text-xs">
              {errors.budgetAmount && (
                <p className="text-destructive">{errors.budgetAmount}</p>
              )}
            </div>
          </div>

          <div className="grid gap-2 sm:col-span-2">
            <Label htmlFor="stay-notes">{ui.notes}</Label>
            <Textarea
              id="stay-notes"
              value={form.notes}
              onChange={(event) => update("notes", event.target.value)}
              placeholder={ui.placeholderNotes}
            />
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            {ui.cancel}
          </Button>
          <Button onClick={handleSubmit}>{ui.save}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
