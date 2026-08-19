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
import type { DataStore, NomadState } from "./types";

interface RemoteSnapshot {
  state: NomadState;
  updatedAt: string;
}

export class SupabaseDataStore implements DataStore {
  private listeners = new Set<() => void>();
  private pendingFlush: Promise<void> | null = null;
  private flushTimer: ReturnType<typeof setTimeout> | null = null;
  private dirty = false;

  constructor(
    private client: SupabaseClient,
    private local: DataStore = new LocalStorageDataStore(),
  ) {}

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

  private enqueuePush(): void {
    this.dirty = true;
    if (this.pendingFlush || this.flushTimer) return;
    this.flushTimer = setTimeout(() => {
      this.flushTimer = null;
      if (!this.dirty || this.pendingFlush) return;
      this.pendingFlush = this.flushLoop().finally(() => {
        this.pendingFlush = null;
      });
    }, 0);
  }

  private async flushLoop(): Promise<void> {
    while (this.dirty) {
      this.dirty = false;
      try {
        const userId = await this.currentUserId();
        if (!userId) continue;
        const state = await this.local.getState();
        const remote = await this.remoteSnapshot(userId);
        await this.pushState(userId, state, remote?.updatedAt);
      } catch {
        return;
      }
    }
  }

  async getState(): Promise<NomadState> {
    const local = await this.local.getState();
    try {
      const userId = await this.currentUserId();
      if (!userId) return local;
      const remote = await this.remoteSnapshot(userId);
      if (!remote) {
        await this.pushState(userId, local);
        return local;
      }
      const merged = mergeStates(local, remote.state);
      await this.local.replaceState(merged);
      if (merged.updatedAt !== remote.state.updatedAt) {
        await this.pushState(userId, merged, remote.updatedAt);
      }
      return merged;
    } catch {
      return local;
    }
  }

  async replaceState(state: NomadState): Promise<void> {
    await this.local.replaceState(state);
    this.enqueuePush();
  }

  async saveStay(stay: Stay): Promise<void> {
    await this.local.saveStay(stay);
    this.enqueuePush();
  }

  async deleteStay(id: string): Promise<void> {
    await this.local.deleteStay(id);
    this.enqueuePush();
  }

  async saveTransaction(transaction: Transaction): Promise<void> {
    await this.local.saveTransaction(transaction);
    this.enqueuePush();
  }

  async deleteTransaction(id: string): Promise<void> {
    await this.local.deleteTransaction(id);
    this.enqueuePush();
  }

  async saveSettings(settings: Settings): Promise<void> {
    await this.local.saveSettings(settings);
    this.enqueuePush();
  }

  async saveOrganization(organization: Organization): Promise<void> {
    await this.local.saveOrganization(organization);
    this.enqueuePush();
  }

  async saveTeamMember(member: TeamMember): Promise<void> {
    await this.local.saveTeamMember(member);
    this.enqueuePush();
  }

  async deleteTeamMember(id: string): Promise<void> {
    await this.local.deleteTeamMember(id);
    this.enqueuePush();
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    const unsubscribeLocal = this.local.subscribe(listener);
    return () => {
      this.listeners.delete(listener);
      unsubscribeLocal();
    };
  }

  async flushRemote(): Promise<void> {
    if (this.flushTimer) {
      clearTimeout(this.flushTimer);
      this.flushTimer = null;
    }
    if (this.pendingFlush) await this.pendingFlush;
    if (this.dirty) {
      this.pendingFlush = this.flushLoop().finally(() => {
        this.pendingFlush = null;
      });
      await this.pendingFlush;
    }
  }

  async syncRemote(): Promise<boolean> {
    try {
      await this.flushRemote();
      const userId = await this.currentUserId();
      if (!userId) return true;
      const local = await this.local.getState();
      const remote = await this.remoteSnapshot(userId);
      if (!remote) {
        await this.pushState(userId, local);
        return true;
      }
      const merged = mergeStates(local, remote.state);
      await this.local.replaceState(merged);
      if (merged.updatedAt !== remote.state.updatedAt) {
        await this.pushState(userId, merged, remote.updatedAt);
      }
      this.listeners.forEach((listener) => listener());
      return true;
    } catch {
      // Local-first: remote failures must never block the local workbench.
      return false;
    }
  }
}
