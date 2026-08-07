"use client";

import { ExternalLink } from "lucide-react";

import { messages } from "@/lib/i18n";
import { PARTNERS } from "@/lib/partners";
import type { Language } from "@/lib/types";

export function PartnerReferrals({ language }: { language: Language }) {
  const ui = messages(language);

  return (
    <section className="rounded-md border border-border bg-card p-4 shadow-card">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-muted-foreground">
          {ui.partnerProgram}
        </p>
        <ExternalLink className="size-3.5 text-muted-foreground" />
      </div>
      <ul className="mt-3 space-y-2.5">
        {PARTNERS.map((partner) => (
          <li key={partner.id}>
            <a
              href={partner.url}
              target="_blank"
              rel="noreferrer"
              className="flex items-start justify-between gap-2 text-sm hover:underline"
            >
              <span className="font-medium">{partner.name}</span>
              <span className="text-right text-xs text-muted-foreground">
                {ui[partner.taglineKey]}
              </span>
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-muted-foreground">
        {ui.partnerDisclaimer}
      </p>
    </section>
  );
}
