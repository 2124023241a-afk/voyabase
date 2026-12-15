import type {
  Language,
  Organization,
  Settings,
  Stay,
  TeamMember,
  Transaction,
} from "../types";
import { safeGet, safeSet } from "../storage";
import {
  SCHEMA_VERSION,
  type DataStore,
  type NomadState,
} from "./types";

export const STORAGE_KEY = "voyabase:state:v3";
const LEGACY_STORAGE_KEY = "nomad-os:state:v3";
const SEED_UPDATED_AT = "2026-08-07T00:00:00.000Z";

function shiftDate(date: string, days: number): string {
  const value = new Date(`${date}T00:00:00.000Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

export function seedState(referenceDate = new Date()): NomadState {
  const today = referenceDate.toISOString().slice(0, 10);
  const stays: Stay[] = [
    {
      id: "stay-chiang-mai",
      city: "Chiang Mai",
      country: "Thailand",
      countryCode: "TH",
      startDate: shiftDate(today, -8),
      endDate: shiftDate(today, 19),
      visaType: "visa-free",
      visaDaysLeft: 12,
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
      startDate: shiftDate(today, 27),
      endDate: shiftDate(today, 70),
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
      startDate: shiftDate(today, -80),
      endDate: shiftDate(today, -48),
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
        date: shiftDate(today, -3),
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
        date: shiftDate(today, -1),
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
  const { organization, teamMembers } = seedTeam(referenceDate);

  return {
    ...seed,
    updatedAt: SEED_UPDATED_AT,
    deletedStayIds: [],
    deletedTransactionIds: [],
    deletedMemberIds: [],
    organization: {
      ...organization,
      updatedAt: SEED_UPDATED_AT,
    },
    teamMembers: teamMembers.map((member) => ({
      ...member,
      updatedAt: SEED_UPDATED_AT,
    })),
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

export function seedTeam(referenceDate = new Date()): {
  organization: Organization;
  teamMembers: TeamMember[];
} {
  const today = referenceDate.toISOString().slice(0, 10);
  const organization: Organization = {
    id: "org-local",
    name: "Voyabase Team",
    ownerEmail: "you@example.com",
    billingPlan: "demo",
    monthlyPricePerSeat: 19,
  };

  const teamMembers: TeamMember[] = [
    {
      id: "member-owner",
      organizationId: "org-local",
      name: "You",
      email: "you@example.com",
      role: "owner",
      status: "active",
      timezone: "Asia/Shanghai",
      region: "global",
      workingDays: [1, 2, 3, 4, 5],
      workingHoursStart: "09:00",
      workingHoursEnd: "18:00",
      stays: [],
      consent: {
        sharedFields: ["timezone", "region"],
        updatedAt: SEED_UPDATED_AT,
      },
      sample: true,
    },
    {
      id: "member-aiko",
      organizationId: "org-local",
      name: "Aiko Tanaka",
      email: "aiko@example.com",
      role: "member",
      status: "active",
      timezone: "Asia/Tokyo",
      region: "jp",
      workingDays: [1, 2, 3, 4, 5],
      workingHoursStart: "09:00",
      workingHoursEnd: "18:00",
      stays: [
        {
          id: "team-stay-aiko",
          city: "Tokyo",
          country: "Japan",
          countryCode: "JP",
          startDate: shiftDate(today, -12),
          endDate: shiftDate(today, 20),
          visaType: "work",
          visaDaysLeft: 15,
          budgetCurrency: "JPY",
          budgetAmount: 0,
          notes: "",
          sample: true,
        },
      ],
      consent: {
        sharedFields: [
          "timezone",
          "region",
          "stays",
          "visa",
          "tax",
          "availability",
        ],
        updatedAt: SEED_UPDATED_AT,
      },
      shareToken: "aiko-tanaka",
      sample: true,
    },
    {
      id: "member-marcus",
      organizationId: "org-local",
      name: "Marcus Silva",
      email: "marcus@example.com",
      role: "member",
      status: "active",
      timezone: "Europe/Lisbon",
      region: "eu",
      workingDays: [1, 2, 3, 4, 5],
      workingHoursStart: "09:00",
      workingHoursEnd: "18:00",
      stays: [
        {
          id: "team-stay-marcus",
          city: "Lisbon",
          country: "Portugal",
          countryCode: "PT",
          startDate: shiftDate(today, 35),
          endDate: shiftDate(today, 80),
          visaType: "digital-nomad",
          visaDaysLeft: 45,
          budgetCurrency: "EUR",
          budgetAmount: 0,
          notes: "",
          sample: true,
        },
      ],
      consent: {
        sharedFields: [
          "timezone",
          "region",
          "stays",
          "visa",
          "tax",
          "availability",
        ],
        updatedAt: SEED_UPDATED_AT,
      },
      shareToken: "marcus-silva",
      sample: true,
    },
    {
      id: "member-nora",
      organizationId: "org-local",
      name: "Nora Chen",
      email: "nora@example.com",
      role: "member",
      status: "invited",
      timezone: "Asia/Bangkok",
      region: "global",
      workingDays: [1, 2, 3, 4, 5],
      workingHoursStart: "10:00",
      workingHoursEnd: "19:00",
      stays: [
        {
          id: "team-stay-nora",
          city: "Chiang Mai",
          country: "Thailand",
          countryCode: "TH",
          startDate: shiftDate(today, -20),
          endDate: shiftDate(today, 25),
          visaType: "visa-free",
          visaDaysLeft: 7,
          budgetCurrency: "THB",
          budgetAmount: 0,
          notes: "",
          sample: true,
        },
      ],
      consent: {
        sharedFields: ["timezone", "region", "stays", "visa", "tax"],
        updatedAt: SEED_UPDATED_AT,
      },
      shareToken: "nora-chen",
      sample: true,
    },
  ];

  return { organization, teamMembers };
}

export function clearSampleData(state: NomadState): NomadState {
  const removedStayIds = new Set(
    state.stays.filter((stay) => stay.sample).map((stay) => stay.id),
  );
  const removedTransactionIds = new Set(
    state.transactions
      .filter(
        (transaction) =>
          transaction.sample || removedStayIds.has(transaction.stayId),
      )
      .map((transaction) => transaction.id),
  );
  const removedMemberIds = new Set(
    (state.teamMembers ?? [])
      .filter((member) => member.sample)
      .map((member) => member.id),
  );

  return {
    ...state,
    stays: state.stays.filter((stay) => !removedStayIds.has(stay.id)),
    transactions: state.transactions.filter(
      (transaction) => !removedTransactionIds.has(transaction.id),
    ),
    teamMembers: (state.teamMembers ?? []).filter(
      (member) => !removedMemberIds.has(member.id),
    ),
    deletedStayIds: Array.from(
      new Set([...(state.deletedStayIds ?? []), ...removedStayIds]),
    ),
    deletedTransactionIds: Array.from(
      new Set([
        ...(state.deletedTransactionIds ?? []),
        ...removedTransactionIds,
      ]),
    ),
    deletedMemberIds: Array.from(
      new Set([...(state.deletedMemberIds ?? []), ...removedMemberIds]),
    ),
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

export function migrateState(state: NomadState): NomadState {
  let version = state.version ?? 1;
  if (version < 2) {
    version = 2;
  }
  if (version < SCHEMA_VERSION) {
    version = SCHEMA_VERSION;
  }
  const now = new Date().toISOString();
  const team = seedTeam();
  const organizationId = state.organization?.id ?? team.organization.id;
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
    organization: state.organization
      ? {
          ...team.organization,
          ...state.organization,
          updatedAt: state.organization.updatedAt ?? now,
        }
      : {
          ...team.organization,
          updatedAt: now,
        },
    teamMembers: (state.teamMembers?.length
      ? state.teamMembers
      : team.teamMembers
    ).map((member) => {
      const consent = member.consent ?? {
        sharedFields: [
          "timezone",
          "region",
          "stays",
          "visa",
          "tax",
          "availability",
        ] as const,
        updatedAt: now,
      };
      return {
        ...member,
        organizationId: member.organizationId ?? organizationId,
        consent,
        updatedAt: member.updatedAt ?? now,
      };
    }),
    deletedStayIds: state.deletedStayIds ?? [],
    deletedTransactionIds: state.deletedTransactionIds ?? [],
    deletedMemberIds: state.deletedMemberIds ?? [],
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

export class LocalStorageDataStore implements DataStore {
  private listeners = new Set<() => void>();

  private handleStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY && event.key !== LEGACY_STORAGE_KEY) return;
    this.listeners.forEach((listener) => listener());
  };

  constructor() {
    if (typeof window !== "undefined") {
      window.addEventListener("storage", this.handleStorage);
    }
  }

  private readPersisted(): NomadState | null {
    if (typeof window === "undefined") return null;
    try {
      const raw = safeGet(STORAGE_KEY) ?? safeGet(LEGACY_STORAGE_KEY);
      if (!raw) return null;
      const state = migrateState(JSON.parse(raw) as NomadState);
      if (safeGet(STORAGE_KEY) === null) {
        safeSet(STORAGE_KEY, JSON.stringify(state));
      }
      return state;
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
    safeSet(STORAGE_KEY, JSON.stringify(state));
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

  async saveOrganization(organization: Organization): Promise<void> {
    const state = this.load();
    state.organization = {
      ...organization,
      updatedAt: new Date().toISOString(),
    };
    this.write(state);
  }

  async saveTeamMember(member: TeamMember): Promise<void> {
    const state = this.load();
    const nextMember = {
      ...member,
      updatedAt: new Date().toISOString(),
    };
    state.deletedMemberIds = (state.deletedMemberIds ?? []).filter(
      (id) => id !== member.id,
    );
    const index =
      state.teamMembers?.findIndex((item) => item.id === member.id) ?? -1;
    if (index >= 0) {
      const members = state.teamMembers ?? [];
      members[index] = nextMember;
      state.teamMembers = members;
    } else {
      state.teamMembers = [...(state.teamMembers ?? []), nextMember];
    }
    this.write(state);
  }

  async deleteTeamMember(id: string): Promise<void> {
    const state = this.load();
    state.deletedMemberIds = Array.from(
      new Set([...(state.deletedMemberIds ?? []), id]),
    );
    state.teamMembers = (state.teamMembers ?? []).filter(
      (member) => member.id !== id,
    );
    this.write(state);
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }
}
