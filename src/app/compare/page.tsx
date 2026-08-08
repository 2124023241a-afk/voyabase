import type { Metadata } from "next";

import { CityCompare } from "@/components/city-compare";
import { PublicSiteShell } from "@/components/public-site-shell";

export const metadata: Metadata = {
  title: "Nomad City Comparison | Nomad OS",
  description:
    "Compare Chiang Mai, Lisbon, Tokyo, Bangkok, Canggu, Mexico City, Bogotá, George Town and Istanbul across cost, internet, season and monthly budget.",
};

export default function ComparePage() {
  return (
    <PublicSiteShell>
      <CityCompare language="en" />
    </PublicSiteShell>
  );
}
