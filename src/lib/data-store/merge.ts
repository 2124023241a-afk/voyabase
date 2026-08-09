import type { NomadState } from "./types";

export function maxTimestamp(
  a: string | undefined,
  b: string | undefined,
): string {
  if (!a) return b ?? "";
  if (!b) return a;
  return a >= b ? a : b;
}

function pickNewer<T extends { updatedAt?: string }>(left: T, right: T): T {
  const leftTime = left.updatedAt ?? "";
  const rightTime = right.updatedAt ?? "";
  if (rightTime > leftTime) return right;
  return left;
}

function mergeById<T extends { id: string; updatedAt?: string }>(
  left: T[],
  right: T[],
): T[] {
  const merged = new Map<string, T>();
  for (const item of left) merged.set(item.id, item);
  for (const item of right) {
    const existing = merged.get(item.id);
    merged.set(item.id, existing ? pickNewer(existing, item) : item);
  }
  return Array.from(merged.values());
}

export function mergeStates(local: NomadState, remote: NomadState): NomadState {
  const localSettingsTime = local.settings.updatedAt ?? "";
  const remoteSettingsTime = remote.settings.updatedAt ?? "";
  const newerSettings =
    localSettingsTime !== remoteSettingsTime
      ? localSettingsTime > remoteSettingsTime
        ? local.settings
        : remote.settings
      : (local.updatedAt ?? "") >= (remote.updatedAt ?? "")
        ? local.settings
        : remote.settings;
  const deletedStayIds = Array.from(
    new Set([...(local.deletedStayIds ?? []), ...(remote.deletedStayIds ?? [])]),
  );
  const deletedTransactionIds = Array.from(
    new Set([
      ...(local.deletedTransactionIds ?? []),
      ...(remote.deletedTransactionIds ?? []),
    ]),
  );

  return {
    version: Math.max(local.version, remote.version),
    updatedAt: maxTimestamp(local.updatedAt, remote.updatedAt),
    deletedStayIds,
    deletedTransactionIds,
    stays: mergeById(local.stays, remote.stays).filter(
      (stay) => !deletedStayIds.includes(stay.id),
    ),
    transactions: mergeById(local.transactions, remote.transactions).filter(
      (transaction) => !deletedTransactionIds.includes(transaction.id),
    ),
    settings: newerSettings,
  };
}
