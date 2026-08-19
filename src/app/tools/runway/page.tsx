import type { Metadata } from "next";

import { PageHeading } from "@/components/page-heading";
import { PublicSiteShell } from "@/components/public-site-shell";
import { RunwayCalculator } from "@/components/runway-calculator";
import { messages } from "@/lib/i18n";
import type { Language } from "@/lib/types";

export const metadata: Metadata = {
  title: "Financial Runway Calculator for Digital Nomads | Voyabase",
  description:
    "Calculate how long your savings last based on monthly spending. Free financial runway tool for digital nomads.",
};

export default async function RunwayPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}) {
  const params = await searchParams;
  const language: Language =
    params.lang === "zh" || params.lang === "ja" ? params.lang : "en";
  const ui = messages(language);

  return (
    <PublicSiteShell language={language}>
      <PageHeading
        language={language}
        path="/tools/runway"
        label={ui.navTools}
        title={ui.runwayTitle}
        description={ui.runwayHint}
      />

      <div className="mt-10">
        <RunwayCalculator
          language={language}
          today={new Date().toISOString().slice(0, 10)}
        />
      </div>
    </PublicSiteShell>
  );
}
