import type { TaxDeadline } from "./regional";
import { daysBetween } from "./stay-utils";
import type { DerivedAlert } from "./types";

export type ComplianceLevel = "good" | "watch" | "risk";
export type ComplianceReason =
  | "stay-ending"
  | "visa-expiring"
  | "budget-over"
  | "tax-deadline";

export interface ComplianceScoreResult {
  score: number;
  level: ComplianceLevel;
  reasons: ComplianceReason[];
}

export function complianceScore(
  alerts: DerivedAlert[],
  taxDeadline: TaxDeadline | null,
  today: string,
): ComplianceScoreResult {
  let score = 100;
  const reasons = new Set<ComplianceReason>();

  for (const alert of alerts) {
    if (alert.severity === "critical") {
      score -= 25;
    } else {
      score -= 10;
    }
    if (alert.kind === "visa-expiring") reasons.add("visa-expiring");
    if (alert.kind === "stay-ending") reasons.add("stay-ending");
    if (alert.kind === "budget-over") reasons.add("budget-over");
  }

  if (taxDeadline) {
    const days = daysBetween(today, taxDeadline.date);
    if (days <= 7) {
      score -= 20;
      reasons.add("tax-deadline");
    } else if (days <= 30) {
      score -= 10;
      reasons.add("tax-deadline");
    }
  }

  const clamped = Math.max(0, Math.min(100, score));
  return {
    score: clamped,
    level: clamped >= 80 ? "good" : clamped >= 50 ? "watch" : "risk",
    reasons: Array.from(reasons),
  };
}
