import type { Language, Settings, Stay, Transaction } from "./types";
import { createSupabaseClient } from "./supabase";
import type { SupabaseClient } from "@supabase/supabase-js";

const STORAGE_KEY = "nomad-os:state:v3";
export const SCHEMA_VERSION = 4;
const SEED_UPDATED_AT = "2026-08-07T00:00:00.000Z";

export interface NomadState {
  version: number;
  stays: Stay[];
  transactions: Transaction[];
  settings: Settings;
  updatedAt?: string;
  deletedStayIds?: string[];
  deletedTransactionIds?: string[];
}

export interface DataStore {
  getState(): Promise<NomadState>;
  replaceState(state: NomadState): Promise<void>;
  saveStay(stay: Stay): Promise<void>;
  deleteStay(id: string): Promise<void>;
  saveTransaction(transaction: Transaction): Promise<void>;
  deleteTransaction(id: string): Promise<void>;
  saveSettings(settings: Settings): Promise<void>;
  subscribe(listener: () => void): () => void;
}

function seedState(): NomadState {
  const stays: Stay[] = [
    {
      id: "stay-chiang-mai",
      city: "Chiang Mai",
      country: "Thailand",
      countryCode: "TH",
      startDate: "2026-07-20",
      endDate: "2026-08-12",
      visaType: "visa-free",
      visaDaysLeft: 7,
      budgetCurrency: "THB",
      budgetAmount: 40_000,
      notes: "Sample data",
      sample: true,
    },
    {
      id: "stay-lisbon",
      city: "Lisbon",
      country: "Portugal",
      countryCode: "PT",
      startDate: "2026-09-01",
      endDate: "2026-10-15",
      visaType: "digital-nomad",
      visaDaysLeft: 90,
      budgetCurrency: "EUR",
      budgetAmount: 5_200,
      notes: "",
      sample: true,
    },
    {
      id: "stay-tokyo",
      city: "Tokyo",
      country: "Japan",
      countryCode: "JP",
      startDate: "2026-05-10",
      endDate: "2026-06-05",
      visaType: "tourist",
      visaDaysLeft: 0,
      budgetCurrency: "JPY",
      budgetAmount: 350_000,
      notes: "",
      sample: true,
    },
  ];

  const seed: NomadState = {
    version: SCHEMA_VERSION,
    stays,
    transactions: [
      {
        id: "tx-chiang-mai-accommodation",
        stayId: "stay-chiang-mai",
        type: "expense",
        amount: 8_000,
        currency: "THB",
        category: "Accommodation",
        date: "2026-07-25",
        note: "",
        description: "Bangkok apartment",
        sample: true,
      },
      {
        id: "tx-chiang-mai-income",
        stayId: "stay-chiang-mai",
        type: "income",
        amount: 1_200,
        currency: "USD",
        category: "Freelance",
        date: "2026-08-01",
        note: "",
        description: "Client A invoice",
        sample: true,
      },
    ],
    settings: {
      defaultCurrency: "USD",
      displayTimezone: "UTC",
      language: "en",
      region: "global",
    },
  };

  return {
    ...seed,
    updatedAt: SEED_UPDATED_AT,
    deletedStayIds: [],
    deletedTransactionIds: [],
    stays: seed.stays.map((stay) => ({
      ...stay,
      updatedAt: SEED_UPDATED_AT,
    })),
    transactions: seed.transactions.map((transaction) => ({
      ...transaction,
      updatedAt: SEED_UPDATED_AT,
    })),
    settings: {
      ...seed.settings,
      updatedAt: SEED_UPDATED_AT,
    },
  };
}

type LocalizedPlace = { city: string; country: string };

const SAMPLE_PLACES: Record<
  string,
  Record<Language, LocalizedPlace>
> = {
  "stay-chiang-mai": {
    en: { city: "Chiang Mai", country: "Thailand" },
    zh: { city: "清迈", country: "泰国" },
    ja: { city: "チェンマイ", country: "タイ" },
  },
  "stay-lisbon": {
    en: { city: "Lisbon", country: "Portugal" },
    zh: { city: "里斯本", country: "葡萄牙" },
    ja: { city: "リスボン", country: "ポルトガル" },
  },
  "stay-tokyo": {
    en: { city: "Tokyo", country: "Japan" },
    zh: { city: "东京", country: "日本" },
    ja: { city: "東京", country: "日本" },
  },
};

const SAMPLE_CATEGORIES: Record<string, Record<Language, string>> = {
  "tx-chiang-mai-accommodation": {
    en: "Accommodation",
    zh: "住宿",
    ja: "宿泊",
  },
  "tx-chiang-mai-income": {
    en: "Freelance",
    zh: "自由职业",
    ja: "フリーランス",
  },
};

const SAMPLE_NOTES: Record<string, Record<Language, string>> = {
  "stay-chiang-mai": {
    en: "Sample data",
    zh: "示例数据",
    ja: "サンプルデータ",
  },
};

function migrateState(state: NomadState): NomadState {
  let version = state.version ?? 1;
  if (version < 2) {
    version = 2;
  }
  if (version < SCHEMA_VERSION) {
    version = SCHEMA_VERSION;
  }
  const now = new Date().toISOString();
  const language = state.settings.language;
  const settings: Settings = {
    defaultCurrency: state.settings.defaultCurrency,
    displayTimezone: state.settings.displayTimezone,
    language,
    region: (state.settings as Partial<Settings>).region ?? "global",
    reminderEmail: state.settings.reminderEmail,
    updatedAt: state.settings.updatedAt ?? now,
  };
  return {
    ...state,
    version,
    updatedAt: state.updatedAt ?? now,
    deletedStayIds: state.deletedStayIds ?? [],
    deletedTransactionIds: state.deletedTransactionIds ?? [],
    settings,
    stays: state.stays.map((stay) => {
      const place = SAMPLE_PLACES[stay.id]?.[language];
      const note = SAMPLE_NOTES[stay.id]?.[language];
      if (!place && !note && stay.updatedAt) return stay;
      return {
        ...stay,
        ...(place ?? {}),
        ...(note ? { notes: note } : {}),
        updatedAt: stay.updatedAt ?? now,
      };
    }),
    transactions: state.transactions.map((transaction) => {
      const category = SAMPLE_CATEGORIES[transaction.id]?.[language];
      if (!category && transaction.updatedAt) return transaction;
      return {
        ...transaction,
        ...(category ? { category } : {}),
        updatedAt: transaction.updatedAt ?? now,
      };
    }),
  };
}

function maxTimestamp(a: string | undefined, b: string | undefined): string {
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

export class LocalStorageDataStore implements DataStore {
  private listeners = new Set<() => void>();

  private readPersisted(): NomadState | null {
    if (typeof window === "undefined") return null;
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    try {
      return migrateState(JSON.parse(raw) as NomadState);
    } catch {
      return null;
    }
  }

  private load(): NomadState {
    return this.readPersisted() ?? seedState();
  }

  private write(state: NomadState) {
    if (typeof window === "undefined") return;
    state.updatedAt = new Date().toISOString();
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    this.listeners.forEach((listener) => listener());
  }

  async getState(): Promise<NomadState> {
    const state = this.readPersisted();
    if (state) return state;
    const seeded = seedState();
    this.write(seeded);
    return seeded;
  }

  async replaceState(state: NomadState): Promise<void> {
    const migrated = migrateState(state);
    const now = new Date().toISOString();
    this.write({
      ...migrated,
      stays: migrated.stays.map((stay) => ({
        ...stay,
        updatedAt: stay.updatedAt ?? now,
      })),
      transactions: migrated.transactions.map((transaction) => ({
        ...transaction,
        updatedAt: transaction.updatedAt ?? now,
      })),
      settings: {
        ...migrated.settings,
        updatedAt: migrated.settings.updatedAt ?? now,
      },
    });
  }

  async saveStay(stay: Stay): Promise<void> {
    const state = this.load();
    const nextStay = { ...stay, updatedAt: new Date().toISOString() };
    state.deletedStayIds = (state.deletedStayIds ?? []).filter(
      (id) => id !== stay.id,
    );
    const index = state.stays.findIndex((item) => item.id === stay.id);
    if (index >= 0) {
      state.stays[index] = nextStay;
    } else {
      state.stays.push(nextStay);
    }
    this.write(state);
  }

  async deleteStay(id: string): Promise<void> {
    const state = this.load();
    state.deletedStayIds = Array.from(
      new Set([...(state.deletedStayIds ?? []), id]),
    );
    const removedTransactionIds = state.transactions
      .filter((transaction) => transaction.stayId === id)
      .map((transaction) => transaction.id);
    state.deletedTransactionIds = Array.from(
      new Set([
        ...(state.deletedTransactionIds ?? []),
        ...removedTransactionIds,
      ]),
    );
    state.stays = state.stays.filter((stay) => stay.id !== id);
    state.transactions = state.transactions.filter(
      (transaction) => transaction.stayId !== id,
    );
    this.write(state);
  }

  async saveTransaction(transaction: Transaction): Promise<void> {
    const state = this.load();
    const nextTransaction = {
      ...transaction,
      updatedAt: new Date().toISOString(),
    };
    state.deletedTransactionIds = (state.deletedTransactionIds ?? []).filter(
      (id) => id !== transaction.id,
    );
    const index = state.transactions.findIndex(
      (item) => item.id === nextTransaction.id,
    );
    if (index >= 0) {
      state.transactions[index] = nextTransaction;
    } else {
      state.transactions.push(nextTransaction);
    }
    this.write(state);
  }

  async deleteTransaction(id: string): Promise<void> {
    const state = this.load();
    state.deletedTransactionIds = Array.from(
      new Set([...(state.deletedTransactionIds ?? []), id]),
    );
    state.transactions = state.transactions.filter(
      (transaction) => transaction.id !== id,
    );
    this.write(state);
  }

  async saveSettings(settings: Settings): Promise<void> {
    const state = this.load();
    state.settings = {
      ...settings,
      updatedAt: new Date().toISOString(),
    };
    this.write(state);
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }
}

export class SupabaseDataStore implements DataStore {
  private local = new LocalStorageDataStore();
  private listeners = new Set<() => void>();

  constructor(private client: SupabaseClient) {}

  private async currentUserId(): Promise<string | null> {
    const { data } = await this.client.auth.getUser();
    return data.user?.id ?? null;
  }

  private async remoteState(userId: string): Promise<NomadState | null> {
    const { data } = await this.client
      .from("user_state")
      .select("state")
      .eq("user_id", userId)
      .maybeSingle();
    if (!data?.state) return null;
    return migrateState(data.state as NomadState);
  }

  private async pushState(userId: string, state: NomadState) {
    await this.client.from("user_state").upsert({
      user_id: userId,
      state,
      updated_at: new Date().toISOString(),
    });
  }

  async getState(): Promise<NomadState> {
    const local = await this.local.getState();
    const userId = await this.currentUserId();
    if (!userId) return local;
    const remote = await this.remoteState(userId);
    if (!remote) return local;
    const merged = mergeStates(local, remote);
    await this.local.replaceState(merged);
    if (merged.updatedAt !== remote.updatedAt) {
      await this.pushState(userId, merged);
    }
    return merged;
  }

  async replaceState(state: NomadState): Promise<void> {
    await this.local.replaceState(state);
    const userId = await this.currentUserId();
    if (userId) await this.pushState(userId, await this.local.getState());
  }

  async saveStay(stay: Stay): Promise<void> {
    await this.local.saveStay(stay);
    const userId = await this.currentUserId();
    if (userId) await this.pushState(userId, await this.local.getState());
  }

  async deleteStay(id: string): Promise<void> {
    await this.local.deleteStay(id);
    const userId = await this.currentUserId();
    if (userId) await this.pushState(userId, await this.local.getState());
  }

  async saveTransaction(transaction: Transaction): Promise<void> {
    await this.local.saveTransaction(transaction);
    const userId = await this.currentUserId();
    if (userId) await this.pushState(userId, await this.local.getState());
  }

  async deleteTransaction(id: string): Promise<void> {
    await this.local.deleteTransaction(id);
    const userId = await this.currentUserId();
    if (userId) await this.pushState(userId, await this.local.getState());
  }

  async saveSettings(settings: Settings): Promise<void> {
    await this.local.saveSettings(settings);
    const userId = await this.currentUserId();
    if (userId) await this.pushState(userId, await this.local.getState());
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    const unsubscribeLocal = this.local.subscribe(listener);
    return () => {
      this.listeners.delete(listener);
      unsubscribeLocal();
    };
  }

  async syncRemote(): Promise<void> {
    const userId = await this.currentUserId();
    if (!userId) return;
    const local = await this.local.getState();
    const remote = await this.remoteState(userId);
    if (!remote) return;
    const merged = mergeStates(local, remote);
    await this.local.replaceState(merged);
    await this.pushState(userId, merged);
    this.listeners.forEach((listener) => listener());
  }
}

export type StoreWithSync = DataStore & {
  syncRemote?: () => Promise<void>;
  isRemote?: boolean;
};

export function createDataStore(): StoreWithSync {
  const client = createSupabaseClient();
  if (client) return new SupabaseDataStore(client);
  return new LocalStorageDataStore();
}
