export const SYNC_OUTBOX_KEY = "voyabase:sync-outbox:v1";

const OUTBOX_VERSION = 1;
const MAX_PENDING_MUTATIONS = 500;

export type SyncMutationKind =
  | "replace-state"
  | "save-stay"
  | "delete-stay"
  | "save-transaction"
  | "delete-transaction"
  | "save-settings"
  | "save-organization"
  | "save-member"
  | "delete-member";

export interface SyncOutboxSnapshot {
  pendingCount: number;
  oldestQueuedAt?: string;
  lastSyncedAt?: string;
  hasError: boolean;
}

export type SyncOutboxStorage = Pick<
  Storage,
  "getItem" | "setItem" | "removeItem"
>;

interface PendingMutation {
  sequence: number;
  kind: SyncMutationKind;
  entityId?: string;
  queuedAt: string;
}

interface SerializedOutbox {
  version: number;
  sequence: number;
  pending: PendingMutation[];
  lastSyncedAt?: string;
  lastError?: string;
}

const MUTATION_KINDS = new Set<SyncMutationKind>([
  "replace-state",
  "save-stay",
  "delete-stay",
  "save-transaction",
  "delete-transaction",
  "save-settings",
  "save-organization",
  "save-member",
  "delete-member",
]);

function browserStorage(): SyncOutboxStorage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isMutationKind(value: unknown): value is SyncMutationKind {
  return typeof value === "string" && MUTATION_KINDS.has(value as SyncMutationKind);
}

function readMutation(value: unknown): PendingMutation | null {
  if (!isRecord(value)) return null;
  if (
    typeof value.sequence !== "number" ||
    !Number.isSafeInteger(value.sequence) ||
    value.sequence < 1
  ) {
    return null;
  }
  if (!isMutationKind(value.kind) || typeof value.queuedAt !== "string") {
    return null;
  }
  return {
    sequence: value.sequence,
    kind: value.kind,
    entityId: typeof value.entityId === "string" ? value.entityId : undefined,
    queuedAt: value.queuedAt,
  };
}

function readSerializedOutbox(raw: string | null): SerializedOutbox | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed) || parsed.version !== OUTBOX_VERSION) return null;
    const pending = Array.isArray(parsed.pending)
      ? parsed.pending
          .map(readMutation)
          .filter((item): item is PendingMutation => item !== null)
      : [];
    const storedSequence =
      typeof parsed.sequence === "number" &&
      Number.isSafeInteger(parsed.sequence) &&
      parsed.sequence > 0
        ? parsed.sequence
        : 0;
    const pendingSequence = pending.reduce(
      (max, item) => Math.max(max, item.sequence),
      0,
    );
    return {
      version: OUTBOX_VERSION,
      sequence: Math.max(storedSequence, pendingSequence),
      pending: pending.slice(-MAX_PENDING_MUTATIONS),
      lastSyncedAt:
        typeof parsed.lastSyncedAt === "string"
          ? parsed.lastSyncedAt
          : undefined,
      lastError:
        typeof parsed.lastError === "string" ? parsed.lastError : undefined,
    };
  } catch {
    return null;
  }
}

export class SyncOutbox {
  private sequence = 0;
  private pending: PendingMutation[] = [];
  private lastSyncedAt?: string;
  private lastError?: string;

  constructor(private storage: SyncOutboxStorage | null = browserStorage()) {
    const persisted = readSerializedOutbox(storage?.getItem(SYNC_OUTBOX_KEY) ?? null);
    if (!persisted) return;
    this.sequence = persisted.sequence;
    this.pending = persisted.pending;
    this.lastSyncedAt = persisted.lastSyncedAt;
    this.lastError = persisted.lastError;
  }

  reload(): void {
    const persisted = readSerializedOutbox(
      this.storage?.getItem(SYNC_OUTBOX_KEY) ?? null,
    );
    if (!persisted) return;
    this.sequence = Math.max(this.sequence, persisted.sequence);
    this.pending = persisted.pending;
    this.lastSyncedAt = persisted.lastSyncedAt;
    this.lastError = persisted.lastError;
  }

  enqueue(kind: SyncMutationKind, entityId?: string): number {
    this.reload();
    const mutation: PendingMutation = {
      sequence: ++this.sequence,
      kind,
      entityId,
      queuedAt: new Date().toISOString(),
    };
    this.pending.push(mutation);
    if (this.pending.length > MAX_PENDING_MUTATIONS) {
      this.pending.splice(0, this.pending.length - MAX_PENDING_MUTATIONS);
    }
    this.persist();
    return mutation.sequence;
  }

  pendingThrough(): number {
    return this.pending.at(-1)?.sequence ?? 0;
  }

  complete(throughSequence: number, syncedAt = new Date().toISOString()): void {
    this.reload();
    if (throughSequence > 0) {
      this.pending = this.pending.filter(
        (mutation) => mutation.sequence > throughSequence,
      );
    }
    this.lastSyncedAt = syncedAt;
    this.lastError = undefined;
    this.persist();
  }

  fail(message = "sync-failed"): void {
    this.reload();
    this.lastError = message;
    this.persist();
  }

  snapshot(): SyncOutboxSnapshot {
    return {
      pendingCount: this.pending.length,
      oldestQueuedAt: this.pending[0]?.queuedAt,
      lastSyncedAt: this.lastSyncedAt,
      hasError: Boolean(this.lastError),
    };
  }

  private persist(): void {
    if (!this.storage) return;
    try {
      const payload: SerializedOutbox = {
        version: OUTBOX_VERSION,
        sequence: this.sequence,
        pending: this.pending,
        lastSyncedAt: this.lastSyncedAt,
        lastError: this.lastError,
      };
      this.storage.setItem(SYNC_OUTBOX_KEY, JSON.stringify(payload));
    } catch {
      // Storage failures must not block local-first writes.
    }
  }
}
