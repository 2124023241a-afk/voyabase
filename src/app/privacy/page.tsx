import Link from "next/link";

import { PublicSiteShell } from "@/components/public-site-shell";
import { ToolLanguageSwitch } from "@/components/tool-language-switch";
import { PrivacyRequestForm } from "@/components/privacy-request-form";
import { messages } from "@/lib/i18n";
import { siteConfig } from "@/lib/site-config";
import type { Language } from "@/lib/types";

export default async function PrivacyPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}) {
  const params = await searchParams;
  const language: Language =
    params.lang === "zh" || params.lang === "ja" ? params.lang : "en";
  const ui = messages(language);
  const config = siteConfig();

  return (
    <PublicSiteShell language={language}>
      <div className="mx-auto w-full max-w-3xl">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold">{ui.legalPrivacyTitle}</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {ui.legalUpdated}
            </p>
          </div>
          <ToolLanguageSwitch language={language} path="/privacy" />
        </div>
        <div className="mt-6 space-y-4 text-sm leading-6">
          <p>{ui.legalPrivacyBody1}</p>
          <p>{ui.legalPrivacyBody2}</p>
          <p>{ui.legalPrivacyBody3}</p>
          <p>{ui.legalPrivacyBody4}</p>
          <p>{ui.legalPrivacyBody5}</p>
          <p>{ui.legalPrivacyBody6}</p>
          <div className="rounded-md border border-border bg-muted/30 p-4">
            <p className="font-medium">{ui.legalController}</p>
            <p className="mt-1 text-muted-foreground">{config.legalEntity}</p>
            <p className="mt-3 font-medium">{ui.legalContact}</p>
            <a
              href={`mailto:${config.supportEmail}`}
              className="mt-1 inline-block text-foreground underline"
            >
              {config.supportEmail}
            </a>
            <p className="mt-3 font-medium">{ui.legalDomain}</p>
            <a
              href={config.appUrl}
              className="mt-1 inline-block text-foreground underline"
            >
              {config.appUrl}
            </a>
          </div>
          <PrivacyRequestForm language={language} supportEmail={config.supportEmail} />
        </div>
        <Link
          href="/"
          className="mt-8 inline-block text-sm font-medium underline"
        >
          {ui.legalBack}
        </Link>
      </div>
    </PublicSiteShell>
  );
}
