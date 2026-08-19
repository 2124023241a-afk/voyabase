"use client";

import Link from "next/link";
import { CalendarCheck2, Clock, MapPin } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { LoadingScreen } from "@/components/loading-screen";
import { PublicSiteShell } from "@/components/public-site-shell";
import { Badge } from "@/components/ui/badge";
import { useNomadData } from "@/hooks/use-nomad-data";
import { useLiveClock } from "@/lib/live-clock";
import { teamAvailability, type SharedMemberProfile } from "@/lib/team";

const weekdayFormatter = new Intl.DateTimeFormat("en-US", {
  weekday: "short",
  timeZone: "UTC",
});

function weekdayLabel(day: number): string {
  return weekdayFormatter.format(new Date(Date.UTC(2026, 7, 9 + day)));
}

export function AvailabilityView({ token }: { token: string }) {
  const { state, language, ui } = useNomadData();
  const clock = useLiveClock();
  const visitorTimezone = useMemo(
    () =>
      typeof Intl !== "undefined" &&
      Intl.DateTimeFormat().resolvedOptions().timeZone,
    [],
  );
  const member =
    state?.teamMembers?.find((item) => item.shareToken === token) ?? null;
  const [remoteProfile, setRemoteProfile] =
    useState<SharedMemberProfile | null>(null);
  const [remoteStatus, setRemoteStatus] = useState<
    "idle" | "loaded" | "error"
  >("idle");

  useEffect(() => {
    if (!state || member || remoteProfile) return;
    let cancelled = false;
    void fetch(`/api/availability/${encodeURIComponent(token)}`)
      .then(async (response) => {
        const data = (await response.json()) as {
          ok?: boolean;
          profile?: SharedMemberProfile;
        };
        if (cancelled) return;
        if (response.ok && data.profile) {
          setRemoteProfile(data.profile);
          setRemoteStatus("loaded");
        } else {
          setRemoteStatus("error");
        }
      })
      .catch(() => {
        if (!cancelled) setRemoteStatus("error");
      });
    return () => {
      cancelled = true;
    };
  }, [member, remoteProfile, state, token]);

  if (
    !state ||
    (!member && remoteStatus !== "error" && remoteStatus !== "loaded")
  ) {
    return <LoadingScreen />;
  }

  const profile: SharedMemberProfile | null = member ?? remoteProfile;
  const location = member?.stays?.[0]
    ? `${member.stays[0].city}, ${member.stays[0].country}`
    : remoteProfile?.location;

  if (!profile) {
    return (
      <PublicSiteShell language={language}>
        <div className="mx-auto max-w-lg py-16 text-center">
          <p className="text-sm text-muted-foreground">
            {ui.availabilityInvalid}
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex h-9 items-center rounded-md border border-input bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted"
          >
            {ui.availabilityBack}
          </Link>
        </div>
      </PublicSiteShell>
    );
  }

  const availability = teamAvailability(profile, clock);
  const daysLabel = profile.workingDays
    .map((day) => weekdayLabel(day))
    .join(" · ");

  return (
    <PublicSiteShell language={language}>
      <div className="mx-auto max-w-xl">
        <div className="rounded-lg border border-border bg-card p-6 shadow-card">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                {ui.availabilityTitle}
              </p>
              <h1 className="mt-2 text-2xl font-semibold tracking-tight">
                {profile.name}
              </h1>
              {location && (
                <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                  <MapPin className="size-3.5" />
                  {location}
                </p>
              )}
            </div>
            <Badge
              variant={availability.available ? "active" : "warning"}
              className="px-3 py-1"
            >
              {availability.available
                ? ui.availabilityNow
                : ui.availabilityLater}
            </Badge>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <div className="rounded-md border border-border bg-muted/30 p-4">
              <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <Clock className="size-3.5" />
                {ui.availabilityLocalTime}
              </p>
              <p className="mt-2 text-2xl font-semibold tabular-nums">
                {availability.localTime}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {profile.timezone}
              </p>
            </div>
            <div className="rounded-md border border-border bg-muted/30 p-4">
              <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <CalendarCheck2 className="size-3.5" />
                {ui.availabilityWorkingHours}
              </p>
              <p className="mt-2 text-lg font-semibold tabular-nums">
                {profile.workingHoursStart} - {profile.workingHoursEnd}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {daysLabel}
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-muted/20 px-3 py-2 text-xs text-muted-foreground">
            <span>{ui.availabilityTimezone}</span>
            <span className="tabular-nums">{profile.timezone}</span>
          </div>
          {visitorTimezone && (
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-muted/20 px-3 py-2 text-xs text-muted-foreground">
              <span>{ui.availabilityTimezone}</span>
              <span className="tabular-nums">{visitorTimezone}</span>
            </div>
          )}
        </div>

        <p className="mt-4 text-center text-xs text-muted-foreground">
          {ui.toolDisclaimer}
        </p>
      </div>
    </PublicSiteShell>
  );
}
