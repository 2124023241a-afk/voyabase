import type { Metadata } from "next";

import { PublicSiteShell } from "@/components/public-site-shell";
import { TravelerProfile } from "@/components/traveler-profile";

export const metadata: Metadata = {
  title: "My Travel Profile | Nomad OS",
  description:
    "City footprints, year route and travel stats in one shareable profile.",
};

export default function TravelerPage() {
  return (
    <PublicSiteShell>
      <TravelerProfile />
    </PublicSiteShell>
  );
}
