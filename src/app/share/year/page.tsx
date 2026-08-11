import type { Metadata } from "next";

import { PublicSiteShell } from "@/components/public-site-shell";
import { ShareYearReport } from "@/components/share-year-report";

export const metadata: Metadata = {
  title: "Travel Year in Review | Voyabase",
  description:
    "A shareable snapshot of countries visited, nights abroad and top destinations from your Voyabase workbench.",
};

export default function ShareYearPage() {
  return (
    <PublicSiteShell>
      <ShareYearReport language="en" />
    </PublicSiteShell>
  );
}
