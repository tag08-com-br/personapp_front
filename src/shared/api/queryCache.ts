/**
 * Anti-corruption persistence & query cache adapter.
 * Keeps DTO serialization/localStorage isolated from React screens and domain entities,
 * using a 400ms debounce to prevent main-thread jank while typing or navigating.
 */
const STORAGE_KEY = 'personapp_prototype_state_v3';
export const SNAPSHOT_DEBOUNCE_MS = 400;

let pendingWriteTimer: ReturnType<typeof setTimeout> | null = null;

export function readCachedSnapshot<T>(fallbackFactory: () => T): T {
  const fallback = fallbackFactory();
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<T>;
    return { ...fallback, ...parsed };
  } catch {
    return fallback;
  }
}

export function writeCachedSnapshot<T>(snapshot: T): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore browser quota issues
  }
}

export function cancelPendingSnapshotWrite(): void {
  if (pendingWriteTimer !== null) {
    clearTimeout(pendingWriteTimer);
    pendingWriteTimer = null;
  }
}

export function scheduleCachedSnapshotWrite<T>(
  snapshot: T,
  delayMs: number = SNAPSHOT_DEBOUNCE_MS,
  writer: (data: T) => void = writeCachedSnapshot,
): () => void {
  cancelPendingSnapshotWrite();
  pendingWriteTimer = setTimeout(() => {
    pendingWriteTimer = null;
    writer(snapshot);
  }, delayMs);

  return () => {
    cancelPendingSnapshotWrite();
  };
}

export function clearCachedSnapshot(): void {
  cancelPendingSnapshotWrite();
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage removal errors
  }
}
