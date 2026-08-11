"use client";

import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";

import { LoadingScreen } from "@/components/loading-screen";
import { PublicSiteShell } from "@/components/public-site-shell";
import { Button } from "@/components/ui/button";
import { useNomadData } from "@/hooks/use-nomad-data";
import type { SharedField } from "@/lib/types";

interface InviteData {
  organization?: {
    id: string;
    name: string;
    ownerEmail?: string;
  };
  invite?: {
    email: string;
    expiresAt: string;
  };
}

const FIELD_ORDER: SharedField[] = [
  "timezone",
  "region",
  "stays",
  "visa",
  "tax",
  "availability",
];

export function InviteView({ token }: { token: string }) {
  const { state, language, ui, accessToken } = useNomadData();
  const [invite, setInvite] = useState<InviteData | null>(null);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<SharedField[]>(FIELD_ORDER);
  const [accepted, setAccepted] = useState(false);

  useEffect(() => {
    if (!accessToken) return;
    let cancelled = false;
    void fetch(`/api/team/invites/${encodeURIComponent(token)}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    })
      .then(async (response) => {
        const data = (await response.json()) as InviteData & {
          code?: string;
        };
        if (!cancelled) {
          if (response.ok) {
            setInvite(data);
          } else {
            setError(
              data.code === "INVITE_EXPIRED"
                ? ui.inviteExpired
                : ui.teamRemoteError,
            );
          }
        }
      })
      .catch(() => {
        if (!cancelled) setError(ui.teamRemoteError);
      });
    return () => {
      cancelled = true;
    };
  }, [accessToken, token, ui]);

  if (!state) return <LoadingScreen />;

  if (!accessToken) {
    return (
      <PublicSiteShell language={language}>
        <div className="mx-auto max-w-lg py-16 text-center">
          <p className="text-sm text-muted-foreground">
            {ui.inviteSignInRequired}
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex h-9 items-center rounded-md border border-input bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted"
          >
            {ui.inviteBack}
          </Link>
        </div>
      </PublicSiteShell>
    );
  }

  const sharedFieldLabels: Record<SharedField, string> = {
    timezone: ui.teamSharedFieldTimezone,
    region: ui.teamSharedFieldRegion,
    stays: ui.teamSharedFieldStays,
    visa: ui.teamSharedFieldVisa,
    tax: ui.teamSharedFieldTax,
    availability: ui.teamSharedFieldAvailability,
  };

  function toggle(field: SharedField) {
    setSelected((current) =>
      current.includes(field)
        ? current.filter((item) => item !== field)
        : [...current, field],
    );
  }

  async function accept() {
    if (!accessToken) return;
    const response = await fetch(
      `/api/team/invites/${encodeURIComponent(token)}/accept`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ sharedFields: selected }),
      },
    );
    if (response.ok) {
      setAccepted(true);
    } else {
      setError(ui.inviteExpired);
    }
  }

  if (error) {
    return (
      <PublicSiteShell language={language}>
        <div className="mx-auto max-w-lg py-16 text-center">
          <p className="text-sm text-muted-foreground">{error}</p>
          <Link
            href="/"
            className="mt-6 inline-flex h-9 items-center rounded-md border border-input bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted"
          >
            {ui.inviteBack}
          </Link>
        </div>
      </PublicSiteShell>
    );
  }

  if (!invite?.organization) {
    return (
      <PublicSiteShell language={language}>
        <div className="py-16 text-center text-sm text-muted-foreground">
          {ui.teamRemoteLoading}
        </div>
      </PublicSiteShell>
    );
  }

  return (
    <PublicSiteShell language={language}>
      <div className="mx-auto max-w-xl">
        <div className="rounded-lg border border-border bg-card p-6 shadow-card">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-1 size-5 text-emerald-700" />
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                {ui.inviteTitle}
              </p>
              <h1 className="mt-1 text-2xl font-semibold tracking-tight">
                {invite.organization.name}
              </h1>
              {invite.organization.ownerEmail && (
                <p className="mt-1 text-sm text-muted-foreground">
                  {ui.inviteFrom} · {invite.organization.ownerEmail}
                </p>
              )}
              {invite.invite?.email && (
                <p className="mt-1 text-sm text-muted-foreground">
                  {invite.invite.email}
                </p>
              )}
            </div>
          </div>

          <div className="mt-6">
            <h2 className="text-sm font-semibold">
              {ui.inviteSharedTitle}
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              {ui.inviteSharedHint}
            </p>
            <div className="mt-4 grid gap-2">
              {FIELD_ORDER.map((field) => (
                <label
                  key={field}
                  className="flex items-center gap-3 rounded-md border border-border bg-muted/20 px-3 py-2.5 text-sm"
                >
                  <input
                    type="checkbox"
                    checked={selected.includes(field)}
                    onChange={() => toggle(field)}
                    className="size-4 accent-foreground"
                  />
                  {sharedFieldLabels[field]}
                </label>
              ))}
            </div>
            <p className="mt-4 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs text-emerald-800">
              {ui.inviteNeverShare}
            </p>
          </div>

          {accepted ? (
            <div className="mt-6 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
              {ui.inviteAccepted}
              <Link
                href="/team"
                className="ml-3 inline-flex underline"
              >
                {ui.navTeam}
              </Link>
            </div>
          ) : accessToken ? (
            <Button className="mt-6 w-full" onClick={() => void accept()}>
              {ui.inviteAccept}
            </Button>
          ) : (
            <div className="mt-6 rounded-md border border-border bg-muted/30 px-4 py-3 text-sm text-muted-foreground">
              {ui.inviteSignInRequired}
              <Link href="/" className="ml-2 underline">
                {ui.inviteBack}
              </Link>
            </div>
          )}
        </div>
      </div>
    </PublicSiteShell>
  );
}
