"use client";

import {
  Ban,
  Building2,
  LogOut,
  MailPlus,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { UiText } from "@/lib/i18n";
import { REGIONS } from "@/lib/regional";
import { teamBilling } from "@/lib/team";
import type { MemberSnapshot } from "@/lib/team-snapshot";
import type {
  Organization,
  Region,
  SharedField,
  TeamMember,
} from "@/lib/types";

interface RemoteTeamPanelProps {
  ui: UiText;
  accessToken: string;
}

interface TeamApiResponse {
  organizations?: Organization[];
  memberships?: TeamMember[];
  organization?: Organization;
  members?: TeamMember[];
  inviteUrl?: string;
  ok?: boolean;
}

const SHARED_FIELD_KEYS: SharedField[] = [
  "timezone",
  "region",
  "stays",
  "visa",
  "tax",
  "availability",
];

export function RemoteTeamPanel({
  ui,
  accessToken,
}: RemoteTeamPanelProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [memberships, setMemberships] = useState<TeamMember[]>([]);
  const [selectedOrgId, setSelectedOrgId] = useState("");
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [snapshots, setSnapshots] = useState<Record<string, MemberSnapshot>>(
    {},
  );
  const [inviteUrls, setInviteUrls] = useState<Record<string, string>>({});
  const [orgName, setOrgName] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteTimezone, setInviteTimezone] = useState("UTC");
  const [inviteRegion, setInviteRegion] = useState<Region>("global");
  const [inviteStart, setInviteStart] = useState("09:00");
  const [inviteEnd, setInviteEnd] = useState("18:00");
  const [confirmDeleteOrg, setConfirmDeleteOrg] = useState(false);
  const [consentStatus, setConsentStatus] = useState("");
  const [leaveConfirm, setLeaveConfirm] = useState(false);

  const selectedOrg = useMemo(
    () =>
      organizations.find((org) => org.id === selectedOrgId) ??
      organizations[0],
    [organizations, selectedOrgId],
  );
  const billing = useMemo(
    () => teamBilling(selectedOrg, members),
    [members, selectedOrg],
  );
  const ownMembership = useMemo(
    () =>
      memberships.find(
        (membership) => membership.organizationId === selectedOrg?.id,
      ),
    [memberships, selectedOrg?.id],
  );
  const isOwner = ownMembership?.role === "owner";

  async function loadTeam() {
    if (!accessToken) return;
    try {
      const response = await fetch("/api/team", {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      const data = (await response.json()) as TeamApiResponse;
      if (!response.ok || !data.organizations) {
        setError(ui.teamRemoteError);
        setLoading(false);
        return;
      }
      setOrganizations(data.organizations);
      setMemberships(data.memberships ?? []);
      setSelectedOrgId((current) =>
        data.organizations?.some((org) => org.id === current)
          ? current
          : (data.organizations?.[0]?.id ?? ""),
      );
      setLoading(false);
    } catch {
      setError(ui.teamRemoteError);
      setLoading(false);
    }
  }

  async function loadOrganization(orgId: string) {
    if (!orgId) return;
    try {
      const response = await fetch(`/api/team/organizations/${orgId}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      const data = (await response.json()) as TeamApiResponse;
      if (response.ok && data.members) {
        setMembers(data.members);
        await loadSnapshots(orgId, data.members);
      }
    } catch {
      setError(ui.teamRemoteError);
    }
  }

  async function loadSnapshots(orgId: string, memberRows: TeamMember[]) {
    const active = memberRows.filter(
      (member) => member.status === "active" && member.userId,
    );
    const results = await Promise.allSettled(
      active.map(async (member) => {
        const response = await fetch(
          `/api/team/organizations/${orgId}/members/${member.id}/snapshot`,
          { headers: { Authorization: `Bearer ${accessToken}` } },
        );
        const data = (await response.json()) as {
          snapshot?: MemberSnapshot;
        };
        return [member.id, data.snapshot] as const;
      }),
    );
    const next: Record<string, MemberSnapshot> = {};
    for (const result of results) {
      if (result.status === "fulfilled" && result.value[1]) {
        next[result.value[0]] = result.value[1];
      }
    }
    setSnapshots(next);
  }

  useEffect(() => {
    if (!accessToken) return;
    let cancelled = false;
    fetch("/api/team", {
      headers: { Authorization: `Bearer ${accessToken}` },
    })
      .then((response) => response.json())
      .then((data: TeamApiResponse) => {
        if (cancelled) return;
        if (!data.organizations) {
          setError(ui.teamRemoteError);
          setLoading(false);
          return;
        }
        setOrganizations(data.organizations);
        setMemberships(data.memberships ?? []);
        setSelectedOrgId((current) =>
          data.organizations?.some((org) => org.id === current)
            ? current
            : (data.organizations?.[0]?.id ?? ""),
        );
        setLoading(false);
      })
      .catch(() => {
        if (!cancelled) {
          setError(ui.teamRemoteError);
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [accessToken, ui]);

  useEffect(() => {
    const orgId = selectedOrg?.id ?? "";
    if (!orgId) return;
    let cancelled = false;
    fetch(`/api/team/organizations/${orgId}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    })
      .then((response) => response.json())
      .then(async (data: TeamApiResponse) => {
        if (cancelled || !data.members) return;
        setMembers(data.members);
        const active = data.members.filter(
          (member) => member.status === "active" && member.userId,
        );
        const results = await Promise.allSettled(
          active.map(async (member) => {
            const response = await fetch(
              `/api/team/organizations/${orgId}/members/${member.id}/snapshot`,
              { headers: { Authorization: `Bearer ${accessToken}` } },
            );
            const snapshotData = (await response.json()) as {
              snapshot?: MemberSnapshot;
            };
            return [member.id, snapshotData.snapshot] as const;
          }),
        );
        if (cancelled) return;
        const next: Record<string, MemberSnapshot> = {};
        for (const result of results) {
          if (result.status === "fulfilled" && result.value[1]) {
            next[result.value[0]] = result.value[1];
          }
        }
        setSnapshots(next);
      })
      .catch(() => {
        if (!cancelled) setError(ui.teamRemoteError);
      });
    return () => {
      cancelled = true;
    };
  }, [accessToken, selectedOrg?.id, ui]);

  async function createOrganization() {
    if (!orgName.trim()) return;
    const response = await fetch("/api/team/organizations", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({ name: orgName.trim() }),
    });
    if (response.ok) {
      setOrgName("");
      await loadTeam();
    } else {
      setError(ui.teamRemoteError);
    }
  }

  async function sendInvite(member?: TeamMember) {
    if (!selectedOrg) return;
    const email = member?.email ?? inviteEmail.trim();
    if (!email || !selectedOrg.id) return;
    const response = await fetch(
      `/api/team/organizations/${selectedOrg.id}/invites`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          email,
          name: member?.name,
          timezone: member?.timezone ?? inviteTimezone,
          region: member?.region ?? inviteRegion,
          workingDays: member?.workingDays ?? [1, 2, 3, 4, 5],
          workingHoursStart: member?.workingHoursStart ?? inviteStart,
          workingHoursEnd: member?.workingHoursEnd ?? inviteEnd,
        }),
      },
    );
    const data = (await response.json()) as TeamApiResponse;
    if (response.ok && data.inviteUrl) {
      setInviteUrls((current) => ({
        ...current,
        [email]: data.inviteUrl ?? current[email],
      }));
      setInviteEmail("");
      await loadOrganization(selectedOrg.id);
    } else {
      setError(ui.teamRemoteError);
    }
  }

  async function startEmployerCheckout() {
    if (!selectedOrg) return;
    const response = await fetch("/api/checkout/employer", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({ organizationId: selectedOrg.id }),
    });
    const data = (await response.json()) as { url?: string };
    if (response.ok && data.url) {
      window.location.href = data.url;
    } else {
      setError(ui.teamRemoteError);
    }
  }

  async function removeMember(member: TeamMember) {
    const response = await fetch(`/api/team/members/${member.id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (response.ok && selectedOrg) {
      await loadOrganization(selectedOrg.id);
    }
  }

  async function updateConsent(field: SharedField) {
    if (!ownMembership) return;
    const current = ownMembership.consent?.sharedFields ?? [];
    const next = current.includes(field)
      ? current.filter((item) => item !== field)
      : [...current, field];
    const response = await fetch(
      `/api/team/members/${ownMembership.id}/consent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ sharedFields: next }),
      },
    );
    if (response.ok) {
      setMemberships((currentMemberships) =>
        currentMemberships.map((membership) =>
          membership.id === ownMembership.id
            ? {
                ...membership,
                consent: {
                  sharedFields: next,
                  updatedAt: new Date().toISOString(),
                },
              }
            : membership,
        ),
      );
      setConsentStatus(ui.teamConsentSaved);
      window.setTimeout(() => setConsentStatus(""), 1800);
    }
  }

  async function deleteOrganization() {
    if (!selectedOrg) return;
    const response = await fetch(`/api/team/organizations/${selectedOrg.id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (response.ok) {
      setConfirmDeleteOrg(false);
      await loadTeam();
    }
  }

  async function leaveOrganization() {
    if (!ownMembership) return;
    const response = await fetch(`/api/team/members/${ownMembership.id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (response.ok) {
      setLeaveConfirm(false);
      await loadTeam();
    }
  }

  async function revokeInvite(member: TeamMember) {
    const inviteUrl = inviteUrls[member.email];
    if (!inviteUrl) return;
    const token = decodeURIComponent(inviteUrl.split("/").pop() ?? "");
    if (!token) return;
    const response = await fetch(`/api/team/invites/${token}/revoke`, {
      method: "POST",
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (response.ok) {
      setInviteUrls((current) => {
        const next = { ...current };
        delete next[member.email];
        return next;
      });
    }
  }

  const sharedFieldLabels: Record<SharedField, string> = {
    timezone: ui.teamSharedFieldTimezone,
    region: ui.teamSharedFieldRegion,
    stays: ui.teamSharedFieldStays,
    visa: ui.teamSharedFieldVisa,
    tax: ui.teamSharedFieldTax,
    availability: ui.teamSharedFieldAvailability,
  };
  const regionLabels: Record<Region, string> = {
    global: ui.regionGlobal,
    us: ui.regionUS,
    eu: ui.regionEU,
    jp: ui.regionJP,
  };

  if (loading) {
    return (
      <section className="rounded-md border border-border bg-card p-6 text-sm text-muted-foreground">
        {ui.teamRemoteLoading}
      </section>
    );
  }

  if (!selectedOrg) {
    return (
      <section className="rounded-md border border-border bg-card p-6 shadow-card">
        <div className="flex items-start gap-2">
          <Building2 className="mt-0.5 size-4 text-muted-foreground" />
          <div>
            <h2 className="text-sm font-semibold">
              {ui.teamCreateOrganization}
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              {ui.teamCreateOrganizationHint}
            </p>
          </div>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto]">
          <Input
            value={orgName}
            onChange={(event) => setOrgName(event.target.value)}
            placeholder={ui.teamOrganizationName}
            aria-label={ui.teamOrganizationName}
          />
          <Button onClick={() => void createOrganization()}>
            {ui.teamCreateOrganizationCta}
          </Button>
        </div>
        {error && <p className="mt-3 text-xs text-destructive">{error}</p>}
      </section>
    );
  }

  return (
    <div className="space-y-6">
      <section className="rounded-md border border-border bg-card p-5 shadow-card">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-muted-foreground">
              {ui.teamOrganization}
            </p>
            <h2 className="mt-1 text-lg font-semibold">
              {selectedOrg.name}
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              {selectedOrg.ownerEmail}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge
              variant={
                selectedOrg.billingPlan === "employer"
                  ? "active"
                  : "outline"
              }
            >
              {selectedOrg.billingPlan === "employer"
                ? ui.teamPlanEmployer
                : ui.teamPlanFree}
            </Badge>
            {isOwner && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => void startEmployerCheckout()}
                disabled={selectedOrg.billingPlan === "employer"}
              >
                {ui.teamCheckoutEmployer}
              </Button>
            )}
            {isOwner && confirmDeleteOrg ? (
              <Button
                variant="destructive"
                size="sm"
                onClick={() => void deleteOrganization()}
              >
                {ui.confirm}
              </Button>
            ) : isOwner ? (
              <Button
                variant="outline"
                size="icon"
                title={ui.teamDeleteOrganization}
                aria-label={ui.teamDeleteOrganization}
                onClick={() => setConfirmDeleteOrg(true)}
              >
                <Trash2 className="size-4 text-destructive" />
              </Button>
            ) : null}
          </div>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="rounded-md border border-border bg-muted/30 p-3">
            <p className="text-xs text-muted-foreground">
              {ui.teamActiveMembers}
            </p>
            <p className="mt-1 text-xl font-semibold tabular-nums">
              {billing.activeSeats}
            </p>
          </div>
          <div className="rounded-md border border-border bg-muted/30 p-3">
            <p className="text-xs text-muted-foreground">
              {ui.teamInvitedMembers}
            </p>
            <p className="mt-1 text-xl font-semibold tabular-nums">
              {billing.invitedSeats}
            </p>
          </div>
          <div className="rounded-md border border-border bg-muted/30 p-3">
            <p className="text-xs text-muted-foreground">
              {ui.teamMonthlyCost}
            </p>
            <p className="mt-1 text-xl font-semibold tabular-nums">
              {selectedOrg.billingPlan === "employer"
                ? `$${billing.monthlyTotal}`
                : "$0"}
            </p>
          </div>
        </div>
      </section>

      {isOwner && (
        <section className="rounded-md border border-border bg-card p-5 shadow-card">
        <div className="flex items-start gap-2">
          <MailPlus className="mt-0.5 size-4 text-muted-foreground" />
          <div>
            <h2 className="text-sm font-semibold">{ui.teamAddMember}</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              {ui.teamMembersHint}
            </p>
          </div>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="grid gap-1.5">
            <Label htmlFor="remote-invite-email">{ui.teamEmail}</Label>
            <Input
              id="remote-invite-email"
              type="email"
              value={inviteEmail}
              onChange={(event) => setInviteEmail(event.target.value)}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="remote-invite-timezone">{ui.teamTimezone}</Label>
            <Input
              id="remote-invite-timezone"
              value={inviteTimezone}
              onChange={(event) => setInviteTimezone(event.target.value)}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="remote-invite-region">{ui.teamRegion}</Label>
            <Select
              value={inviteRegion}
              onValueChange={(value) => setInviteRegion(value as Region)}
            >
              <SelectTrigger id="remote-invite-region">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {REGIONS.map((region) => (
                  <SelectItem key={region} value={region}>
                    {regionLabels[region]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="grid gap-1.5">
              <Label htmlFor="remote-invite-start">
                {ui.teamStartTime}
              </Label>
              <Input
                id="remote-invite-start"
                type="time"
                value={inviteStart}
                onChange={(event) => setInviteStart(event.target.value)}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="remote-invite-end">{ui.teamEndTime}</Label>
              <Input
                id="remote-invite-end"
                type="time"
                value={inviteEnd}
                onChange={(event) => setInviteEnd(event.target.value)}
              />
            </div>
          </div>
        </div>
        <Button
          className="mt-3"
          onClick={() => void sendInvite()}
          disabled={!inviteEmail.trim()}
        >
          {ui.teamAddMember}
        </Button>
        {Object.keys(inviteUrls).length > 0 && (
          <p className="mt-3 text-xs text-emerald-700">
            {ui.teamInviteSent}
          </p>
        )}
          {error && (
            <p className="mt-3 text-xs text-destructive">{error}</p>
          )}
        </section>
      )}

      <section className="overflow-hidden rounded-md border border-border bg-card shadow-card">
        <div className="border-b border-border p-4">
          <div className="flex items-start gap-2">
            <ShieldCheck className="mt-0.5 size-4 text-muted-foreground" />
            <div>
              <h2 className="text-sm font-semibold">{ui.teamCompliance}</h2>
              <p className="mt-1 text-xs text-muted-foreground">
                {ui.teamComplianceHint}
              </p>
            </div>
          </div>
        </div>
        {isOwner ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="bg-muted/40 text-xs text-muted-foreground">
              <tr>
                <th className="px-4 py-2 font-medium">{ui.teamMember}</th>
                <th className="px-4 py-2 font-medium">{ui.teamStatus}</th>
                <th className="px-4 py-2 font-medium">{ui.teamTimezone}</th>
                <th className="px-4 py-2 font-medium">{ui.teamSharedFields}</th>
                <th className="px-4 py-2 font-medium">{ui.teamLocation}</th>
                <th className="px-4 py-2 font-medium">{ui.teamVisaDays}</th>
                <th className="px-4 py-2 font-medium">{ui.teamNextDeadline}</th>
                <th className="px-4 py-2 font-medium">{ui.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {members.length === 0 && (
                <tr>
                  <td
                    colSpan={8}
                    className="px-4 py-8 text-center text-muted-foreground"
                  >
                    {ui.teamNoRemoteMembers}
                  </td>
                </tr>
              )}
              {members.map((member) => {
                const snapshot = snapshots[member.id];
                const sharedFields =
                  member.consent?.sharedFields ?? [];
                const inviteUrl = inviteUrls[member.email];
                return (
                  <tr key={member.id}>
                    <td className="px-4 py-3">
                      <p className="font-medium">{member.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {member.email}
                      </p>
                    </td>
                    <td className="px-4 py-3">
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
                    </td>
                    <td className="px-4 py-3 tabular-nums">
                      {member.timezone}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex max-w-52 flex-wrap gap-1">
                        {sharedFields.length === 0 && <span>-</span>}
                        {sharedFields.map((field) => (
                          <Badge key={field} variant="outline">
                            {sharedFieldLabels[field]}
                          </Badge>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {snapshot?.stays?.[0]
                        ? `${snapshot.stays[0].city}, ${snapshot.stays[0].country}`
                        : "-"}
                    </td>
                    <td className="px-4 py-3 tabular-nums">
                      {snapshot?.stays?.[0]?.visaDaysLeft ?? "-"}
                    </td>
                    <td className="px-4 py-3">
                      {snapshot?.nextTaxDeadline ?? "-"}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        {member.status === "invited" && (
                          <Button
                            variant="outline"
                            size="icon"
                            title={ui.teamResendInvite}
                            aria-label={ui.teamResendInvite}
                            onClick={() => void sendInvite(member)}
                          >
                            <RefreshCw className="size-4" />
                          </Button>
                        )}
                        {inviteUrl && (
                          <a
                            className={buttonVariants({
                              variant: "outline",
                              size: "icon",
                            })}
                            title={ui.teamOpenLink}
                            aria-label={ui.teamOpenLink}
                            href={inviteUrl}
                            target="_blank"
                            rel="noreferrer"
                          >
                            <RefreshCw className="size-4" />
                          </a>
                        )}
                        {member.status === "invited" && inviteUrl && (
                          <Button
                            variant="outline"
                            size="icon"
                            title={ui.inviteRevoke}
                            aria-label={ui.inviteRevoke}
                            onClick={() => void revokeInvite(member)}
                          >
                            <Ban className="size-4 text-destructive" />
                          </Button>
                        )}
                        {member.role !== "owner" && (
                          <Button
                            variant="outline"
                            size="icon"
                            title={ui.teamRemoveMember}
                            aria-label={ui.teamRemoveMember}
                            onClick={() => void removeMember(member)}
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
        ) : (
          <div className="p-5">
            <div className="flex items-start gap-2">
              <ShieldCheck className="mt-0.5 size-4 text-muted-foreground" />
              <div>
                <h2 className="text-sm font-semibold">
                  {ui.teamMemberConsentTitle}
                </h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  {ui.teamMemberConsentHint}
                </p>
              </div>
            </div>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {SHARED_FIELD_KEYS.map((field) => {
                const checked =
                  ownMembership?.consent?.sharedFields.includes(field) ??
                  false;
                return (
                  <label
                    key={field}
                    className="flex items-center gap-3 rounded-md border border-border bg-muted/20 px-3 py-2.5 text-sm"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => void updateConsent(field)}
                      className="size-4 accent-foreground"
                    />
                    {sharedFieldLabels[field]}
                  </label>
                );
              })}
            </div>
            {consentStatus && (
              <p className="mt-3 text-xs text-emerald-700">
                {consentStatus}
              </p>
            )}
            <p className="mt-4 rounded-md border border-border bg-muted/20 px-3 py-2 text-xs text-muted-foreground">
              {ui.teamOwnerOnly}
            </p>
            <div className="mt-4 border-t border-border pt-4">
              {leaveConfirm ? (
                <div className="grid gap-2">
                  <p className="text-xs text-muted-foreground">
                    {ui.teamLeaveConfirm}
                  </p>
                  <div className="flex gap-2">
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => void leaveOrganization()}
                    >
                      {ui.confirm}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setLeaveConfirm(false)}
                    >
                      {ui.cancel}
                    </Button>
                  </div>
                </div>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  className="text-destructive"
                  onClick={() => setLeaveConfirm(true)}
                >
                  <LogOut className="size-4" />
                  {ui.teamLeaveOrganization}
                </Button>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
