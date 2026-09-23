import type { SupabaseClient } from "@supabase/supabase-js";

import type {
  Organization,
  Settings,
  Stay,
  TeamMember,
  Transaction,
} from "../types";
import { LocalStorageDataStore, migrateState } from "./local";
import { mergeStates } from "./merge";
import {
  SYNC_OUTBOX_KEY,
  SyncOutbox,
  type SyncMutationKind,
} from "./outbox";
import type {
  DataStore,
  NomadState,
  SyncSnapshot,
} from "./types";

interface RemoteSnapshot {
  state: NomadState;
  updatedAt: string;
}

interface LockManagerLike {
  request<T>(name: string, callback: () => Promise<T>): Promise<T>;
}

export class SupabaseDataStore implements DataStore {
  private listeners = new Set<() => void>();
  private syncListeners = new Set<(snapshot: SyncSnapshot) => void>();
  private pendingFlush: Promise<boolean> | null = null;
  private flushTimer: ReturnType<typeof setTimeout> | null = null;
  private outbox = new SyncOutbox();
  private dirty = this.outbox.snapshot().pendingCount > 0;
  private syncing = false;

  constructor(
    private client: SupabaseClient,
    private local: DataStore = new LocalStorageDataStore(),
  ) {
    if (typeof window !== "undefined") {
      window.addEventListener("storage", this.handleStorage);
    }
  }

  private handleStorage = (event: StorageEvent) => {
    if (event.key !== SYNC_OUTBOX_KEY) return;
    this.outbox.reload();
    this.dirty = this.outbox.pendingThrough() > 0;
    this.emitSync();
    if (this.dirty) this.scheduleFlush();
  };

  private async currentUserId(): Promise<string | null> {
    try {
      const { data } = await this.client.auth.getSession();
      return data.session?.user.id ?? null;
    } catch {
      return null;
    }
  }

  private async remoteSnapshot(
    userId: string,
  ): Promise<RemoteSnapshot | null> {
    const { data } = await this.client
      .from("user_state")
      .select("state, updated_at")
      .eq("user_id", userId)
      .maybeSingle();
    if (!data?.state) return null;
    return {
      state: migrateState(data.state as NomadState),
      updatedAt: String(data.updated_at ?? ""),
    };
  }

  private async pushState(
    userId: string,
    state: NomadState,
    expectedUpdatedAt?: string,
  ): Promise<void> {
    const now = new Date().toISOString();
    const payload = { user_id: userId, state, updated_at: now };
    const table = this.client.from("user_state");

    if (!expectedUpdatedAt) {
      const { error } = await table.upsert(payload);
      if (error) throw error;
      return;
    }

    const { data, error } = await table
      .update(payload)
      .eq("user_id", userId)
      .eq("updated_at", expectedUpdatedAt)
      .select("user_id");
    if (error) throw error;
    if (data && data.length > 0) return;

    const latest = await this.remoteSnapshot(userId);
    if (!latest) {
      const { error: insertError } = await table.upsert(payload);
      if (insertError) throw insertError;
      return;
    }

    const merged = mergeStates(await this.local.getState(), latest.state);
    await this.local.replaceState(merged);
    this.listeners.forEach((listener) => listener());
    await this.pushState(userId, merged, latest.updatedAt);
  }

  private emitSync(): void {
    const snapshot = this.getSyncSnapshot();
    this.syncListeners.forEach((listener) => listener(snapshot));
  }

  private setSyncing(syncing: boolean): void {
    if (this.syncing === syncing) return;
    this.syncing = syncing;
    this.emitSync();
  }

  private enqueuePush(kind: SyncMutationKind, entityId?: string): void {
    this.dirty = true;
    this.outbox.enqueue(kind, entityId);
    this.emitSync();
    this.scheduleFlush();
  }

  private scheduleFlush(): void {
    if (this.pendingFlush || this.flushTimer) return;
    this.flushTimer = setTimeout(() => {
      this.flushTimer = null;
      this.outbox.reload();
      if (!this.dirty && this.outbox.pendingThrough() === 0) return;
      void this.startFlush();
    }, 0);
  }

  private async withSyncLock<T>(task: () => Promise<T>): Promise<T> {
    if (typeof navigator === "undefined") return task();
    const locks = (navigator as Navigator & { locks?: LockManagerLike }).locks;
    if (!locks) return task();
    return locks.request("voyabase:sync", task);
  }

  private startFlush(): Promise<boolean> {
    if (this.pendingFlush) return this.pendingFlush;
    const flush = this.withSyncLock(() => this.flushLoop());
    this.pendingFlush = flush.finally(() => {
      this.pendingFlush = null;
    });
    return this.pendingFlush;
  }

  private async flushLoop(): Promise<boolean> {
    const ownsSyncState = !this.syncing;
    if (ownsSyncState) this.setSyncing(true);
    try {
      while (true) {
        this.outbox.reload();
        if (!this.dirty && this.outbox.pendingThrough() === 0) break;
        const throughSequence = this.outbox.pendingThrough();
        if (throughSequence === 0) {
          this.dirty = false;
          break;
        }
        this.dirty = false;
        try {
          const userId = await this.currentUserId();
          if (!userId) return false;
          const state = await this.local.getState();
          const remote = await this.remoteSnapshot(userId);
          await this.pushState(userId, state, remote?.updatedAt);
          this.outbox.complete(throughSequence);
          this.emitSync();
        } catch {
          this.dirty = true;
          this.outbox.fail();
          this.emitSync();
          return false;
        }
      }
      return this.outbox.snapshot().pendingCount === 0;
    } finally {
      if (ownsSyncState) this.setSyncing(false);
    }
  }

  private async runPendingFlush(): Promise<boolean> {
    if (this.flushTimer) {
      clearTimeout(this.flushTimer);
      this.flushTimer = null;
    }
    if (this.pendingFlush) await this.pendingFlush;
    this.outbox.reload();
    if (!this.dirty && this.outbox.pendingThrough() === 0) return true;
    await this.startFlush();
    return this.outbox.snapshot().pendingCount === 0;
  }

  async getState(): Promise<NomadState> {
    const local = await this.local.getState();
    try {
      const userId = await this.currentUserId();
      if (!userId) return local;
      this.outbox.reload();
      const throughSequence = this.outbox.pendingThrough();
      const remote = await this.remoteSnapshot(userId);
      if (!remote) {
        await this.pushState(userId, local);
        this.outbox.complete(throughSequence);
        this.emitSync();
        return local;
      }
      const merged = mergeStates(local, remote.state);
      await this.local.replaceState(merged);
      if (merged.updatedAt !== remote.state.updatedAt) {
        await this.pushState(userId, merged, remote.updatedAt);
      }
      this.outbox.complete(throughSequence);
      this.emitSync();
      return merged;
    } catch {
      return local;
    }
  }

  async replaceState(state: NomadState): Promise<void> {
    await this.local.replaceState(state);
    this.enqueuePush("replace-state");
  }

  async saveStay(stay: Stay): Promise<void> {
    await this.local.saveStay(stay);
    this.enqueuePush("save-stay", stay.id);
  }

  async deleteStay(id: string): Promise<void> {
    await this.local.deleteStay(id);
    this.enqueuePush("delete-stay", id);
  }

  async saveTransaction(transaction: Transaction): Promise<void> {
    await this.local.saveTransaction(transaction);
    this.enqueuePush("save-transaction", transaction.id);
  }

  async deleteTransaction(id: string): Promise<void> {
    await this.local.deleteTransaction(id);
    this.enqueuePush("delete-transaction", id);
  }

  async saveSettings(settings: Settings): Promise<void> {
    await this.local.saveSettings(settings);
    this.enqueuePush("save-settings");
  }

  async saveOrganization(organization: Organization): Promise<void> {
    await this.local.saveOrganization(organization);
    this.enqueuePush("save-organization", organization.id);
  }

  async saveTeamMember(member: TeamMember): Promise<void> {
    await this.local.saveTeamMember(member);
    this.enqueuePush("save-member", member.id);
  }

  async deleteTeamMember(id: string): Promise<void> {
    await this.local.deleteTeamMember(id);
    this.enqueuePush("delete-member", id);
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    const unsubscribeLocal = this.local.subscribe(listener);
    return () => {
      this.listeners.delete(listener);
      unsubscribeLocal();
    };
  }

  getSyncSnapshot(): SyncSnapshot {
    return {
      syncing: this.syncing,
      ...this.outbox.snapshot(),
    };
  }

  subscribeSync(
    listener: (snapshot: SyncSnapshot) => void,
  ): () => void {
    this.syncListeners.add(listener);
    listener(this.getSyncSnapshot());
    return () => {
      this.syncListeners.delete(listener);
    };
  }

  async flushRemote(): Promise<void> {
    this.setSyncing(true);
    try {
      await this.runPendingFlush();
    } finally {
      this.setSyncing(false);
    }
  }

  async syncRemote(): Promise<boolean> {
    this.setSyncing(true);
    try {
      const flushed = await this.runPendingFlush();
      if (!flushed) return false;
      const userId = await this.currentUserId();
      if (!userId) return true;
      const throughSequence = this.outbox.pendingThrough();
      const local = await this.local.getState();
      const remote = await this.remoteSnapshot(userId);
      if (!remote) {
        await this.pushState(userId, local);
        this.outbox.complete(throughSequence);
        this.emitSync();
        return true;
      }
      const merged = mergeStates(local, remote.state);
      await this.local.replaceState(merged);
      if (merged.updatedAt !== remote.state.updatedAt) {
        await this.pushState(userId, merged, remote.updatedAt);
      }
      this.outbox.complete(throughSequence);
      this.listeners.forEach((listener) => listener());
      this.emitSync();
      return true;
    } catch {
      // Local-first: remote failures must never block the local workbench.
      this.outbox.fail();
      this.emitSync();
      return false;
    } finally {
      this.setSyncing(false);
    }
  }
}
