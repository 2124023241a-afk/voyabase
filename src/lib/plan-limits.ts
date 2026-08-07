import type { NomadState } from "./data-store";
import type { Plan } from "./plan";
import type { Language, Transaction } from "./types";

export const FREE_STAY_LIMIT = 2;
export const FREE_TRANSACTION_LIMIT = 30;

export type PlanLimitReason = "stay-limit" | "transaction-limit";

export interface PlanLimitResult {
  allowed: boolean;
  reason?: PlanLimitReason;
  remaining: number;
}

export function canAddStay(
  state: NomadState,
  plan: Plan,
): PlanLimitResult {
  if (plan === "pro") return { allowed: true, remaining: Infinity };
  const used = state.stays.filter((stay) => !stay.sample).length;
  const remaining = Math.max(0, FREE_STAY_LIMIT - used);
  return {
    allowed: remaining > 0,
    reason: remaining > 0 ? undefined : "stay-limit",
    remaining,
  };
}

export function canAddTransaction(
  state: NomadState,
  plan: Plan,
): PlanLimitResult {
  const remaining = remainingTransactionQuota(state.transactions, plan);
  return {
    allowed: remaining > 0,
    reason: remaining > 0 ? undefined : "transaction-limit",
    remaining,
  };
}

export function remainingTransactionQuota(
  existing: Transaction[],
  plan: Plan,
): number {
  if (plan === "pro") return Infinity;
  const used = existing.filter((transaction) => !transaction.sample).length;
  return Math.max(0, FREE_TRANSACTION_LIMIT - used);
}

export function planUsage(state: NomadState) {
  return {
    stays: state.stays.filter((stay) => !stay.sample).length,
    transactions: state.transactions.filter(
      (transaction) => !transaction.sample,
    ).length,
    stayLimit: FREE_STAY_LIMIT,
    transactionLimit: FREE_TRANSACTION_LIMIT,
  };
}

export function formatPlanUsage(
  state: NomadState,
  language: Language,
): string {
  const usage = planUsage(state);
  if (language === "zh") {
    return `${usage.stays}/${usage.stayLimit} 停留 · ${usage.transactions}/${usage.transactionLimit} 交易`;
  }
  if (language === "ja") {
    return `滞在 ${usage.stays}/${usage.stayLimit} · 取引 ${usage.transactions}/${usage.transactionLimit}`;
  }
  return `${usage.stays}/${usage.stayLimit} stays · ${usage.transactions}/${usage.transactionLimit} transactions`;
}
