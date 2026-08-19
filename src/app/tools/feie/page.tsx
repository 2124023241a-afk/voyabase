import type { Metadata } from "next";

import { FeieCalculator } from "@/components/feie-calculator";
import { PageHeading } from "@/components/page-heading";
import { PublicSiteShell } from "@/components/public-site-shell";
import { messages } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "FEIE 330-Day Calculator | Voyabase",
  description:
    "Check any 12-month window against the 330-day physical presence test for the US foreign earned income exclusion. Free calculator for US digital nomads.",
};

export default async function FeiePage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}) {
  const params = await searchParams;
  const language =
    params.lang === "zh" || params.lang === "ja" ? params.lang : "en";
  const ui = messages(language);

  return (
    <PublicSiteShell language={language}>
      <PageHeading
        language={language}
        path="/tools/feie"
        label={ui.navTools}
        title={ui.feieToolTitle}
        description={ui.feieToolDesc}
      />

      <div className="mt-10">
        <FeieCalculator language={language} />
      </div>
    </PublicSiteShell>
  );
}
