import { describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";

import type {
  Organization,
  Settings,
  Stay,
  TeamMember,
  Transaction,
} from "../types";
import { SupabaseDataStore } from "./supabase";
import type { DataStore, NomadState } from "./types";

function baseState(overrides: Partial<NomadState> = {}): NomadState {
  return {
    version: 4,
    updatedAt: "2026-08-07T00:00:00.000Z",
    stays: [],
    transactions: [],
    deletedStayIds: [],
    deletedTransactionIds: [],
    settings: {
      defaultCurrency: "USD",
      displayTimezone: "UTC",
      language: "en",
      region: "global",
      updatedAt: "2026-08-07T00:00:00.000Z",
    },
    ...overrides,
  };
}

function stay(
  id: string,
  city: string,
  updatedAt: string,
): Stay {
  return {
    id,
    city,
    country: "Thailand",
    countryCode: "TH",
    startDate: "2026-08-01",
    endDate: "2026-08-31",
    visaType: "visa-free",
    visaDaysLeft: 30,
    budgetCurrency: "THB",
    budgetAmount: 10_000,
    notes: "",
    updatedAt,
  };
}

class MemoryStore implements DataStore {
  state: NomadState;

  constructor(state: NomadState) {
    this.state = structuredClone(state);
  }

  private listeners = new Set<() => void>();

  async getState(): Promise<NomadState> {
    return structuredClone(this.state);
  }

  async replaceState(state: NomadState): Promise<void> {
    this.state = structuredClone(state);
  }

  async saveStay(next: Stay): Promise<void> {
    const saved = { ...next, updatedAt: new Date().toISOString() };
    this.state.stays = [
      ...this.state.stays.filter((item) => item.id !== saved.id),
      saved,
    ];
  }

  async deleteStay(id: string): Promise<void> {
    this.state.stays = this.state.stays.filter((item) => item.id !== id);
    this.state.deletedStayIds = [
      ...(this.state.deletedStayIds ?? []),
      id,
    ];
  }

  async saveTransaction(next: Transaction): Promise<void> {
    const saved = { ...next, updatedAt: new Date().toISOString() };
    this.state.transactions = [
      ...this.state.transactions.filter((item) => item.id !== saved.id),
      saved,
    ];
  }

  async deleteTransaction(id: string): Promise<void> {
    this.state.transactions = this.state.transactions.filter(
      (item) => item.id !== id,
    );
    this.state.deletedTransactionIds = [
      ...(this.state.deletedTransactionIds ?? []),
      id,
    ];
  }

  async saveSettings(settings: Settings): Promise<void> {
    this.state.settings = {
      ...settings,
      updatedAt: new Date().toISOString(),
    };
  }

  async saveOrganization(organization: Organization): Promise<void> {
    this.state.organization = {
      ...organization,
      updatedAt: new Date().toISOString(),
    };
  }

  async saveTeamMember(member: TeamMember): Promise<void> {
    const saved = { ...member, updatedAt: new Date().toISOString() };
    this.state.teamMembers = [
      ...(this.state.teamMembers ?? []).filter(
        (item) => item.id !== saved.id,
      ),
      saved,
    ];
  }

  async deleteTeamMember(id: string): Promise<void> {
    this.state.teamMembers = (this.state.teamMembers ?? []).filter(
      (item) => item.id !== id,
    );
    this.state.deletedMemberIds = [
      ...(this.state.deletedMemberIds ?? []),
      id,
    ];
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }
}

interface MockSupabase {
  client: SupabaseClient;
  counts: () => { update: number; upsert: number };
  remote: () => { state: NomadState; updatedAt: string } | null;
}

interface MockOptions {
  failWrites?: number;
  beforeUpsert?: (call: number) => Promise<void>;
  beforeUpdate?: (call: number) => Promise<void>;
}

function createMockClient(
  initial?: {
    state: NomadState;
    updatedAt: string;
  },
  options: MockOptions = {},
): MockSupabase {
  let remote = initial
    ? { state: structuredClone(initial.state), updatedAt: initial.updatedAt }
    : null;
  let upsertCount = 0;
  let updateCount = 0;
  let writeFailures = options.failWrites ?? 0;

  const table = {
    select() {
      return {
        eq() {
          return {
            maybeSingle: async () => {
              if (!remote) return { data: null, error: null };
              return {
                data: {
                  state: remote.state,
                  updated_at: remote.updatedAt,
                },
                error: null,
              };
            },
          };
        },
      };
    },
    async upsert(row: { state: NomadState; updated_at: string }) {
      upsertCount += 1;
      await options.beforeUpsert?.(upsertCount);
      if (writeFailures > 0) {
        writeFailures -= 1;
        return { error: new Error("offline") };
      }
      remote = {
        state: structuredClone(row.state),
        updatedAt: row.updated_at,
      };
      return { error: null };
    },
    update(row: { state: NomadState; updated_at: string }) {
      return {
        eq() {
          return {
            eq(_column: string, expected: string) {
              return {
                select: async () => {
                  updateCount += 1;
                  await options.beforeUpdate?.(updateCount);
                  if (!remote || remote.updatedAt !== expected) {
                    return { data: [], error: null };
                  }
                  remote = {
                    state: structuredClone(row.state),
                    updatedAt: row.updated_at,
                  };
                  return { data: [{ user_id: "user-1" }], error: null };
                },
              };
            },
          };
        },
      };
    },
  };

  return {
    client: {
      auth: {
        getSession: async () => ({
          data: { session: { user: { id: "user-1" } } },
        }),
      },
      from: () => table,
    } as unknown as SupabaseClient,
    counts: () => ({ update: updateCount, upsert: upsertCount }),
    remote: () => remote,
  };
}

function deferred(): {
  promise: Promise<void>;
  resolve: () => void;
} {
  let resolve!: () => void;
  const promise = new Promise<void>((next) => {
    resolve = next;
  });
  return { promise, resolve };
}

describe("SupabaseDataStore", () => {
  it("coalesces a burst of local writes into one remote push", async () => {
    const memory = new MemoryStore(baseState());
    const mock = createMockClient();
    const store = new SupabaseDataStore(mock.client, memory);

    await store.saveStay(stay("stay-1", "Bangkok", "2026-08-07T01:00:00.000Z"));
    await store.saveStay(stay("stay-2", "Chiang Mai", "2026-08-07T02:00:00.000Z"));
    await store.flushRemote();

    expect(mock.remote()?.state.stays).toHaveLength(2);
    const { update, upsert } = mock.counts();
    expect(update + upsert).toBe(1);
  });

  it("merges a newer remote state into local without pushing it back", async () => {
    const local = baseState({
      updatedAt: "2026-08-07T01:00:00.000Z",
      stays: [stay("stay-1", "Local", "2026-08-07T01:00:00.000Z")],
    });
    const remoteState = baseState({
      updatedAt: "2026-08-07T03:00:00.000Z",
      stays: [stay("stay-1", "Remote", "2026-08-07T03:00:00.000Z")],
    });
    const memory = new MemoryStore(local);
    const mock = createMockClient({
      state: remoteState,
      updatedAt: "2026-08-07T03:00:00.000Z",
    });
    const store = new SupabaseDataStore(mock.client, memory);

    await store.syncRemote();

    const merged = await memory.getState();
    expect(merged.stays[0].city).toBe("Remote");
    const { update, upsert } = mock.counts();
    expect(update + upsert).toBe(0);
  });

  it("keeps local data untouched when no user is signed in", async () => {
    const memory = new MemoryStore(
      baseState({ stays: [stay("stay-1", "Local", "2026-08-07T01:00:00.000Z")] }),
    );
    const mock = createMockClient();
    const client = {
      auth: {
        getSession: async () => ({ data: { session: null } }),
      },
      from: () => ({}),
    } as unknown as SupabaseClient;
    const store = new SupabaseDataStore(client, memory);

    await store.saveStay(stay("stay-2", "Local too", "2026-08-07T02:00:00.000Z"));
    await store.flushRemote();

    const state = await memory.getState();
    expect(state.stays).toHaveLength(2);
    expect(mock.remote()).toBeNull();
  });

  it("migrates local data to the cloud after the first sign-in", async () => {
    const memory = new MemoryStore(
      baseState({
        stays: [stay("stay-1", "Bangkok", "2026-08-07T01:00:00.000Z")],
      }),
    );
    const mock = createMockClient();
    let signedIn = false;
    mock.client.auth.getSession = (async () => ({
      data: { session: signedIn ? { user: { id: "user-1" } } : null },
      error: null,
    })) as unknown as typeof mock.client.auth.getSession;
    const store = new SupabaseDataStore(mock.client, memory);

    await store.saveStay(
      stay("stay-2", "Chiang Mai", "2026-08-07T02:00:00.000Z"),
    );
    await store.flushRemote();
    expect(mock.remote()).toBeNull();

    signedIn = true;
    await expect(store.syncRemote()).resolves.toBe(true);

    expect(mock.remote()?.state.stays).toHaveLength(2);
  });

  it("falls back to local state when the remote snapshot fails", async () => {
    const memory = new MemoryStore(
      baseState({
        stays: [stay("stay-1", "Local", "2026-08-07T01:00:00.000Z")],
      }),
    );
    const client = {
      auth: {
        getSession: async () => ({
          data: { session: { user: { id: "user-1" } } },
        }),
      },
      from: () => ({
        select: () => ({
          eq: () => ({
            maybeSingle: async () => {
              throw new Error("offline");
            },
          }),
        }),
      }),
    } as unknown as SupabaseClient;
    const store = new SupabaseDataStore(client, memory);

    const state = await store.getState();

    expect(state.stays[0].city).toBe("Local");
    await expect(store.syncRemote()).resolves.toBe(false);
  });

  it("retains a failed push in the outbox and retries it", async () => {
    const memory = new MemoryStore(baseState());
    const mock = createMockClient(undefined, { failWrites: 1 });
    const store = new SupabaseDataStore(mock.client, memory);

    await store.saveStay(
      stay("stay-1", "Bangkok", "2026-09-23T01:00:00.000Z"),
    );
    await store.flushRemote();

    expect(mock.remote()).toBeNull();
    expect(store.getSyncSnapshot()).toMatchObject({
      pendingCount: 1,
      hasError: true,
    });

    await expect(store.syncRemote()).resolves.toBe(true);

    expect(mock.remote()?.state.stays).toHaveLength(1);
    expect(store.getSyncSnapshot()).toMatchObject({
      pendingCount: 0,
      hasError: false,
    });
  });

  it("keeps writes queued during a push pending for the next pass", async () => {
    const memory = new MemoryStore(baseState());
    const firstStarted = deferred();
    const releaseFirst = deferred();
    const secondStarted = deferred();
    const releaseSecond = deferred();
    const mock = createMockClient(undefined, {
      beforeUpsert: async (call) => {
        if (call === 1) {
          firstStarted.resolve();
          await releaseFirst.promise;
        }
      },
      beforeUpdate: async (call) => {
        if (call === 1) {
          secondStarted.resolve();
          await releaseSecond.promise;
        }
      },
    });
    const store = new SupabaseDataStore(mock.client, memory);

    await store.saveStay(
      stay("stay-1", "Bangkok", "2026-09-23T01:00:00.000Z"),
    );
    const flush = store.flushRemote();
    await firstStarted.promise;

    await store.saveStay(
      stay("stay-2", "Chiang Mai", "2026-09-23T02:00:00.000Z"),
    );
    expect(store.getSyncSnapshot().pendingCount).toBe(2);

    releaseFirst.resolve();
    await secondStarted.promise;
    expect(store.getSyncSnapshot().pendingCount).toBe(1);

    releaseSecond.resolve();
    await flush;

    expect(mock.remote()?.state.stays).toHaveLength(2);
    const { update, upsert } = mock.counts();
    expect(update + upsert).toBe(2);
    expect(store.getSyncSnapshot()).toMatchObject({
      pendingCount: 0,
      hasError: false,
    });
  });
});
