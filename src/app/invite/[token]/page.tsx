import type { Metadata } from "next";

import { InviteView } from "@/components/invite-view";

export const metadata: Metadata = {
  title: "Join organization · Nomad OS",
  description:
    "Choose which compliance fields to share with your employer on Nomad OS.",
};

interface InvitePageProps {
  params: Promise<{ token: string }>;
}

export default async function InvitePage({ params }: InvitePageProps) {
  const { token } = await params;
  let safeToken = token;
  try {
    safeToken = decodeURIComponent(token);
  } catch {
    safeToken = token;
  }
  return <InviteView token={safeToken} />;
}
