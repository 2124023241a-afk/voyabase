import type { Language, Settings, Stay, Transaction } from "./types";
import { createSupabaseClient } from "./supabase";
import type { SupabaseClient } from "@supabase/supabase-js";

const STORAGE_KEY = "nomad-os:state:v3";
export const SCHEMA_VERSION = 3;

export interface NomadState {
  version: number;
  stays: Stay[];
  transactions: Transaction[];
  settings: Settings;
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
    },
  ];

  return {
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
      },
    ],
    settings: {
      defaultCurrency: "USD",
      displayTimezone: "UTC",
      language: "en",
      region: "global",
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
  const language = state.settings.language;
  const settings: Settings = {
    defaultCurrency: state.settings.defaultCurrency,
    displayTimezone: state.settings.displayTimezone,
    language,
    region: (state.settings as Partial<Settings>).region ?? "global",
    reminderEmail: state.settings.reminderEmail,
  };
  return {
    ...state,
    version,
    settings,
    stays: state.stays.map((stay) => {
      const place = SAMPLE_PLACES[stay.id]?.[language];
      const note = SAMPLE_NOTES[stay.id]?.[language];
      if (!place && !note) return stay;
      return {
        ...stay,
        ...(place ?? {}),
        ...(note ? { notes: note } : {}),
      };
    }),
    transactions: state.transactions.map((transaction) => {
      const category = SAMPLE_CATEGORIES[transaction.id]?.[language];
      return category ? { ...transaction, category } : transaction;
    }),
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
    this.write(migrateState(state));
  }

  async saveStay(stay: Stay): Promise<void> {
    const state = this.load();
    const index = state.stays.findIndex((item) => item.id === stay.id);
    if (index >= 0) {
      state.stays[index] = stay;
    } else {
      state.stays.push(stay);
    }
    this.write(state);
  }

  async deleteStay(id: string): Promise<void> {
    const state = this.load();
    state.stays = state.stays.filter((stay) => stay.id !== id);
    state.transactions = state.transactions.filter(
      (transaction) => transaction.stayId !== id,
    );
    this.write(state);
  }

  async saveTransaction(transaction: Transaction): Promise<void> {
    const state = this.load();
    const index = state.transactions.findIndex(
      (item) => item.id === transaction.id,
    );
    if (index >= 0) {
      state.transactions[index] = transaction;
    } else {
      state.transactions.push(transaction);
    }
    this.write(state);
  }

  async deleteTransaction(id: string): Promise<void> {
    const state = this.load();
    state.transactions = state.transactions.filter(
      (transaction) => transaction.id !== id,
    );
    this.write(state);
  }

  async saveSettings(settings: Settings): Promise<void> {
    const state = this.load();
    state.settings = settings;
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
    return (await this.remoteState(userId)) ?? local;
  }

  async replaceState(state: NomadState): Promise<void> {
    await this.local.replaceState(state);
    const userId = await this.currentUserId();
    if (userId) await this.pushState(userId, state);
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
    const remote = await this.remoteState(userId);
    if (remote) {
      await this.local.replaceState(remote);
      this.listeners.forEach((listener) => listener());
    }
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
