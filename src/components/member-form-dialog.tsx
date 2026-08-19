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
import { messages, visaTypeLabel } from "@/lib/i18n";
import { REGIONS } from "@/lib/regional";
import { createMemberShareToken } from "@/lib/team";
import type {
  Language,
  Region,
  TeamMember,
  TeamMemberRole,
  TeamMemberStatus,
  VisaType,
} from "@/lib/types";
import { cn } from "@/lib/utils";

interface MemberFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initial?: TeamMember | null;
  onSave: (member: TeamMember) => Promise<void>;
  language: Language;
  organizationId?: string;
}

const WEEKDAY_OPTIONS = [1, 2, 3, 4, 5, 6, 0];

function weekdayLabel(language: Language, day: number): string {
  const locale = language === "zh" ? "zh-CN" : language === "ja" ? "ja-JP" : "en-US";
  const date = new Date(Date.UTC(2026, 7, 9 + day));
  return new Intl.DateTimeFormat(locale, {
    weekday: "short",
    timeZone: "UTC",
  }).format(date);
}

export function MemberFormDialog({
  open,
  onOpenChange,
  initial,
  onSave,
  language,
  organizationId,
}: MemberFormDialogProps) {
  const ui = messages(language);
  const existingStay = initial?.stays?.[0];
  const [name, setName] = useState(initial?.name ?? "");
  const [email, setEmail] = useState(initial?.email ?? "");
  const [role, setRole] = useState<TeamMemberRole>(initial?.role ?? "member");
  const [status, setStatus] = useState<TeamMemberStatus>(
    initial?.status ?? "active",
  );
  const [timezone, setTimezone] = useState(
    initial?.timezone ?? "UTC",
  );
  const [region, setRegion] = useState<Region>(initial?.region ?? "global");
  const [workingDays, setWorkingDays] = useState<number[]>(
    initial?.workingDays ?? [1, 2, 3, 4, 5],
  );
  const [workingHoursStart, setWorkingHoursStart] = useState(
    initial?.workingHoursStart ?? "09:00",
  );
  const [workingHoursEnd, setWorkingHoursEnd] = useState(
    initial?.workingHoursEnd ?? "18:00",
  );
  const [includeSnapshot, setIncludeSnapshot] = useState(
    Boolean(existingStay),
  );
  const [snapshotCity, setSnapshotCity] = useState(existingStay?.city ?? "");
  const [snapshotCountry, setSnapshotCountry] = useState(
    existingStay?.country ?? "",
  );
  const [snapshotCountryCode, setSnapshotCountryCode] = useState(
    existingStay?.countryCode ?? "",
  );
  const [snapshotStart, setSnapshotStart] = useState(
    existingStay?.startDate ?? "",
  );
  const [snapshotEnd, setSnapshotEnd] = useState(
    existingStay?.endDate ?? "",
  );
  const [snapshotVisaType, setSnapshotVisaType] = useState<VisaType>(
    existingStay?.visaType ?? "visa-free",
  );
  const [snapshotVisaDays, setSnapshotVisaDays] = useState(
    String(existingStay?.visaDaysLeft ?? 0),
  );
  const [error, setError] = useState("");

  const regionLabels: Record<Region, string> = {
    global: ui.regionGlobal,
    us: ui.regionUS,
    eu: ui.regionEU,
    jp: ui.regionJP,
  };

  function toggleDay(day: number) {
    setWorkingDays((current) =>
      current.includes(day)
        ? current.filter((item) => item !== day)
        : [...current, day].sort((a, b) => a - b),
    );
  }

  function handleSave() {
    if (!name.trim() || !email.trim() || !timezone.trim()) {
      setError(ui.required);
      return;
    }
    if (
      includeSnapshot &&
      (!snapshotCity.trim() ||
        !snapshotCountry.trim() ||
        snapshotCountryCode.length !== 2 ||
        !snapshotStart ||
        !snapshotEnd)
    ) {
      setError(ui.invalidCountryCode);
      return;
    }
    if (includeSnapshot && snapshotEnd < snapshotStart) {
      setError(ui.invalidDates);
      return;
    }
    if (workingDays.length === 0) {
      setError(ui.teamWorkingDays);
      return;
    }

    const baseStays = initial?.stays ?? [];
    const stays = includeSnapshot
      ? [
          {
            id: baseStays[0]?.id ?? `member-stay-${Date.now()}`,
            city: snapshotCity.trim(),
            country: snapshotCountry.trim(),
            countryCode: snapshotCountryCode.trim().toUpperCase(),
            startDate: snapshotStart,
            endDate: snapshotEnd,
            visaType: snapshotVisaType,
            visaDaysLeft: Math.max(
              0,
              Number.parseInt(snapshotVisaDays, 10) || 0,
            ),
            budgetCurrency: "USD" as const,
            budgetAmount: 0,
            notes: "",
          },
          ...baseStays.slice(1),
        ]
      : [];
    const baseMember: TeamMember = {
      id: initial?.id ?? `member-${Date.now()}`,
      organizationId:
        initial?.organizationId ?? organizationId ?? "org-local",
      name: name.trim(),
      email: email.trim(),
      role,
      status,
      timezone: timezone.trim(),
      region,
      workingDays,
      workingHoursStart,
      workingHoursEnd,
      stays,
      sample: initial?.sample,
    };
    const member: TeamMember = {
      ...baseMember,
      shareToken: initial?.shareToken ?? createMemberShareToken(),
    };
    void onSave(member);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {initial ? ui.teamEditMember : ui.teamAddMember}
          </DialogTitle>
          <DialogDescription>{ui.teamMembersHint}</DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-2">
            <Label htmlFor="member-name">{ui.teamName}</Label>
            <Input
              id="member-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="member-email">{ui.teamEmail}</Label>
            <Input
              id="member-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="member-role">{ui.teamRole}</Label>
            <Select value={role} onValueChange={(value) => setRole(value as TeamMemberRole)}>
              <SelectTrigger id="member-role">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="owner">{ui.teamRoleOwner}</SelectItem>
                <SelectItem value="member">{ui.teamRoleMember}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="member-status">{ui.teamStatus}</Label>
            <Select
              value={status}
              onValueChange={(value) => setStatus(value as TeamMemberStatus)}
            >
              <SelectTrigger id="member-status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="active">{ui.teamStatusActive}</SelectItem>
                <SelectItem value="invited">{ui.teamStatusInvited}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="member-timezone">{ui.teamTimezone}</Label>
            <Input
              id="member-timezone"
              value={timezone}
              onChange={(event) => setTimezone(event.target.value)}
              list="member-timezone-options"
              placeholder="UTC"
            />
            <datalist id="member-timezone-options">
              <option value="UTC" />
              <option value="Asia/Tokyo" />
              <option value="Europe/Lisbon" />
              <option value="Asia/Bangkok" />
              <option value="America/New_York" />
            </datalist>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="member-region">{ui.teamRegion}</Label>
            <Select
              value={region}
              onValueChange={(value) => setRegion(value as Region)}
            >
              <SelectTrigger id="member-region">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {REGIONS.map((item) => (
                  <SelectItem key={item} value={item}>
                    {regionLabels[item]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-2 sm:col-span-2">
            <Label id="team-working-days">{ui.teamWorkingDays}</Label>
            <div
              className="flex flex-wrap gap-2"
              role="group"
              aria-labelledby="team-working-days"
            >
              {WEEKDAY_OPTIONS.map((day) => (
                <button
                  key={day}
                  type="button"
                  onClick={() => toggleDay(day)}
                  className={cn(
                    "h-8 min-w-10 rounded-md border px-2 text-xs font-medium transition-colors",
                    workingDays.includes(day)
                      ? "border-transparent bg-foreground text-background"
                      : "border-input bg-card text-muted-foreground hover:bg-muted",
                  )}
                  aria-pressed={workingDays.includes(day)}
                >
                  {weekdayLabel(language, day)}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="member-start">{ui.teamStartTime}</Label>
            <Input
              id="member-start"
              type="time"
              value={workingHoursStart}
              onChange={(event) => setWorkingHoursStart(event.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="member-end">{ui.teamEndTime}</Label>
            <Input
              id="member-end"
              type="time"
              value={workingHoursEnd}
              onChange={(event) => setWorkingHoursEnd(event.target.value)}
            />
          </div>

          <div className="sm:col-span-2">
            <Label className="mb-2 flex items-center gap-2">
              <input
                type="checkbox"
                checked={includeSnapshot}
                onChange={(event) => setIncludeSnapshot(event.target.checked)}
                className="size-4 accent-foreground"
              />
              {ui.teamIncludeSnapshot}
            </Label>
          </div>

          {includeSnapshot && (
            <>
              <div className="grid gap-2">
                <Label htmlFor="snapshot-city">{ui.city}</Label>
                <Input
                  id="snapshot-city"
                  value={snapshotCity}
                  onChange={(event) => setSnapshotCity(event.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="snapshot-country">{ui.country}</Label>
                <Input
                  id="snapshot-country"
                  value={snapshotCountry}
                  onChange={(event) => setSnapshotCountry(event.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="snapshot-country-code">{ui.countryCode}</Label>
                <Input
                  id="snapshot-country-code"
                  maxLength={2}
                  value={snapshotCountryCode}
                  onChange={(event) =>
                    setSnapshotCountryCode(
                      event.target.value.toUpperCase(),
                    )
                  }
                  placeholder="PT"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="snapshot-visa-type">{ui.visaType}</Label>
                <Select
                  value={snapshotVisaType}
                  onValueChange={(value) =>
                    setSnapshotVisaType(value as VisaType)
                  }
                >
                  <SelectTrigger id="snapshot-visa-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(
                      [
                        "visa-free",
                        "tourist",
                        "digital-nomad",
                        "work",
                        "e-visa",
                        "other",
                      ] as VisaType[]
                    ).map((item) => (
                      <SelectItem key={item} value={item}>
                        {visaTypeLabel(language, item)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="snapshot-start">{ui.startDate}</Label>
                <Input
                  id="snapshot-start"
                  type="date"
                  value={snapshotStart}
                  onChange={(event) => setSnapshotStart(event.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="snapshot-end">{ui.endDate}</Label>
                <Input
                  id="snapshot-end"
                  type="date"
                  value={snapshotEnd}
                  onChange={(event) => setSnapshotEnd(event.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="snapshot-visa-days">{ui.visaDaysLeft}</Label>
                <Input
                  id="snapshot-visa-days"
                  type="number"
                  min="0"
                  value={snapshotVisaDays}
                  onChange={(event) => setSnapshotVisaDays(event.target.value)}
                />
              </div>
            </>
          )}
        </div>

        <div className="min-h-4 text-xs">
          {error && <p className="text-destructive">{error}</p>}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {ui.cancel}
          </Button>
          <Button onClick={handleSave}>{ui.save}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
