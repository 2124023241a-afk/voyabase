"use client";

import { Crown, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { track } from "@/lib/analytics";
import { messages } from "@/lib/i18n";
import type { Language } from "@/lib/types";

interface UpgradeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  language: Language;
  checkoutEnabled: boolean;
  accessToken?: string | null;
  customerEmail?: string;
  onDemoUpgrade: () => void;
}

export function UpgradeDialog({
  open,
  onOpenChange,
  language,
  checkoutEnabled,
  accessToken,
  customerEmail,
  onDemoUpgrade,
}: UpgradeDialogProps) {
  const ui = messages(language);

  const values = [
    ui.proFeatureUnlimited,
    ui.proFeatureActualDays,
    ui.proFeatureThresholdDate,
    ui.proFeatureFeie,
    ui.proFeatureResidency,
    ui.proFeatureCsv,
    ui.proFeatureReports,
  ];

  async function handleUpgrade() {
    if (!checkoutEnabled) {
      track("checkout_started", { mode: "demo" });
      onDemoUpgrade();
      onOpenChange(false);
      return;
    }
    track("checkout_started", {
      mode: process.env.NEXT_PUBLIC_CREEM_CHECKOUT_PRO ? "creem" : "stripe",
    });
    const response = await fetch("/api/checkout", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(accessToken
          ? { Authorization: `Bearer ${accessToken}` }
          : {}),
      },
      body: JSON.stringify({ email: customerEmail || undefined }),
    });
    const data = (await response.json().catch(() => ({}))) as {
      url?: string;
    };
    if (data.url) window.location.href = data.url;
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Crown className="size-4 text-amber-600" />
            {ui.upgradePro}
          </DialogTitle>
          <DialogDescription>{ui.upgradeHint}</DialogDescription>
        </DialogHeader>
        <ul className="space-y-2 text-sm">
          {values.map((value) => (
            <li key={value} className="flex items-start gap-2">
              <Sparkles className="mt-0.5 size-4 shrink-0 text-amber-600" />
              {value}
            </li>
          ))}
        </ul>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {ui.cancel}
          </Button>
          <Button onClick={() => void handleUpgrade()}>
            <Crown className="size-4" />
            {checkoutEnabled ? ui.upgradePro : ui.demoUpgrade}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
