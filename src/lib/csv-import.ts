import { CURRENCIES } from "./finance";
import { categorizeDescription } from "./category-rules";
import { bankTemplate, resolveColumnsForTemplate } from "./bank-templates";
import type { CurrencyCode, Transaction, TransactionType } from "./types";

export interface CsvTransactionRow {
  date: string;
  description: string;
  amount: number;
  currency: CurrencyCode;
  type: TransactionType;
  category: string;
  note: string;
}

export interface CsvParseResult {
  transactions: CsvTransactionRow[];
  errors: string[];
}

const HEADER_ALIASES: Record<string, string[]> = {
  date: ["date", "transaction date", "started date", "completed date", "booking date", "日付", "日期"],
  description: ["description", "details", "payee", "merchant", "narrative", "説明", "描述"],
  amount: ["amount", "value", "transaction amount", "金額", "金额"],
  currency: ["currency", "ccy", "currency code", "通貨", "币种"],
  type: ["type", "direction", "transaction type", "種別", "类型"],
  category: ["category", "カテゴリ", "分类"],
  note: ["note", "notes", "memo", "メモ", "备注"],
};

export function parseCsvRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (inQuotes) {
      if (char === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        cell += char;
      }
      continue;
    }

    if (char === '"') {
      inQuotes = true;
    } else if (char === ",") {
      row.push(cell);
      cell = "";
    } else if (char === "\n") {
      row.push(cell);
      if (row.some((value) => value.trim() !== "")) rows.push(row);
      row = [];
      cell = "";
    } else if (char !== "\r") {
      cell += char;
    }
  }

  row.push(cell);
  if (row.some((value) => value.trim() !== "")) rows.push(row);
  return rows;
}

function normalizeHeader(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

function resolveColumns(
  headers: string[],
  bankId: string,
): Record<string, number> {
  const template = bankTemplate(bankId);
  if (template) {
    const resolved = resolveColumnsForTemplate(headers, template);
    if (resolved.date != null && resolved.amount != null) return resolved;
  }

  const columns: Record<string, number> = {};
  headers.forEach((header, index) => {
    const normalized = normalizeHeader(header);
    for (const [field, aliases] of Object.entries(HEADER_ALIASES)) {
      if (aliases.includes(normalized)) {
        columns[field] = index;
        break;
      }
    }
  });
  return columns;
}

function normalizeDate(
  value: string,
  format: "us" | "eu" = "eu",
): string | null {
  const raw = value.trim();
  const iso = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;

  const slash = raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (slash) {
    const [, first, second, year] = slash;
    let month = second;
    let day = first;
    if (format === "us") {
      month = first;
      day = second;
    } else if (Number(first) > 12) {
      month = second;
      day = first;
    } else if (Number(second) > 12) {
      month = first;
      day = second;
    }
    return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
  }
  return null;
}

function parseAmount(value: string): number | null {
  let raw = value.trim().replace(/[,\s]/g, "");
  const negative =
    raw.startsWith("(") && raw.endsWith(")") || raw.startsWith("-");
  raw = raw.replace(/[()]/g, "").replace(/[^\d.]/g, "");
  if (!raw) return null;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) return null;
  return negative ? -parsed : parsed;
}

function detectType(value: string, amount: number): TransactionType {
  const normalized = value.trim().toLowerCase();
  if (
    ["income", "credit", "in", "deposit", "収入", "收入"].includes(normalized)
  ) {
    return "income";
  }
  if (
    ["expense", "debit", "out", "withdrawal", "支出", "支出"].includes(
      normalized,
    )
  ) {
    return "expense";
  }
  return amount >= 0 ? "income" : "expense";
}

export function parseTransactionsCsv(
  text: string,
  bankId = "auto",
): CsvParseResult {
  const rows = parseCsvRows(text);
  if (rows.length < 2) {
    return { transactions: [], errors: ["CSV has no data rows"] };
  }

  const columns = resolveColumns(rows[0], bankId);
  const required = ["date", "amount"];
  const missing = required.filter((field) => columns[field] == null);
  if (missing.length > 0) {
    return {
      transactions: [],
      errors: [`Missing columns: ${missing.join(", ")}`],
    };
  }

  const transactions: CsvTransactionRow[] = [];
  const errors: string[] = [];

  rows.slice(1).forEach((row, index) => {
    const line = index + 2;
    const date = columns.date != null ? row[columns.date] : "";
    const amountValue = columns.amount != null ? row[columns.amount] : "";
    const dateFormat = bankTemplate(bankId)?.dateFormat ?? "eu";
    const normalizedDate = normalizeDate(date, dateFormat);
    const amount = parseAmount(amountValue);

    if (!normalizedDate) {
      errors.push(`Line ${line}: invalid date "${date}"`);
      return;
    }
    if (amount == null) {
      errors.push(`Line ${line}: invalid amount "${amountValue}"`);
      return;
    }

    let currency = columns.currency != null ? row[columns.currency] : "";
    currency = currency.trim().toUpperCase();
    if (!CURRENCIES.includes(currency as CurrencyCode)) {
      currency = "USD";
    }

    const typeValue = columns.type != null ? row[columns.type] : "";
    const type = detectType(typeValue, amount);
    const description = columns.description != null ? row[columns.description] : "";
    const categoryValue = columns.category != null ? row[columns.category] : "";
    const note = columns.note != null ? row[columns.note] : "";

    transactions.push({
      date: normalizedDate,
      description: description.trim(),
      amount: Math.abs(amount),
      currency: currency as CurrencyCode,
      type,
      category: categoryValue.trim() || categorizeDescription(description, type),
      note: note.trim(),
    });
  });

  return { transactions, errors };
}

export function transactionImportKey(row: CsvTransactionRow): string {
  return [
    row.date,
    row.amount.toFixed(2),
    row.currency,
    row.description.toLowerCase().trim(),
  ].join("|");
}

export function filterNewImports(
  rows: CsvTransactionRow[],
  existing: Transaction[],
): CsvTransactionRow[] {
  const existingKeys = new Set(
    existing
      .filter((transaction) => transaction.importKey)
      .map((transaction) => transaction.importKey),
  );
  const seen = new Set<string>();
  return rows.filter((row) => {
    const key = transactionImportKey(row);
    if (existingKeys.has(key) || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
