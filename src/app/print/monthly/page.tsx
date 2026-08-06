"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Printer } from "lucide-react";

import { createDataStore, type NomadState } from "@/lib/data-store";
import { getUsdRates, type UsdRateTable } from "@/lib/finance";
import { formatDate, formatMoney, formatTimezoneOffset } from "@/lib/format";
import { categoryLabel, messages } from "@/lib/i18n";
import { buildIncomeInvoices } from "@/lib/invoice";
import { buildMonthReport } from "@/lib/report";
import { todayInTimezone } from "@/lib/stay-utils";

export default function MonthlyPrintPage() {
  const [state, setState] = useState<NomadState | null>(null);
  const [rates, setRates] = useState<UsdRateTable | null>(null);
  const [month, setMonth] = useState("2026-08");

  useEffect(() => {
    let cancelled = false;
    const store = createDataStore();
    void store.getState().then(async (next) => {
      const query = new URLSearchParams(window.location.search).get("month");
      if (!cancelled) {
        setState(next);
        if (query) setMonth(query);
        const nextRates = await getUsdRates();
        if (!cancelled) setRates(nextRates);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!state || !rates) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/40">
        <Printer className="size-8 animate-pulse text-muted-foreground" />
      </div>
    );
  }

  const language = state.settings.language;
  const ui = messages(language);
  const report = buildMonthReport(
    state.transactions,
    month,
    state.settings.defaultCurrency,
    rates,
  );
  const invoices = buildIncomeInvoices(
    state.transactions,
    state.stays,
    month,
  );
  const now = new Date();

  return (
    <div className="min-h-screen bg-muted/40 print:bg-white">
      <div className="mx-auto w-full max-w-3xl px-4 py-8 print:max-w-none print:p-0">
        <div className="print-hidden mb-4 flex items-center justify-between">
          <Link
            href="/"
            className="text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            {ui.backToDashboard}
          </Link>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-md bg-foreground px-3 py-2 text-sm font-medium text-background"
          >
            <Printer className="size-4" />
            {ui.printPdf}
          </button>
        </div>

        <div className="rounded-md border border-border bg-white p-6 shadow-sm print:rounded-none print:border-0 print:p-0 print:shadow-none">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-4">
            <div>
              <p className="text-lg font-semibold">Nomad OS</p>
              <p className="mt-0.5 text-sm text-muted-foreground">
                {ui.monthlyReportTitle} · {month}
              </p>
            </div>
            <div className="text-right text-xs text-muted-foreground">
              <p>
                {ui.preparedOn} ·{" "}
                {formatDate(todayInTimezone(state.settings.displayTimezone), language)}
              </p>
              <p className="mt-1">
                {formatTimezoneOffset(state.settings.displayTimezone)}
              </p>
            </div>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <div className="rounded-md border border-emerald-200 bg-emerald-50/60 p-3">
              <p className="text-xs text-emerald-800">{ui.income}</p>
              <p className="mt-1 text-sm font-semibold text-emerald-900">
                {formatMoney(report.income, state.settings.defaultCurrency, language)}
              </p>
            </div>
            <div className="rounded-md border border-neutral-200 bg-muted/50 p-3">
              <p className="text-xs text-muted-foreground">{ui.expense}</p>
              <p className="mt-1 text-sm font-semibold">
                {formatMoney(report.expense, state.settings.defaultCurrency, language)}
              </p>
            </div>
            <div className="rounded-md border border-sky-200 bg-sky-50/60 p-3">
              <p className="text-xs text-sky-800">{ui.net}</p>
              <p className="mt-1 text-sm font-semibold text-sky-900">
                {formatMoney(report.net, state.settings.defaultCurrency, language)}
              </p>
            </div>
          </div>

          <table className="mt-6 w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border text-xs text-muted-foreground">
                <th className="py-2 pr-3 font-medium">{ui.transactionDate}</th>
                <th className="py-2 pr-3 font-medium">{ui.transactionType}</th>
                <th className="py-2 pr-3 font-medium">{ui.category}</th>
                <th className="py-2 pr-3 font-medium">{ui.transactionStay}</th>
                <th className="py-2 text-right font-medium">{ui.amount}</th>
              </tr>
            </thead>
            <tbody>
              {state.transactions
                .filter((transaction) => transaction.date.startsWith(month))
                .sort((a, b) => a.date.localeCompare(b.date))
                .map((transaction) => {
                  const stay = state.stays.find(
                    (item) => item.id === transaction.stayId,
                  );
                  return (
                    <tr key={transaction.id} className="border-b border-border/70">
                      <td className="py-2 pr-3">{transaction.date}</td>
                      <td className="py-2 pr-3">
                        {transaction.type === "income" ? ui.income : ui.expense}
                      </td>
                      <td className="py-2 pr-3">
                        {transaction.category
                          ? categoryLabel(language, transaction.category)
                          : "—"}
                      </td>
                      <td className="py-2 pr-3">{stay?.city ?? "—"}</td>
                      <td className="py-2 text-right">
                        {formatMoney(
                          transaction.amount,
                          transaction.currency,
                          language,
                        )}
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>

          {invoices.length > 0 && (
            <div className="mt-8">
              <h2 className="text-sm font-semibold">{ui.invoiceDetails}</h2>
              <div className="mt-3 divide-y divide-border rounded-md border border-border">
                {invoices.map((invoice) => (
                  <div
                    key={invoice.number}
                    className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-sm"
                  >
                    <div>
                      <p className="font-medium">{invoice.number}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {invoice.date} · {invoice.stayCity} ·{" "}
                        {invoice.description === "Income"
                          ? ui.income
                          : invoice.description}
                      </p>
                    </div>
                    <p className="font-semibold">
                      {formatMoney(invoice.amount, invoice.currency, language)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <p className="mt-8 border-t border-border pt-3 text-xs text-muted-foreground">
            Nomad OS · {now.getFullYear()}-{String(now.getMonth() + 1).padStart(2, "0")}
          </p>
        </div>
      </div>
    </div>
  );
}
