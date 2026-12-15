import type {
  Organization,
  Settings,
  Stay,
  TeamMember,
  Transaction,
} from "../types";

export const SCHEMA_VERSION = 6;

export type SyncStatus = "local" | "syncing" | "synced" | "offline";

export interface SyncSnapshot {
  syncing: boolean;
  pendingCount: number;
  oldestQueuedAt?: string;
  lastSyncedAt?: string;
  hasError: boolean;
}

export interface NomadState {
  version: number;
  stays: Stay[];
  transactions: Transaction[];
  settings: Settings;
  organization?: Organization;
  teamMembers?: TeamMember[];
  updatedAt?: string;
  deletedStayIds?: string[];
  deletedTransactionIds?: string[];
  deletedMemberIds?: string[];
}

export interface DataStore {
  getState(): Promise<NomadState>;
  replaceState(state: NomadState): Promise<void>;
  saveStay(stay: Stay): Promise<void>;
  deleteStay(id: string): Promise<void>;
  saveTransaction(transaction: Transaction): Promise<void>;
  deleteTransaction(id: string): Promise<void>;
  saveSettings(settings: Settings): Promise<void>;
  saveOrganization(organization: Organization): Promise<void>;
  saveTeamMember(member: TeamMember): Promise<void>;
  deleteTeamMember(id: string): Promise<void>;
  subscribe(listener: () => void): () => void;
}

export type StoreWithSync = DataStore & {
  syncRemote?: () => Promise<boolean>;
  flushRemote?: () => Promise<void>;
  isRemote?: boolean;
  getSyncSnapshot?: () => SyncSnapshot;
  subscribeSync?: (listener: (snapshot: SyncSnapshot) => void) => () => void;
};
