"use client";

import Link from "next/link";
import {
  CalendarClock,
  Download,
  Landmark,
  ScrollText,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/format";
import { messages } from "@/lib/i18n";
import { buildIcs, icsFileName, type IcsEventInput } from "@/lib/ics";
import { countryName } from "@/lib/localize";
import {
  buildComplianceCalendar,
  type CalendarEventKind,
  type ComplianceCalendarItem,
  urgencyFor,
} from "@/lib/compliance-calendar";
import { cn } from "@/lib/utils";
import type { Language, Nationality, Region, Stay } from "@/lib/types";

const KIND_META: Record<
  CalendarEventKind,
  { icon: typeof Landmark; tone: string }
> = {
  visa: { icon: ScrollText, tone: "text-amber-600" },
  tax: { icon: CalendarClock, tone: "text-red-600" },
  residency: { icon: Landmark, tone: "text-teal-700" },
};

export function ComplianceCalendar({
  stays,
  region,
  today,
  language,
  nationality,
}: {
  stays: Stay[];
  region: Region;
  today: string;
  language: Language;
  nationality?: Nationality;
}) {
  const ui = messages(language);
  const events = buildComplianceCalendar(stays, region, today, nationality);

  function eventHref(event: ComplianceCalendarItem): string {
    if (event.kind === "visa") return "/itinerary";
    if (event.kind === "residency") return "/";
    return "/calendar";
  }

  function eventTitle(event: ComplianceCalendarItem): string {
    const kindLabel =
      event.kind === "visa"
        ? ui.complianceVisaExpiry
        : event.kind === "tax"
          ? ui.complianceTaxDeadline
          : ui.complianceResidencyTrigger;
    const location =
      event.kind === "tax" && !event.countryCode
        ? event.countryName
        : countryName(event.countryCode, language);
    return `${kindLabel} · ${location}`;
  }

  function handleDownloadIcs() {
    const origin =
      typeof window !== "undefined" ? window.location.origin : "";
    const inputs: IcsEventInput[] = events.map((event) => ({
      id: event.id,
      date: event.date,
      title: eventTitle(event),
      description:
        event.windowStart && event.windowEnd
          ? `${formatDate(event.windowStart, language)} - ${formatDate(
              event.windowEnd,
              language,
            )}`
          : undefined,
      url: origin ? `${origin}${eventHref(event)}` : undefined,
    }));
    const blob = new Blob([buildIcs(inputs)], {
      type: "text/calendar;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = icsFileName(today);
    anchor.click();
    URL.revokeObjectURL(url);
  }

  if (events.length === 0) {
    return (
      <div className="mt-6 rounded-md border border-border bg-card p-6 text-center text-sm text-muted-foreground">
        {ui.complianceEmpty}
      </div>
    );
  }

  const groups: Array<{ key: "urgent" | "soon" | "later"; title: string }> = [
    { key: "urgent", title: ui.next30Days },
    { key: "soon", title: ui.complianceSoon },
    { key: "later", title: ui.complianceLater },
  ];

  return (
    <div className="mt-6 space-y-8">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">
          {events.length} {ui.alerts}
        </p>
        <Button
          variant="outline"
          size="sm"
          onClick={handleDownloadIcs}
          className="shrink-0"
        >
          <Download className="size-4" />
          {ui.calendarDownload}
        </Button>
      </div>
      {groups.map((group) => {
        const items = events.filter(
          (event) => urgencyFor(event.daysAway) === group.key,
        );
        if (items.length === 0) return null;
        return (
          <section key={group.key}>
            <h2 className="text-sm font-semibold text-foreground">
              {group.title}
            </h2>
            <ul className="mt-3 space-y-2">
              {items.map((event) => (
                <li key={event.id}>
                  <EventRow event={event} language={language} />
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

function EventRow({
  event,
  language,
}: {
  event: ComplianceCalendarItem;
  language: Language;
}) {
  const ui = messages(language);
  const meta = KIND_META[event.kind];
  const Icon = meta.icon;
  const kindLabel =
    event.kind === "visa"
      ? ui.complianceVisaExpiry
      : event.kind === "tax"
        ? ui.complianceTaxDeadline
        : ui.complianceResidencyTrigger;
  const location =
    event.kind === "tax" && !event.countryCode
      ? event.countryName
      : countryName(event.countryCode, language);
  const href =
    event.kind === "visa"
      ? "/itinerary"
      : event.kind === "residency"
        ? "/"
        : "/team";

  return (
    <Link
      href={href}
      className="flex items-center gap-3 rounded-md border border-border bg-card p-3 shadow-card transition-colors hover:border-foreground/30"
    >
      <div
        className={cn(
          "flex size-9 shrink-0 items-center justify-center rounded-md bg-muted/50",
          meta.tone,
        )}
      >
        <Icon className="size-4" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{kindLabel}</p>
        <p className="mt-0.5 truncate text-xs text-muted-foreground">
          {location}
          {event.visaType ? ` · ${event.visaType}` : ""}
          {event.windowStart && event.windowEnd
            ? ` · ${formatDate(event.windowStart, language)} - ${formatDate(
                event.windowEnd,
                language,
              )}`
            : ""}
        </p>
      </div>
      <div className="shrink-0 text-right">
        <p className="text-sm font-semibold tabular-nums">
          {formatDate(event.date, language)}
        </p>
        <Badge
          variant={
            event.daysAway <= 14
              ? "critical"
              : event.daysAway <= 30
                ? "warning"
                : "outline"
          }
          className="mt-1"
        >
          {event.daysAway} {ui.days}
        </Badge>
      </div>
    </Link>
  );
}