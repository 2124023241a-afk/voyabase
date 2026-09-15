"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Download, Printer, ShieldAlert } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { useNomadData } from "@/hooks/use-nomad-data";
import { formatDate, formatMoney, formatTimezoneOffset } from "@/lib/format";
import { categoryLabel } from "@/lib/i18n";
import {
  buildTaxPack,
  taxPackCsvFileName,
  taxPackToCsv,
} from "@/lib/tax-pack";

function currentYear(): number {
  return new Date().getFullYear();
}

function TaxPackView() {
  const { state, usdRates, language, ui, today } = useNomadData();
  const searchParams = useSearchParams();
  const yearParam = Number(searchParams.get("year"));
  const year =
    Number.isFinite(yearParam) && yearParam > 2000 && yearParam < 2100
      ? yearParam
      : currentYear();

  if (!state || !usdRates) {
    return <PrintLoading />;
  }

  const pack = buildTaxPack({
    stays: state.stays,
    transactions: state.transactions,
    year,
    currency: state.settings.defaultCurrency,
    rates: usdRates,
    nationality: state.settings.nationality,
  });

  function handleDownloadCsv() {
    const blob = new Blob([taxPackToCsv(pack)], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = taxPackCsvFileName(year);
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="min-h-screen bg-muted/40 print:bg-white">
      <div className="mx-auto w-full max-w-3xl px-4 py-8 print:max-w-none print:p-0">
        <div className="print-hidden mb-4 flex flex-wrap items-center justify-between gap-2">
          <Link
            href="/calendar"
            className="text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            {ui.backToDashboard}
          </Link>
          <div className="flex items-center gap-2">
            <Link
              href={`/print/tax-pack?year=${year - 1}`}
              className="rounded-md border border-input bg-card px-3 py-2 text-sm font-medium"
            >
              {year - 1}
            </Link>
            <Link
              href={`/print/tax-pack?year=${year + 1}`}
              className="rounded-md border border-input bg-card px-3 py-2 text-sm font-medium"
            >
              {year + 1}
            </Link>
            <button
              onClick={handleDownloadCsv}
              className="inline-flex items-center gap-2 rounded-md border border-input bg-card px-3 py-2 text-sm font-medium"
            >
              <Download className="size-4" />
              {ui.taxPackDownloadCsv}
            </button>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-md bg-foreground px-3 py-2 text-sm font-medium text-background"
            >
              <Printer className="size-4" />
              {ui.printPdf}
            </button>
          </div>
        </div>

        <div className="rounded-md border border-border bg-white p-6 shadow-sm print:rounded-none print:border-0 print:p-0 print:shadow-none">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-4">
            <div>
              <p className="text-lg font-semibold">Voyabase</p>
              <p className="mt-0.5 text-sm text-muted-foreground">
                {ui.taxPackTitle} · {year}
              </p>
            </div>
            <div className="text-right text-xs text-muted-foreground">
              <p>
                {ui.preparedOn} · {formatDate(today, language)}
              </p>
              <p className="mt-1">
                {formatTimezoneOffset(state.settings.displayTimezone)}
              </p>
            </div>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-4">
            <div className="rounded-md border border-border bg-muted/40 p-3">
              <p className="text-xs text-muted-foreground">
                {ui.taxPackDaysTracked}
              </p>
              <p className="mt-1 text-sm font-semibold tabular-nums">
                {pack.totalDays} {ui.days}
              </p>
            </div>
            <div className="rounded-md border border-emerald-200 bg-emerald-50/60 p-3">
              <p className="text-xs text-emerald-800">{ui.income}</p>
              <p className="mt-1 text-sm font-semibold text-emerald-900">
                {formatMoney(pack.finance.income, pack.finance.currency, language)}
              </p>
            </div>
            <div className="rounded-md border border-neutral-200 bg-muted/50 p-3">
              <p className="text-xs text-muted-foreground">{ui.expense}</p>
              <p className="mt-1 text-sm font-semibold">
                {formatMoney(pack.finance.expense, pack.finance.currency, language)}
              </p>
            </div>
            <div className="rounded-md border border-sky-200 bg-sky-50/60 p-3">
              <p className="text-xs text-sky-800">{ui.net}</p>
              <p className="mt-1 text-sm font-semibold text-sky-900">
                {formatMoney(pack.finance.net, pack.finance.currency, language)}
              </p>
            </div>
          </div>

          <div className="mt-8">
            <h2 className="text-sm font-semibold">
              {ui.taxPackDaysByCountry}
            </h2>
            {pack.countries.length === 0 ? (
              <p className="mt-2 text-sm text-muted-foreground">
                {ui.noStays}
              </p>
            ) : (
              <table className="mt-3 w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs text-muted-foreground">
                    <th className="py-2 pr-3 font-medium">{ui.toolCountry}</th>
                    <th className="py-2 pr-3 font-medium">{ui.days}</th>
                    <th className="py-2 pr-3 font-medium">
                      {ui.toolThreshold}
                    </th>
                    <th className="py-2 pr-3 font-medium">%</th>
                    <th className="py-2 font-medium">{ui.status}</th>
                  </tr>
                </thead>
                <tbody>
                  {pack.countries.map((country) => (
                    <tr
                      key={country.countryCode}
                      className="border-b border-border/70"
                    >
                      <td className="py-2 pr-3">
                        {country.countryName} · {country.countryCode}
                      </td>
                      <td className="py-2 pr-3 tabular-nums">
                        {country.days}
                      </td>
                      <td className="py-2 pr-3 tabular-nums">
                        {country.thresholdDays}
                      </td>
                      <td className="py-2 pr-3 tabular-nums">
                        {Math.round(country.thresholdPercent)}%
                      </td>
                      <td className="py-2">
                        <Badge
                          variant={country.crossed ? "critical" : "active"}
                        >
                          {country.crossed ? ui.residencyStateRisk : ui.residencyStateClear}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <div className="mt-8">
            <h2 className="text-sm font-semibold">
              {ui.taxPackVisaHistory}
            </h2>
            <table className="mt-3 w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs text-muted-foreground">
                  <th className="py-2 pr-3 font-medium">{ui.city}</th>
                  <th className="py-2 pr-3 font-medium">{ui.period}</th>
                  <th className="py-2 pr-3 font-medium">{ui.visa}</th>
                  <th className="py-2 pr-3 font-medium">
                    {ui.taxPackAllowance}
                  </th>
                  <th className="py-2 font-medium">{ui.taxPackDaysInYear}</th>
                </tr>
              </thead>
              <tbody>
                {pack.visaEntries.map((entry) => (
                  <tr key={entry.id} className="border-b border-border/70">
                    <td className="py-2 pr-3">
                      {entry.city}, {entry.country}
                    </td>
                    <td className="py-2 pr-3 tabular-nums">
                      {entry.startDate} – {entry.endDate}
                    </td>
                    <td className="py-2 pr-3">{entry.visaType}</td>
                    <td className="py-2 pr-3 tabular-nums">
                      {entry.allowanceDays ?? "-"}
                    </td>
                    <td className="py-2 tabular-nums">{entry.daysInYear}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {pack.finance.byCategory.length > 0 && (
            <div className="mt-8">
              <h2 className="text-sm font-semibold">
                {ui.taxPackSpendingByCategory}
              </h2>
              <table className="mt-3 w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs text-muted-foreground">
                    <th className="py-2 pr-3 font-medium">{ui.category}</th>
                    <th className="py-2 pr-3 font-medium">{ui.amount}</th>
                    <th className="py-2 font-medium">{ui.transactions}</th>
                  </tr>
                </thead>
                <tbody>
                  {pack.finance.byCategory.map((item) => (
                    <tr
                      key={item.category}
                      className="border-b border-border/70"
                    >
                      <td className="py-2 pr-3">
                        {categoryLabel(language, item.category)}
                      </td>
                      <td className="py-2 pr-3 tabular-nums">
                        {formatMoney(
                          item.amount,
                          pack.finance.currency,
                          language,
                        )}
                      </td>
                      <td className="py-2 tabular-nums">{item.count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <p className="mt-8 flex items-start gap-1.5 border-t border-border pt-3 text-xs text-muted-foreground">
            <ShieldAlert className="mt-0.5 size-3.5 shrink-0" />
            {ui.taxPackDisclaimer}
          </p>
        </div>
      </div>
    </div>
  );
}

function PrintLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40">
      <Printer className="size-8 animate-pulse text-muted-foreground" />
    </div>
  );
}

export default function TaxPackPrintPage() {
  return (
    <Suspense fallback={<PrintLoading />}>
      <TaxPackView />
    </Suspense>
  );
}