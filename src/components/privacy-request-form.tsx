"use client";

import { useState } from "react";
import { Loader2, ShieldCheck } from "lucide-react";

import { messages } from "@/lib/i18n";
import type { Language } from "@/lib/types";

const REQUEST_KEYS = [
  "access",
  "rectification",
  "erasure",
  "restriction",
  "portability",
  "objection",
  "ccpa-delete",
  "other",
] as const;

interface PrivacyRequestFormProps {
  language: Language;
  supportEmail: string;
}

export function PrivacyRequestForm({
  language,
  supportEmail,
}: PrivacyRequestFormProps) {
  const ui = messages(language);
  const [email, setEmail] = useState("");
  const [requestType, setRequestType] = useState<string>("access");
  const [details, setDetails] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const requestLabels: Record<(typeof REQUEST_KEYS)[number], string> = {
    access: ui.privacyRequestAccess,
    rectification: ui.privacyRequestRectification,
    erasure: ui.privacyRequestErasure,
    restriction: ui.privacyRequestRestriction,
    portability: ui.privacyRequestPortability,
    objection: ui.privacyRequestObjection,
    "ccpa-delete": ui.privacyRequestCcpaDelete,
    other: ui.privacyRequestOther,
  };

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setMessage(null);
    setError(null);
    try {
      const response = await fetch("/api/privacy/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, requestType, details }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        reference?: string;
      };
      if (!response.ok || !data.ok) {
        setError(
          ui.privacyFormError.replace("{email}", supportEmail),
        );
        return;
      }
      setMessage(
        ui.privacyFormSuccess
          .replace("{reference}", data.reference ?? "")
          .replace("{email}", email),
      );
      setDetails("");
    } catch {
      setError(ui.privacyFormNetworkError);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={submit}
      className="mt-4 space-y-3 rounded-lg border border-border bg-card p-4"
    >
      <div className="flex items-center gap-2 text-sm font-medium">
        <ShieldCheck className="size-4" />
        {ui.privacyFormTitle}
      </div>
      <input
        type="email"
        required
        placeholder={ui.privacyFormEmailPlaceholder}
        aria-label={ui.privacyFormEmailPlaceholder}
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
      />
      <select
        value={requestType}
        onChange={(event) => setRequestType(event.target.value)}
        aria-label={ui.privacyFormTypeLabel}
        className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
      >
        {REQUEST_KEYS.map((key) => (
          <option key={key} value={key}>
            {requestLabels[key]}
          </option>
        ))}
      </select>
      <textarea
        value={details}
        onChange={(event) => setDetails(event.target.value)}
        placeholder={ui.privacyFormDetailsPlaceholder}
        aria-label={ui.privacyFormDetailsPlaceholder}
        rows={3}
        className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
      />
      <button
        type="submit"
        disabled={loading || !email}
        className="inline-flex h-9 items-center justify-center gap-2 rounded-md bg-foreground px-4 text-sm font-medium text-background disabled:opacity-50"
      >
        {loading && <Loader2 className="size-4 animate-spin" />}
        {ui.privacyFormSubmit}
      </button>
      {message && (
        <p className="text-sm text-green-700 dark:text-green-400">{message}</p>
      )}
      {error && (
        <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
      )}
    </form>
  );
}
