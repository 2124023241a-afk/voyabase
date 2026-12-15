"use client";

import {
  CalendarDays,
  Copy,
  Download,
  ExternalLink,
  HeartPulse,
  Pencil,
  ShieldAlert,
  Trash2,
  UserPlus,
  Users,
  Wallet,
} from "lucide-react";
import dynamic from "next/dynamic";
import { useMemo, useRef, useState } from "react";

import { AppHeader } from "@/components/app-header";
import { ComplianceFooter } from "@/components/compliance-footer";
import { LoadingScreen } from "@/components/loading-screen";
import { MobileNav } from "@/components/mobile-nav";
import { RemoteTeamPanel } from "@/components/remote-team-panel";
import { useToast } from "@/components/toast";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useNomadData } from "@/hooks/use-nomad-data";
import { useLiveClock } from "@/lib/live-clock";
import { formatDate } from "@/lib/format";
import { statusLabel } from "@/lib/i18n";
import { daysBetween } from "@/lib/stay-utils";
import { cn } from "@/lib/utils";
import {
  createMemberShareToken,
  teamAvailability,
  teamBilling,
  teamComplianceHealth,
  teamComplianceRows,
  teamTaxCalendar,
} from "@/lib/team";
import type { Language, Region, TeamMember } from "@/lib/types";

const ConfirmDialog = dynamic(
  () =>
    import("@/components/confirm-dialog").then(
      (module) => module.ConfirmDialog,
    ),
  { ssr: false },
);
const MemberFormDialog = dynamic(
  () =>
    import("@/components/member-form-dialog").then(
      (module) => module.MemberFormDialog,
    ),
  { ssr: false },
);

const weekdayFormatters = new Map<Language, Intl.DateTimeFormat>();

function weekdayLabel(language: Language, day: number): string {
  let formatter = weekdayFormatters.get(language);
  if (!formatter) {
    const locale =
      language === "zh" ? "zh-CN" : language === "ja" ? "ja-JP" : "en-US";
    formatter = new Intl.DateTimeFormat(locale, {
      weekday: "short",
      timeZone: "UTC",
    });
    weekdayFormatters.set(language, formatter);
  }
  return formatter.format(new Date(Date.UTC(2026, 7, 9 + day)));
}

function workingDaysLabel(language: Language, days: number[]): string {
  return days.map((day) => weekdayLabel(language, day)).join(" · ");
}

export function TeamDashboard() {
  const {
    store,
    state,
    reload,
    accessToken,
    syncStatus,
    syncPendingCount,
    language,
    ui,
    today,
    selectLanguage,
  } = useNomadData();
  const { toast } = useToast();
  const clock = useLiveClock();
  const [formOpen, setFormOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<TeamMember | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TeamMember | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const organization = state?.organization;
  const orgNameRef = useRef<HTMLInputElement>(null);
  const orgEmailRef = useRef<HTMLInputElement>(null);
  const members = useMemo(
    () => state?.teamMembers ?? [],
    [state?.teamMembers],
  );
  const rows = useMemo(
    () =>
      [...teamComplianceRows(members, today)].sort(
        (a, b) => b.riskCount - a.riskCount,
      ),
    [members, today],
  );
  const health = useMemo(
    () => teamComplianceHealth(members, today, clock),
    [clock, members, today],
  );
  const billing = useMemo(
    () => teamBilling(organization, members),
    [members, organization],
  );
  const availabilityByMember = useMemo(
    () =>
      new Map(
        members.map((member) => [member.id, teamAvailability(member, clock)]),
      ),
    [clock, members],
  );
  const year = Number(today.slice(0, 4)) || new Date().getFullYear();
  const taxEvents = useMemo(
    () =>
      teamTaxCalendar(members, year)
        .filter((event) => {
          const days = daysBetween(today, event.date);
          return days >= 0 && days <= 365;
        })
        .sort((a, b) => a.date.localeCompare(b.date)),
    [members, today, year],
  );
  const totalRisk = rows.reduce((sum, row) => sum + row.riskCount, 0);

  if (!state) return <LoadingScreen />;

  if (accessToken) {
    return (
      <div className="min-h-screen bg-background pb-16 text-foreground md:pb-0">
        <AppHeader
          language={language}
          displayTimezone={state.settings.displayTimezone}
          syncStatus={syncStatus}
          syncPendingCount={syncPendingCount}
          onSelectLanguage={selectLanguage}
          stays={state.stays}
          transactions={state.transactions}
          today={today}
          region={state.settings.region}
        />
        <main className="mx-auto w-full max-w-7xl px-4 py-8">
          <div className="mb-6">
            <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
              {ui.teamTitle}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {ui.teamSubtitle}
            </p>
          </div>
          <RemoteTeamPanel ui={ui} accessToken={accessToken} />
        </main>
        <ComplianceFooter language={language} />
        <MobileNav language={language} />
      </div>
    );
  }

  const regionLabels: Record<Region, string> = {
    global: ui.regionGlobal,
    us: ui.regionUS,
    eu: ui.regionEU,
    jp: ui.regionJP,
  };

  async function handleSaveMember(member: TeamMember) {
    await store.saveTeamMember(member);
    await reload();
    setFormOpen(false);
    setEditingMember(null);
  }

  async function handleSaveOrganization() {
    if (!organization) return;
    await store.saveOrganization({
      ...organization,
      name: orgNameRef.current?.value.trim() || organization.name,
      ownerEmail:
        orgEmailRef.current?.value.trim() || organization.ownerEmail,
    });
    await reload();
  }

  async function handleDeleteMember() {
    if (!deleteTarget) return;
    const member = deleteTarget;
    await store.deleteTeamMember(member.id);
    setDeleteTarget(null);
    toast({
      title: ui.memberRemoved,
      action: {
        label: ui.undo,
        onClick: () => {
          void store.saveTeamMember(member);
          void reload();
        },
      },
    });
    await reload();
  }

  async function handleCopyLink(member: TeamMember) {
    const token =
      member.shareToken ?? createMemberShareToken();
    const url = `${window.location.origin}/availability/${encodeURIComponent(
      token,
    )}`;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // Clipboard can be unavailable in some embedded browsers; the link still
      // remains visible in the member row.
    }
    setCopiedId(member.id);
    window.setTimeout(() => setCopiedId(null), 1600);
  }

  function handleExportCompliance() {
    const header = [
      "member",
      "email",
      "timezone",
      "region",
      "location",
      "status",
      "visa_days_left",
      "days_until_stay_end",
      "next_tax_deadline",
      "risk_count",
    ];
    const csvLines = rows.map((row) =>
      [
        row.memberName,
        row.memberEmail,
        row.memberTimezone,
        row.memberRegion,
        row.stay ? `${row.stay.city}, ${row.stay.country}` : "",
        row.stayStatus ?? "",
        row.visaDaysLeft ?? "",
        row.daysUntilEnd ?? "",
        row.nextTaxDeadline ? row.nextTaxDeadline.date : "",
        row.riskCount,
      ]
        .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
        .join(","),
    );
    const blob = new Blob([`${header.join(",")}\n${csvLines.join("\n")}\n`], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `compliance-${new Date().toISOString().slice(0, 10)}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="min-h-screen bg-background pb-16 text-foreground md:pb-0">
      <AppHeader
        language={language}
        displayTimezone={state.settings.displayTimezone}
        syncStatus={syncStatus}
        syncPendingCount={syncPendingCount}
        onSelectLanguage={selectLanguage}
        stays={state.stays}
        transactions={state.transactions}
        today={today}
        region={state.settings.region}
      />

      <main className="mx-auto w-full max-w-7xl px-4 py-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
              {ui.teamTitle}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {ui.teamSubtitle}
            </p>
          </div>
          <Button
            onClick={() => {
              setEditingMember(null);
              setFormOpen(true);
            }}
          >
            <UserPlus className="size-4" />
            {ui.teamAddMember}
          </Button>
        </div>

        <div className="rounded-md border border-border bg-card p-3 text-xs text-muted-foreground">
          {ui.teamDemoBanner}
        </div>

        <section className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-md border border-border bg-card p-4 shadow-card">
            <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
              <Users className="size-4" />
              {ui.teamActiveMembers}
            </div>
            <p className="mt-2 text-2xl font-semibold tabular-nums">
              {billing.activeSeats}
            </p>
          </div>
          <div className="rounded-md border border-border bg-card p-4 shadow-card">
            <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
              <UserPlus className="size-4" />
              {ui.teamInvitedMembers}
            </div>
            <p className="mt-2 text-2xl font-semibold tabular-nums">
              {billing.invitedSeats}
            </p>
          </div>
          <div className="rounded-md border border-border bg-card p-4 shadow-card">
            <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
              <Wallet className="size-4" />
              {ui.teamMonthlyCost}
            </div>
            <p className="mt-2 text-2xl font-semibold tabular-nums">
              ${billing.monthlyTotal}
            </p>
          </div>
          <div className="rounded-md border border-border bg-card p-4 shadow-card">
            <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
              <ShieldAlert className="size-4" />
              {ui.teamRiskCount}
            </div>
            <p className="mt-2 text-2xl font-semibold tabular-nums">
              {totalRisk}
            </p>
          </div>
        </section>

        <section className="mt-6 rounded-md border border-border bg-card p-4 shadow-card">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <HeartPulse className="size-4 text-muted-foreground" />
              <h2 className="text-sm font-semibold">{ui.teamHealthTitle}</h2>
            </div>
            <Badge
              variant={
                health.criticalMembers > 0
                  ? "critical"
                  : health.atRiskMembers > 0
                    ? "warning"
                    : "active"
              }
            >
              {health.criticalMembers > 0
                ? ui.teamHealthCritical
                : health.atRiskMembers > 0
                  ? ui.teamHealthAttention
                  : ui.teamHealthClear}
            </Badge>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-md border border-border bg-muted/30 p-3">
              <p className="text-xs text-muted-foreground">
                {ui.teamActiveMembers}
              </p>
              <p className="mt-1 text-xl font-semibold tabular-nums">
                {health.activeMembers}
                <span className="text-sm font-normal text-muted-foreground">
                  {" "}
                  / {health.totalMembers}
                </span>
              </p>
            </div>
            <div className="rounded-md border border-border bg-muted/30 p-3">
              <p className="text-xs text-muted-foreground">
                {ui.teamRiskCount}
              </p>
              <p
                className={cn(
                  "mt-1 text-xl font-semibold tabular-nums",
                  health.criticalMembers > 0
                    ? "text-destructive"
                    : health.atRiskMembers > 0
                      ? "text-amber-600"
                      : "text-emerald-700",
                )}
              >
                {health.atRiskMembers}
                <span className="text-sm font-normal text-muted-foreground">
                  {" "}
                  / {health.activeMembers}
                </span>
              </p>
            </div>
            <div className="rounded-md border border-border bg-muted/30 p-3">
              <p className="text-xs text-muted-foreground">
                {ui.teamDeadlinesNext30}
              </p>
              <p
                className={cn(
                  "mt-1 text-xl font-semibold tabular-nums",
                  health.deadlinesNext30 > 0
                    ? "text-amber-600"
                    : "text-emerald-700",
                )}
              >
                {health.deadlinesNext30}
              </p>
            </div>
            <div className="rounded-md border border-border bg-muted/30 p-3">
              <p className="text-xs text-muted-foreground">
                {ui.teamAvailableNow}
              </p>
              <p className="mt-1 text-xl font-semibold tabular-nums">
                {health.availableNow}
                <span className="text-sm font-normal text-muted-foreground">
                  {" "}
                  / {health.activeMembers}
                </span>
              </p>
            </div>
          </div>
        </section>

        <section className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="min-w-0 space-y-6">
            <section className="rounded-md border border-border bg-card shadow-card">
              <div className="border-b border-border p-4">
                <h2 className="text-sm font-semibold">{ui.teamMembersTitle}</h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  {ui.teamMembersHint}
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-sm">
                  <thead className="bg-muted/40 text-xs text-muted-foreground">
                    <tr>
                      <th className="px-4 py-2 font-medium">{ui.teamMember}</th>
                      <th className="px-4 py-2 font-medium">{ui.teamTimezone}</th>
                      <th className="px-4 py-2 font-medium">{ui.teamWorkingHours}</th>
                      <th className="px-4 py-2 font-medium">{ui.teamLocation}</th>
                      <th className="px-4 py-2 font-medium">{ui.teamVisaDays}</th>
                      <th className="px-4 py-2 font-medium">{ui.teamNextDeadline}</th>
                      <th className="px-4 py-2 font-medium">{ui.actions}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {members.length === 0 && (
                      <tr>
                        <td colSpan={7} className="px-4 py-8 text-center text-sm text-muted-foreground">
                          {ui.teamNoMembers}
                        </td>
                      </tr>
                    )}
                    {members.map((member) => {
                      const availability = availabilityByMember.get(member.id);
                      const row = rows.find(
                        (item) => item.memberId === member.id,
                      );
                      const token = member.shareToken;
                      return (
                        <tr key={member.id}>
                          <td className="px-4 py-3">
                            <p className="font-medium">{member.name}</p>
                            <p className="text-xs text-muted-foreground">
                              {member.email}
                            </p>
                            <div className="mt-1 flex flex-wrap gap-1">
                              <Badge
                                variant={
                                  member.status === "active"
                                    ? "active"
                                    : "upcoming"
                                }
                              >
                                {member.status === "active"
                                  ? ui.teamStatusActive
                                  : ui.teamStatusInvited}
                              </Badge>
                              {member.role === "owner" && (
                                <Badge variant="outline">
                                  {ui.teamRoleOwner}
                                </Badge>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <p className="tabular-nums">{member.timezone}</p>
                            {availability && (
                              <p className="mt-1 text-xs text-muted-foreground">
                                {availability.localTime} ·{" "}
                                {availability.available
                                  ? ui.availabilityNow
                                  : ui.availabilityLater}
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <p className="text-xs">
                              {workingDaysLabel(
                                language,
                                member.workingDays,
                              )}
                            </p>
                            <p className="mt-1 text-xs tabular-nums text-muted-foreground">
                              {member.workingHoursStart} -{" "}
                              {member.workingHoursEnd}
                            </p>
                          </td>
                          <td className="px-4 py-3">
                            {row?.stay ? (
                              <>
                                <p>
                                  {row.stay.city}, {row.stay.country}
                                </p>
                                <Badge
                                  variant={
                                    row.stayStatus === "active"
                                      ? "active"
                                      : row.stayStatus === "upcoming"
                                        ? "upcoming"
                                        : "ended"
                                  }
                                  className="mt-1"
                                >
                                  {row.stayStatus
                                    ? statusLabel(language, row.stayStatus)
                                    : "-"}
                                </Badge>
                              </>
                            ) : (
                              <span className="text-muted-foreground">-</span>
                            )}
                          </td>
                          <td className="px-4 py-3 tabular-nums">
                            {row?.visaDaysLeft ?? "-"}
                          </td>
                          <td className="px-4 py-3">
                            {row?.nextTaxDeadline
                              ? formatDate(row.nextTaxDeadline.date, language)
                              : "-"}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1">
                              <Button
                                variant="outline"
                                size="icon"
                                onClick={() => {
                                  setEditingMember(member);
                                  setFormOpen(true);
                                }}
                                title={ui.teamEditMember}
                                aria-label={ui.teamEditMember}
                              >
                                <Pencil className="size-4" />
                              </Button>
                              <Button
                                variant="outline"
                                size="icon"
                                onClick={() => void handleCopyLink(member)}
                                title={
                                  copiedId === member.id
                                    ? ui.teamLinkCopied
                                    : ui.teamCopyLink
                                }
                                aria-label={ui.teamCopyLink}
                              >
                                {copiedId === member.id ? (
                                  <span className="size-4 text-emerald-700">✓</span>
                                ) : (
                                  <Copy className="size-4" />
                                )}
                              </Button>
                              {token && (
                                <a
                                  className={buttonVariants({
                                    variant: "outline",
                                    size: "icon",
                                  })}
                                  title={ui.teamOpenLink}
                                  aria-label={ui.teamOpenLink}
                                  href={`/availability/${encodeURIComponent(
                                    token,
                                  )}`}
                                  target="_blank"
                                  rel="noreferrer"
                                >
                                  <ExternalLink className="size-4" />
                                </a>
                              )}
                              {member.role !== "owner" && (
                                <Button
                                  variant="outline"
                                  size="icon"
                                  onClick={() => setDeleteTarget(member)}
                                  title={ui.teamRemoveMember}
                                  aria-label={ui.teamRemoveMember}
                                >
                                  <Trash2 className="size-4 text-destructive" />
                                </Button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="rounded-md border border-border bg-card p-4 shadow-card">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2">
                  <ShieldAlert className="mt-0.5 size-4 text-muted-foreground" />
                  <div>
                    <h2 className="text-sm font-semibold">{ui.teamCompliance}</h2>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {ui.teamComplianceHint}
                    </p>
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleExportCompliance}
                  className="shrink-0"
                >
                  <Download className="size-4" />
                  {ui.teamExportCompliance}
                </Button>
              </div>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[680px] text-left text-sm">
                  <thead className="bg-muted/40 text-xs text-muted-foreground">
                    <tr>
                      <th className="px-3 py-2 font-medium">{ui.teamMember}</th>
                      <th className="px-3 py-2 font-medium">{ui.teamRegion}</th>
                      <th className="px-3 py-2 font-medium">{ui.teamLocation}</th>
                      <th className="px-3 py-2 font-medium">{ui.teamStayStatus}</th>
                      <th className="px-3 py-2 font-medium">{ui.teamNextDeadline}</th>
                      <th className="px-3 py-2 font-medium">{ui.teamRiskCount}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {rows.map((row) => (
                      <tr key={row.memberId}>
                        <td className="px-3 py-3 font-medium">
                          {row.memberName}
                        </td>
                        <td className="px-3 py-3">
                          {regionLabels[row.memberRegion]}
                        </td>
                        <td className="px-3 py-3">
                          {row.stay
                            ? `${row.stay.city}, ${row.stay.country}`
                            : "-"}
                        </td>
                        <td className="px-3 py-3">
                          {row.stayStatus ? (
                            <Badge
                              variant={
                                row.stayStatus === "active"
                                  ? "active"
                                  : row.stayStatus === "upcoming"
                                    ? "upcoming"
                                    : "ended"
                              }
                            >
                              {statusLabel(language, row.stayStatus)}
                            </Badge>
                          ) : (
                            "-"
                          )}
                        </td>
                        <td className="px-3 py-3">
                          {row.nextTaxDeadline
                            ? formatDate(row.nextTaxDeadline.date, language)
                            : ui.teamNoDeadline}
                        </td>
                        <td className="px-3 py-3 tabular-nums">
                          {row.riskCount > 0 ? (
                            <Badge variant="warning">{row.riskCount}</Badge>
                          ) : (
                            <Badge variant="active">{ui.teamNoRisks}</Badge>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="rounded-md border border-border bg-card p-4 shadow-card">
              <div className="flex items-start gap-2">
                <CalendarDays className="mt-0.5 size-4 text-muted-foreground" />
                <div>
                  <h2 className="text-sm font-semibold">
                    {ui.teamTaxCalendar}
                  </h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {ui.teamTaxCalendarHint}
                  </p>
                </div>
              </div>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[620px] text-left text-sm">
                  <thead className="bg-muted/40 text-xs text-muted-foreground">
                    <tr>
                      <th className="px-3 py-2 font-medium">{ui.transactionDate}</th>
                      <th className="px-3 py-2 font-medium">{ui.teamMember}</th>
                      <th className="px-3 py-2 font-medium">{ui.teamRegion}</th>
                      <th className="px-3 py-2 font-medium">
                        {ui.transactionType}
                      </th>
                      <th className="px-3 py-2 font-medium">{ui.period}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {taxEvents.length === 0 && (
                      <tr>
                        <td
                          colSpan={5}
                          className="px-3 py-8 text-center text-muted-foreground"
                        >
                          {ui.teamNoDeadline}
                        </td>
                      </tr>
                    )}
                    {taxEvents.map((event) => (
                      <tr key={event.id}>
                        <td className="px-3 py-3 tabular-nums">
                          {formatDate(event.date, language)}
                        </td>
                        <td className="px-3 py-3">{event.memberName}</td>
                        <td className="px-3 py-3">
                          {regionLabels[event.region]}
                        </td>
                        <td className="px-3 py-3">
                          {event.kind === "quarterly-payment"
                            ? ui.quarterlyEstimate
                            : ui.taxFilingWindow}
                        </td>
                        <td className="px-3 py-3 text-xs text-muted-foreground">
                          {event.windowStart && event.windowEnd
                            ? `${formatDate(event.windowStart, language)} - ${formatDate(
                                event.windowEnd,
                                language,
                              )}`
                            : "-"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>

          <aside className="space-y-4">
            <section className="rounded-md border border-border bg-card p-4 shadow-card">
              <h2 className="text-sm font-semibold">{ui.teamOrganization}</h2>
              <div className="mt-3 grid gap-3">
                <div className="grid gap-1.5">
                  <Label htmlFor="org-name">{ui.teamOrganizationName}</Label>
                  <Input
                    id="org-name"
                    ref={orgNameRef}
                    defaultValue={organization?.name ?? ""}
                  />
                </div>
                <div className="grid gap-1.5">
                  <Label htmlFor="org-email">{ui.teamOrganizationEmail}</Label>
                  <Input
                    id="org-email"
                    type="email"
                    ref={orgEmailRef}
                    defaultValue={organization?.ownerEmail ?? ""}
                  />
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void handleSaveOrganization()}
                >
                  {ui.save}
                </Button>
              </div>
            </section>

            <section className="rounded-md border border-border bg-card p-4 shadow-card">
              <h2 className="text-sm font-semibold">
                {ui.teamMemberBilling}
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                {ui.teamBillingHint}
              </p>
              <p className="mt-4 text-2xl font-semibold tabular-nums">
                ${billing.monthlyTotal}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {ui.teamMonthlyCost} · {billing.activeSeats} {ui.teamSeats}
              </p>
              <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-sm">
                <span className="text-muted-foreground">
                  {ui.teamYearlyCost}
                </span>
                <span className="font-medium tabular-nums">
                  ${billing.yearlyTotal}
                </span>
              </div>
              <div className="mt-3 flex items-center justify-between text-sm">
                <span className="text-muted-foreground">
                  {ui.teamPerMemberPrice}
                </span>
                <span className="font-medium">
                  {organization?.name ?? ui.teamOrganization}
                </span>
              </div>
            </section>
          </aside>
        </section>
      </main>

      <ComplianceFooter language={language} />
      <MobileNav language={language} />

      {formOpen && (
        <MemberFormDialog
          key={editingMember?.id ?? "new-member"}
          open={formOpen}
          onOpenChange={setFormOpen}
          initial={editingMember}
          onSave={handleSaveMember}
          language={language}
          organizationId={organization?.id}
        />
      )}

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title={ui.teamRemoveMember}
        description={ui.teamDeleteConfirm}
        confirmLabel={ui.teamRemoveMember}
        language={language}
        onConfirm={() => void handleDeleteMember()}
      />
    </div>
  );
}
