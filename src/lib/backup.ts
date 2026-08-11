import type { NomadState } from "./data-store";

export function serializeBackup(state: NomadState): string {
  return JSON.stringify(
    {
      ...state,
      exportedAt: new Date().toISOString(),
    },
    null,
    2,
  );
}

export function backupFileName(): string {
  const today = new Date().toISOString().slice(0, 10);
  return `nomad-os-backup-${today}.json`;
}

export function parseBackup(text: string): NomadState {
  const parsed = JSON.parse(text) as Partial<NomadState>;
  if (
    !parsed ||
    !Array.isArray(parsed.stays) ||
    !Array.isArray(parsed.transactions) ||
    !parsed.settings
  ) {
    throw new Error("Invalid backup file");
  }
  return {
    version: parsed.version ?? 3,
    stays: parsed.stays,
    transactions: parsed.transactions,
    settings: parsed.settings,
    organization: parsed.organization,
    teamMembers: parsed.teamMembers,
    updatedAt: parsed.updatedAt,
    deletedStayIds: parsed.deletedStayIds,
    deletedTransactionIds: parsed.deletedTransactionIds,
    deletedMemberIds: parsed.deletedMemberIds,
  };
}
