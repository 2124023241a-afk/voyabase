import type { Settings, Stay, Transaction } from "../types";

export const SCHEMA_VERSION = 4;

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

export type StoreWithSync = DataStore & {
  syncRemote?: () => Promise<void>;
  flushRemote?: () => Promise<void>;
  isRemote?: boolean;
};
