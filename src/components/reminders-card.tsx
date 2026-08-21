"use client";

import { useState } from "react";
import { BellRing, CalendarClock, Copy, Mail, Check, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RuleVerifiedHint } from "@/components/rule-verified-hint";
import { formatDate } from "@/lib/format";
import { messages } from "@/lib/i18n";
import { nextTaxDeadline } from "@/lib/regional";
import { regionTaxRuleInfo } from "@/lib/rule-sources";
import { daysBetween } from "@/lib/stay-utils";
import type { DerivedAlert, Language, Region } from "@/lib/types";

interface RemindersCardProps {
  region: Region;
  today: string;
  displayTimezone: string;
  language: Language;
  alerts: DerivedAlert[];
  reminderEmail?: string;
  onSendEmail: (
    to: string,
    subject: string,
    text: string,
  ) => Promise<{ ok: boolean; code?: string }>;
}

export function RemindersCard({
  region,
  today,
  displayTimezone,
  language,
  alerts,
  reminderEmail,
  onSendEmail,
}: RemindersCardProps) {
  const ui = messages(language);
  const [copied, setCopied] = useState(false);
  const [email, setEmail] = useState(reminderEmail ?? "");
  const [sending, setSending] = useState(false);
  const [sendStatus, setSendStatus] = useState<
    "idle" | "sent" | "failed" | "not-configured"
  >("idle");
  const deadline = nextTaxDeadline(region, today);

  function digestText(): string {
    const lines = [
      `Voyabase · ${ui.appSubtitle}`,
      `${ui.today}: ${formatDate(today, language)} (${displayTimezone})`,
    ];
    if (deadline) {
      lines.push(
        `${ui.nextTaxDeadline}: ${formatDate(deadline.date, language)} (${
          deadline.kind === "quarterly-payment"
            ? ui.quarterlyEstimate
            : ui.taxFilingWindow
        })`,
      );
    }
    for (const alert of alerts) {
      lines.push(
        `• ${
          alert.kind === "visa-expiring"
            ? `${ui.visaExpiring} · ${alert.days} ${ui.days}`
            : alert.kind === "budget-over"
              ? `${ui.overBudget} · ${alert.days}%`
              : `${ui.stayEnding} · ${alert.days} ${ui.days}`
        }`,
      );
    }
    return lines.join("\n");
  }

  async function handleCopy() {
    await navigator.clipboard.writeText(digestText());
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  async function handleSendEmail() {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setSendStatus("failed");
      return;
    }
    setSending(true);
    const result = await onSendEmail(
      email.trim(),
      `Voyabase · ${ui.taxReminders}`,
      digestText(),
    );
    setSending(false);
    if (result.ok) {
      setSendStatus("sent");
    } else if (result.code === "EMAIL_NOT_CONFIGURED") {
      setSendStatus("not-configured");
    } else {
      setSendStatus("failed");
    }
  }

  return (
    <section className="rounded-md border border-border bg-card p-4 shadow-card">
      <div className="flex items-center gap-2">
        <CalendarClock className="size-4 text-muted-foreground" />
        <p className="text-xs font-medium text-muted-foreground">
          {ui.taxReminders}
        </p>
      </div>

      <div className="mt-3 space-y-2 text-sm">
        {deadline ? (
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate font-medium">
                {deadline.kind === "quarterly-payment"
                  ? ui.quarterlyEstimate
                  : ui.taxFilingWindow}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {formatDate(deadline.date, language)}
              </p>
            </div>
            <span className="shrink-0 font-medium tabular-nums">
              {daysBetween(today, deadline.date)} {ui.days}
            </span>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">{ui.noAlerts}</p>
        )}
      </div>

      <div className="mt-3 flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          className="min-w-28"
          onClick={handleCopy}
        >
          {copied ? (
            <Check className="size-4" />
          ) : (
            <Copy className="size-4" />
          )}
          {copied ? ui.digestCopied : ui.copyDigest}
        </Button>
        {alerts.length > 0 && (
          <BellRing className="ml-auto size-4 text-amber-600" />
        )}
      </div>

      <div className="mt-3 grid gap-2">
        <Label htmlFor="reminder-email">{ui.reminderEmail}</Label>
        <div className="flex gap-2">
          <Input
            id="reminder-email"
            type="email"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setSendStatus("idle");
            }}
            placeholder="you@example.com"
          />
          <Button
            variant="outline"
            size="sm"
            onClick={() => void handleSendEmail()}
            disabled={sending}
          >
            {sending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Mail className="size-4" />
            )}
            {ui.sendReminderEmail}
          </Button>
        </div>
        <div className="min-h-4 text-xs">
          {sendStatus === "sent" && (
            <p className="font-medium text-emerald-700">{ui.emailSent}</p>
          )}
          {sendStatus === "failed" && (
            <p className="text-destructive">{ui.invalidEmail}</p>
          )}
          {sendStatus === "not-configured" && (
            <p className="text-muted-foreground">
              {ui.emailNotConfigured}
            </p>
          )}
        </div>
      </div>

      <div className="mt-3">
        <RuleVerifiedHint
          info={regionTaxRuleInfo(region)}
          language={language}
        />
      </div>
    </section>
  );
}
