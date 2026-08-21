"use client";

import { useRef, useState } from "react";
import { FileUp, Upload } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  filterNewImports,
  parseTransactionsCsv,
  transactionImportKey,
  type CsvTransactionRow,
} from "@/lib/csv-import";
import { BANK_TEMPLATES } from "@/lib/bank-templates";
import { formatDate, formatMoney } from "@/lib/format";
import { messages } from "@/lib/i18n";
import { remainingTransactionQuota } from "@/lib/plan-limits";
import type { Plan } from "@/lib/plan";
import { createId } from "@/lib/utils";
import { cn } from "@/lib/utils";
import type {
  Language,
  Stay,
  Transaction,
} from "@/lib/types";

const IMPORT_CATEGORIES = [
  "Accommodation",
  "Food",
  "Transport",
  "Flights",
  "Coworking",
  "Insurance",
  "Income",
  "Other",
];

interface ImportTransactionsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  stays: Stay[];
  existing: Transaction[];
  defaultStayId: string | null;
  language: Language;
  onImport: (transactions: Transaction[]) => void;
  plan?: Plan;
}

function readFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(reader.error);
    reader.readAsText(file);
  });
}

export function ImportTransactionsDialog({
  open,
  onOpenChange,
  stays,
  existing,
  defaultStayId,
  language,
  onImport,
  plan = "free",
}: ImportTransactionsDialogProps) {
  const ui = messages(language);
  const inputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState("");
  const [rawText, setRawText] = useState("");
  const [bankId, setBankId] = useState("auto");
  const [rows, setRows] = useState<CsvTransactionRow[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [stayId, setStayId] = useState(defaultStayId ?? stays[0]?.id ?? "");
  const [importedCount, setImportedCount] = useState<number | null>(null);
  const [categoryEdits, setCategoryEdits] = useState<Record<string, string>>(
    {},
  );

  async function handleFile(file: File | undefined) {
    if (!file) return;
    const text = await readFile(file);
    setRawText(text);
    setFileName(file.name);
    const result = parseTransactionsCsv(text, bankId);
    setRows(result.transactions);
    setErrors(result.errors);
    setImportedCount(null);
    setCategoryEdits({});
  }

  function handleBankChange(next: string) {
    setBankId(next);
    if (!rawText) return;
    const result = parseTransactionsCsv(rawText, next);
    setRows(result.transactions);
    setErrors(result.errors);
    setImportedCount(null);
    setCategoryEdits({});
  }

  function categoryOf(row: CsvTransactionRow): string {
    const key = transactionImportKey(row);
    return categoryEdits[key] ?? row.category ?? "";
  }

  const freshRows = filterNewImports(rows, existing);
  const remaining = remainingTransactionQuota(existing, plan);
  const importableRows =
    remaining === Infinity
      ? freshRows
      : freshRows.slice(0, remaining);
  const preview = importableRows.slice(0, 8);

  function handleImport() {
    if (!stayId || importableRows.length === 0) return;
    const transactions: Transaction[] = importableRows.map((row) => ({
      id: createId("tx"),
      stayId,
      type: row.type,
      amount: row.amount,
      currency: row.currency,
      category: categoryOf(row).trim() || row.category,
      date: row.date,
      note: row.note,
      description: row.description,
      source: "csv",
      importKey: transactionImportKey(row),
    }));
    onImport(transactions);
    setImportedCount(transactions.length);
    setRows([]);
    setFileName("");
    setCategoryEdits({});
    if (inputRef.current) inputRef.current.value = "";
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{ui.importTransactions}</DialogTitle>
          <DialogDescription>{ui.importCsvHint}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid gap-2">
            <Label htmlFor="import-bank">{ui.importBank}</Label>
            <Select value={bankId} onValueChange={handleBankChange}>
              <SelectTrigger id="import-bank">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {BANK_TEMPLATES.map((bank) => (
                  <SelectItem key={bank.id} value={bank.id}>
                    {bank.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              {
                BANK_TEMPLATES.find((bank) => bank.id === bankId)
                  ?.description
              }
            </p>
          </div>

          <input
            ref={inputRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(event) => void handleFile(event.target.files?.[0])}
          />
          <Button
            variant="outline"
            className="w-full"
            onClick={() => inputRef.current?.click()}
          >
            <FileUp className="size-4" />
            {fileName || ui.chooseFile}
          </Button>

          {rows.length > 0 && (
            <div className="grid gap-2">
              <Label htmlFor="import-stay">{ui.importTargetStay}</Label>
              <Select value={stayId} onValueChange={setStayId}>
                <SelectTrigger id="import-stay">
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
          )}

          {errors.length > 0 && (
            <div className="rounded-md border border-amber-200 bg-amber-50/60 px-3 py-2">
              <p className="text-xs font-medium text-amber-800">
                {ui.importErrors} ({errors.length})
              </p>
              <p className="mt-1 line-clamp-2 text-xs text-amber-700">
                {errors.slice(0, 3).join(" · ")}
              </p>
            </div>
          )}

          {importableRows.length > 0 && (
            <div>
              <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                <span>
                  {ui.importRows}: {importableRows.length}
                </span>
                <span>{ui.importDuplicateHint}</span>
              </div>
              <div className="mt-2 divide-y divide-border rounded-md border border-border">
                {preview.map((row, index) => (
                  <div
                    key={`${row.date}-${index}`}
                    className="grid gap-2 px-3 py-2 text-sm sm:grid-cols-[minmax(0,1fr)_96px_auto] sm:items-center"
                  >
                    <div className="min-w-0">
                      <p className="truncate">{row.description || "-"}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {formatDate(row.date, language)}
                      </p>
                    </div>
                    <div className="min-w-0">
                      <Input
                        value={categoryOf(row)}
                        onChange={(event) =>
                          setCategoryEdits((current) => ({
                            ...current,
                            [transactionImportKey(row)]:
                              event.target.value,
                          }))
                        }
                        list="import-categories"
                        aria-label={`${ui.category} ${index + 1}`}
                        className="h-8 text-xs"
                      />
                      <datalist id="import-categories">
                        {IMPORT_CATEGORIES.map((item) => (
                          <option key={item} value={item} />
                        ))}
                      </datalist>
                    </div>
                    <div className="flex items-center gap-2 justify-end">
                      <Badge
                        variant={row.type === "income" ? "active" : "ended"}
                      >
                        {row.type === "income" ? ui.income : ui.expense}
                      </Badge>
                      <span
                        className={cn(
                          "font-medium tabular-nums",
                          row.type === "income" && "text-emerald-700",
                        )}
                      >
                        {formatMoney(row.amount, row.currency, language)}
                      </span>
                    </div>
                  </div>
                ))}
                {importableRows.length > preview.length && (
                  <p className="px-3 py-2 text-xs text-muted-foreground">
                    +{importableRows.length - preview.length}
                  </p>
                )}
              </div>
            </div>
          )}

          {importedCount != null && (
            <p className="text-sm font-medium text-emerald-700">
              {ui.importSuccess}: {importedCount}
            </p>
          )}

          {freshRows.length > importableRows.length && (
            <p className="text-xs text-destructive">
              {ui.planLimitTransactions}
            </p>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {ui.cancel}
          </Button>
          <Button
            disabled={!stayId || importableRows.length === 0}
            onClick={handleImport}
          >
            <Upload className="size-4" />
            {ui.importNow} ({importableRows.length})
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
