import { useCallback, useEffect, useState } from "react";
import { readOfflineCache, writeOfflineCache } from "./media";

const OFFLINE_QUEUE_KEY = "kisanvision_offline_queue_v1";

export type OfflineQueuedActionType =
  | "fasal_refresh"
  | "soil_plan_refresh"
  | "kharch_sync"
  | "keet_scan_note";

export interface OfflineQueuedAction {
  id: string;
  type: OfflineQueuedActionType;
  label: string;
  payload: Record<string, unknown>;
  createdAt: string;
}

const listeners = new Set<() => void>();

function notifyListeners() {
  listeners.forEach((fn) => {
    try {
      fn();
    } catch {
      // Ignore subscriber errors safely
    }
  });
}

export function getOfflineQueue(): OfflineQueuedAction[] {
  return readOfflineCache<OfflineQueuedAction[]>(OFFLINE_QUEUE_KEY, []);
}

export function enqueueOfflineAction(
  type: OfflineQueuedActionType,
  label: string,
  payload: Record<string, unknown> = {}
): OfflineQueuedAction {
  const existing = getOfflineQueue();
  // Avoid exact duplicate queued items of the same type + label
  const deduped = existing.filter(
    (item) => !(item.type === type && item.label === label)
  );
  const entry: OfflineQueuedAction = {
    id: `oq-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    type,
    label,
    payload,
    createdAt: new Date().toISOString(),
  };
  const next = [entry, ...deduped].slice(0, 25);
  writeOfflineCache(OFFLINE_QUEUE_KEY, next);
  notifyListeners();
  return entry;
}

export function removeOfflineAction(id: string): void {
  const next = getOfflineQueue().filter((item) => item.id !== id);
  writeOfflineCache(OFFLINE_QUEUE_KEY, next);
  notifyListeners();
}

export function clearOfflineQueue(): void {
  writeOfflineCache(OFFLINE_QUEUE_KEY, []);
  notifyListeners();
}

export function useOfflineQueue(isOffline: boolean) {
  const [queue, setQueue] = useState<OfflineQueuedAction[]>(() =>
    getOfflineQueue()
  );
  const [justSyncedCount, setJustSyncedCount] = useState<number>(0);

  useEffect(() => {
    const syncState = () => setQueue(getOfflineQueue());
    listeners.add(syncState);
    return () => {
      listeners.delete(syncState);
    };
  }, []);

  // Auto-sync queued offline actions when connection returns
  useEffect(() => {
    if (isOffline) return;
    const pending = getOfflineQueue();
    if (pending.length === 0) return;

    const timer = setTimeout(() => {
      const count = pending.length;
      // Dispatch a custom event so active screens can re-run any pending refresh cleanly
      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("kisanvision:offline-queue-sync", {
            detail: { actions: pending },
          })
        );
      }
      clearOfflineQueue();
      setJustSyncedCount(count);
      setTimeout(() => setJustSyncedCount(0), 5000);
    }, 1200);

    return () => clearTimeout(timer);
  }, [isOffline]);

  const enqueue = useCallback(
    (
      type: OfflineQueuedActionType,
      label: string,
      payload: Record<string, unknown> = {}
    ) => enqueueOfflineAction(type, label, payload),
    []
  );

  return {
    queue,
    pendingCount: queue.length,
    justSyncedCount,
    enqueue,
    clearQueue: clearOfflineQueue,
  };
}
