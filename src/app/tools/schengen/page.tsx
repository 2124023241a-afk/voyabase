import type { Metadata } from "next";

import { PageHeading } from "@/components/page-heading";
import { PublicSiteShell } from "@/components/public-site-shell";
import { SchengenCalculator } from "@/components/schengen-calculator";
import { messages } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Schengen 90/180 Calculator | Voyabase",
  description:
    "Count days inside any 180-day rolling window and see how many Schengen visa-free days remain. Free calculator for digital nomads.",
};

export default async function SchengenPage({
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
        path="/tools/schengen"
        label={ui.navTools}
        title={ui.schengenTitle}
        description={ui.toolsSchengenDesc}
      />

      <div className="mt-10">
        <SchengenCalculator language={language} />
      </div>
    </PublicSiteShell>
  );
}
