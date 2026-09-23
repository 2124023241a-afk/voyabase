import { describe, expect, it } from "vitest";

import {
  SYNC_OUTBOX_KEY,
  SyncOutbox,
  type SyncOutboxStorage,
} from "./outbox";

class MemoryStorage implements SyncOutboxStorage {
  private values = new Map<string, string>();

  getItem(key: string): string | null {
    return this.values.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.values.set(key, value);
  }

  removeItem(key: string): void {
    this.values.delete(key);
  }
}

describe("SyncOutbox", () => {
  it("persists queued mutations and sequence progress", () => {
    const storage = new MemoryStorage();
    const outbox = new SyncOutbox(storage);

    const first = outbox.enqueue("save-stay", "stay-1");
    const second = outbox.enqueue("save-settings");

    expect(outbox.snapshot()).toMatchObject({
      pendingCount: 2,
      hasError: false,
    });
    expect(outbox.pendingThrough()).toBe(second);
    expect(storage.getItem(SYNC_OUTBOX_KEY)).not.toBeNull();

    const reloaded = new SyncOutbox(storage);
    expect(reloaded.snapshot()).toMatchObject({
      pendingCount: 2,
      hasError: false,
    });

    reloaded.complete(first, "2026-09-23T08:00:00.000Z");
    expect(reloaded.snapshot()).toEqual({
      pendingCount: 1,
      oldestQueuedAt: expect.any(String),
      lastSyncedAt: "2026-09-23T08:00:00.000Z",
      hasError: false,
    });

    const afterPartialSync = new SyncOutbox(storage);
    expect(afterPartialSync.pendingThrough()).toBe(second);
    expect(afterPartialSync.snapshot().pendingCount).toBe(1);

    afterPartialSync.complete(second);
    expect(afterPartialSync.snapshot()).toMatchObject({
      pendingCount: 0,
      hasError: false,
    });
    expect(new SyncOutbox(storage).snapshot().pendingCount).toBe(0);
  });

  it("retains a failed mutation and clears the error after success", () => {
    const storage = new MemoryStorage();
    const outbox = new SyncOutbox(storage);
    const sequence = outbox.enqueue("save-transaction", "tx-1");

    outbox.fail("offline");
    expect(outbox.snapshot()).toMatchObject({
      pendingCount: 1,
      hasError: true,
    });

    const reloaded = new SyncOutbox(storage);
    expect(reloaded.snapshot()).toMatchObject({
      pendingCount: 1,
      hasError: true,
    });

    reloaded.complete(sequence, "2026-09-23T09:00:00.000Z");
    expect(reloaded.snapshot()).toMatchObject({
      pendingCount: 0,
      hasError: false,
      lastSyncedAt: "2026-09-23T09:00:00.000Z",
    });
  });

  it("caps pending mutations while preserving the latest sequence", () => {
    const storage = new MemoryStorage();
    const outbox = new SyncOutbox(storage);

    for (let index = 0; index < 501; index += 1) {
      outbox.enqueue("replace-state");
    }

    expect(outbox.snapshot().pendingCount).toBe(500);
    expect(outbox.pendingThrough()).toBe(501);

    const reloaded = new SyncOutbox(storage);
    expect(reloaded.snapshot().pendingCount).toBe(500);
    expect(reloaded.pendingThrough()).toBe(501);
  });

  it("reloads mutations and completions persisted by another tab", () => {
    const storage = new MemoryStorage();
    const firstTab = new SyncOutbox(storage);
    const secondTab = new SyncOutbox(storage);

    const sequence = firstTab.enqueue("save-stay", "stay-cross-tab");
    secondTab.reload();

    expect(secondTab.snapshot().pendingCount).toBe(1);
    expect(secondTab.pendingThrough()).toBe(sequence);

    secondTab.complete(sequence, "2026-09-23T10:00:00.000Z");
    firstTab.reload();

    expect(firstTab.snapshot()).toMatchObject({
      pendingCount: 0,
      lastSyncedAt: "2026-09-23T10:00:00.000Z",
      hasError: false,
    });
  });
});
