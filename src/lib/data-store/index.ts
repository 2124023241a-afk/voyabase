import { createSupabaseClient } from "../supabase";
import { LocalStorageDataStore } from "./local";
import { SupabaseDataStore } from "./supabase";
import type { StoreWithSync } from "./types";

export { mergeStates } from "./merge";
export {
  LocalStorageDataStore,
  migrateState,
  seedState,
  STORAGE_KEY,
} from "./local";
export { SupabaseDataStore } from "./supabase";
export { SCHEMA_VERSION } from "./types";
export type { DataStore, NomadState, StoreWithSync } from "./types";

export function createDataStore(): StoreWithSync {
  const client = createSupabaseClient();
  if (client) return new SupabaseDataStore(client);
  return new LocalStorageDataStore();
}
