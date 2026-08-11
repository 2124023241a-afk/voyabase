import type { Metadata } from "next";

import { AvailabilityView } from "@/components/availability-view";

export const metadata: Metadata = {
  title: "Availability · Nomad OS",
  description:
    "Check a remote team member's working hours in their local timezone.",
};

interface AvailabilityPageProps {
  params: Promise<{ token: string }>;
}

export default async function AvailabilityPage({
  params,
}: AvailabilityPageProps) {
  const { token } = await params;
  let safeToken = token;
  try {
    safeToken = decodeURIComponent(token);
  } catch {
    safeToken = token;
  }
  return <AvailabilityView token={safeToken} />;
}
