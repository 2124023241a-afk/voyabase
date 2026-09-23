"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import {
  CheckCircle2,
  Download,
  ExternalLink,
  FileJson,
  Printer,
  ShieldAlert,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { useNomadData } from "@/hooks/use-nomad-data";
import { formatDate, formatMoney, formatTimezoneOffset } from "@/lib/format";
import { categoryLabel, type UiText } from "@/lib/i18n";
import {
  buildTaxPack,
  taxPackCsvFileName,
  taxPackJsonFileName,
  taxPackToCsv,
  taxPackToJson,
} from "@/lib/tax-pack";

function currentYear(): number {
  return new Date().getFullYear();
}

const CHECK_LABEL_KEYS: Record<string, keyof UiText> = {
  "missing-stay": "taxPackCheckMissingStay",
  "transaction-outside-stay": "taxPackCheckTransactionOutsideStay",
  "overlapping-stays": "taxPackCheckOverlappingStays",
  "invalid-stay-dates": "taxPackCheckInvalidStayDates",
  "non-positive-transaction": "taxPackCheckNonPositiveTransaction",
  "missing-visa-allowance": "taxPackCheckMissingVisaAllowance",
  "tax-rule-fallback": "taxPackCheckTaxRuleFallback",
  "year-in-progress": "taxPackCheckYearInProgress",
};

function checkLabel(id: string, ui: UiText): string {
  const key = CHECK_LABEL_KEYS[id];
  return key ? ui[key] : id;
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

  function downloadText(content: string, type: string, fileName: string) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = fileName;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  function handleDownloadCsv() {
    downloadText(
      taxPackToCsv(pack),
      "text/csv;charset=utf-8",
      taxPackCsvFileName(year),
    );
  }

  function handleDownloadJson() {
    downloadText(
      taxPackToJson(pack),
      "application/json;charset=utf-8",
      taxPackJsonFileName(year),
    );
  }

  function severityVariant(
    severity: (typeof pack.checks)[number]["severity"],
  ): "critical" | "warning" | "outline" {
    if (severity === "critical") return "critical";
    if (severity === "warning") return "warning";
    return "outline";
  }

  function severityLabel(
    severity: (typeof pack.checks)[number]["severity"],
  ): string {
    if (severity === "critical") return ui.taxPackSeverityCritical;
    if (severity === "warning") return ui.taxPackSeverityWarning;
    return ui.taxPackSeverityInfo;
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
              onClick={handleDownloadJson}
              className="inline-flex items-center gap-2 rounded-md border border-input bg-card px-3 py-2 text-sm font-medium"
            >
              <FileJson className="size-4" />
              {ui.taxPackDownloadJson}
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
            <h2 className="text-sm font-semibold">{ui.taxPackIntegrity}</h2>
            {pack.checks.length === 0 ? (
              <div className="mt-3 flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50/60 px-3 py-2 text-sm text-emerald-900">
                <CheckCircle2 className="size-4 shrink-0" />
                {ui.taxPackIntegrityClear}
              </div>
            ) : (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-border text-xs text-muted-foreground">
                      <th className="py-2 pr-3 font-medium">{ui.status}</th>
                      <th className="py-2 pr-3 font-medium">
                        {ui.taxPackIntegrity}
                      </th>
                      <th className="py-2 font-medium">
                        {ui.taxPackReferences}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {pack.checks.map((check) => (
                      <tr key={check.id} className="border-b border-border/70">
                        <td className="py-2 pr-3 align-top">
                          <Badge variant={severityVariant(check.severity)}>
                            {severityLabel(check.severity)}
                          </Badge>
                        </td>
                        <td className="py-2 pr-3 align-top">
                          <p className="font-medium">
                            {checkLabel(check.id, ui)}
                          </p>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {check.count}
                          </p>
                        </td>
                        <td className="max-w-md py-2 align-top text-xs text-muted-foreground">
                          <span className="break-all">
                            {check.refs.slice(0, 8).join(" · ")}
                            {check.refs.length > 8
                              ? ` +${check.refs.length - 8}`
                              : ""}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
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
            <h2 className="text-sm font-semibold">{ui.taxPackLedger}</h2>
            {pack.ledger.length === 0 ? (
              <p className="mt-2 text-sm text-muted-foreground">
                {ui.noTransactions}
              </p>
            ) : (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[720px] border-collapse text-left text-sm print:min-w-0">
                  <thead>
                    <tr className="border-b border-border text-xs text-muted-foreground">
                      <th className="py-2 pr-3 font-medium">
                        {ui.transactionDate}
                      </th>
                      <th className="py-2 pr-3 font-medium">
                        {ui.descriptionField}
                      </th>
                      <th className="py-2 pr-3 font-medium">
                        {ui.taxPackLinkedStay}
                      </th>
                      <th className="py-2 pr-3 font-medium">{ui.amount}</th>
                      <th className="py-2 font-medium">{ui.importBank}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pack.ledger.map((entry) => (
                      <tr key={entry.id} className="border-b border-border/70">
                        <td className="py-2 pr-3 align-top tabular-nums">
                          {entry.date}
                        </td>
                        <td className="py-2 pr-3 align-top">
                          <div className="flex items-start gap-2">
                            <Badge
                              variant={
                                entry.type === "income" ? "active" : "outline"
                              }
                            >
                              {entry.type === "income"
                                ? ui.income
                                : ui.expense}
                            </Badge>
                            <div>
                              <p>{entry.description}</p>
                              <p className="mt-0.5 text-xs text-muted-foreground">
                                {categoryLabel(language, entry.category)}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-2 pr-3 align-top">
                          <p>
                            {entry.city
                              ? `${entry.city}, ${entry.country}`
                              : "-"}
                          </p>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {entry.stayId}
                          </p>
                        </td>
                        <td className="py-2 pr-3 align-top tabular-nums">
                          <p>
                            {formatMoney(
                              entry.amount,
                              entry.currency,
                              language,
                            )}
                          </p>
                          {entry.originalCurrency !== entry.currency && (
                            <p className="mt-0.5 text-xs text-muted-foreground">
                              {ui.taxPackOriginalAmount}{" "}
                              {formatMoney(
                                entry.originalAmount,
                                entry.originalCurrency,
                                language,
                              )}
                            </p>
                          )}
                        </td>
                        <td className="py-2 align-top text-xs text-muted-foreground">
                          {entry.source}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="mt-8">
            <h2 className="text-sm font-semibold">{ui.taxPackEvidence}</h2>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[760px] border-collapse text-left text-sm print:min-w-0">
                <thead>
                  <tr className="border-b border-border text-xs text-muted-foreground">
                    <th className="py-2 pr-3 font-medium">{ui.city}</th>
                    <th className="py-2 pr-3 font-medium">{ui.period}</th>
                    <th className="py-2 pr-3 font-medium">{ui.visa}</th>
                    <th className="py-2 pr-3 font-medium">
                      {ui.taxPackAllowance}
                    </th>
                    <th className="py-2 pr-3 font-medium">
                      {ui.taxPackDaysInYear}
                    </th>
                    <th className="py-2 pr-3 font-medium">
                      {ui.taxPackVisaRules}
                    </th>
                    <th className="py-2 font-medium">{ui.taxPackTaxRules}</th>
                  </tr>
                </thead>
                <tbody>
                  {pack.evidence.map((entry) => (
                    <tr key={entry.id} className="border-b border-border/70">
                      <td className="py-2 pr-3 align-top">
                        {entry.city}, {entry.country}
                      </td>
                      <td className="py-2 pr-3 align-top tabular-nums">
                        {entry.startDate} - {entry.endDate}
                      </td>
                      <td className="py-2 pr-3 align-top">
                        {entry.visaType}
                      </td>
                      <td className="py-2 pr-3 align-top tabular-nums">
                        {entry.allowanceDays ?? "-"}
                      </td>
                      <td className="py-2 pr-3 align-top tabular-nums">
                        {entry.daysInYear}
                      </td>
                      <td className="py-2 pr-3 align-top">
                        {entry.visaRuleSource ? (
                          <a
                            href={entry.visaRuleSource}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 underline decoration-border underline-offset-2"
                          >
                            {ui.taxPackSource}
                            <ExternalLink className="size-3" />
                          </a>
                        ) : (
                          "-"
                        )}
                        {entry.visaRuleVerified && (
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {entry.visaRuleVerified}
                          </p>
                        )}
                      </td>
                      <td className="py-2 align-top">
                        {entry.taxRuleSource ? (
                          <a
                            href={entry.taxRuleSource}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 underline decoration-border underline-offset-2"
                          >
                            {ui.taxPackSource}
                            <ExternalLink className="size-3" />
                          </a>
                        ) : (
                          "-"
                        )}
                        {entry.taxRuleVerified && (
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {entry.taxRuleVerified}
                          </p>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="mt-8">
            <h2 className="text-sm font-semibold">{ui.taxPackRules}</h2>
            <div className="mt-3 grid gap-4 border-y border-border py-3 sm:grid-cols-3">
              <div>
                <p className="text-xs text-muted-foreground">
                  {ui.taxPackVisaRules}
                </p>
                <p className="mt-1 text-sm font-medium">
                  {ui.taxPackRuleVersion} {pack.rules.visaVersion}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {ui.taxPackRuleUpdated} {pack.rules.visaUpdatedAt}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">
                  {ui.taxPackTaxRules}
                </p>
                <p className="mt-1 text-sm font-medium">
                  {ui.taxPackRuleVersion} {pack.rules.taxVersion}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {ui.taxPackRuleUpdated} {pack.rules.taxUpdatedAt}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">
                  {ui.taxPackPassport}
                </p>
                <p className="mt-1 text-sm font-medium">
                  {pack.rules.nationality ?? ui.taxPackNotSet}
                </p>
              </div>
            </div>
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
