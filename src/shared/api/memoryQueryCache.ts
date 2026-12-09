/**
 * Lightweight in-memory query cache & progressive pagination utilities.
 * Keeps derived domain queries (timelines, financial metrics, patient rosters)
 * memoized across renders and avoids repeated filtering/sorting inside JSX.
 */

interface CacheEntry<T> {
  deps: readonly unknown[];
  value: T;
  lastAccessed: number;
}

const DEFAULT_MAX_ENTRIES = 64;
const queryCacheStore = new Map<string, CacheEntry<unknown>>();

function shallowDepsEqual(a: readonly unknown[], b: readonly unknown[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (!Object.is(a[i], b[i])) return false;
  }
  return true;
}

export function getOrComputeCached<T>(
  cacheKey: string,
  deps: readonly unknown[],
  compute: () => T,
  maxEntries: number = DEFAULT_MAX_ENTRIES,
): T {
  const existing = queryCacheStore.get(cacheKey);
  if (existing && shallowDepsEqual(existing.deps, deps)) {
    existing.lastAccessed = Date.now();
    return existing.value as T;
  }

  const computed = compute();
  if (queryCacheStore.size >= maxEntries && !queryCacheStore.has(cacheKey)) {
    let oldestKey: string | null = null;
    let oldestTime = Infinity;
    for (const [k, entry] of queryCacheStore.entries()) {
      if (entry.lastAccessed < oldestTime) {
        oldestTime = entry.lastAccessed;
        oldestKey = k;
      }
    }
    if (oldestKey !== null) {
      queryCacheStore.delete(oldestKey);
    }
  }

  queryCacheStore.set(cacheKey, {
    deps: [...deps],
    value: computed,
    lastAccessed: Date.now(),
  });

  return computed;
}

export function invalidateMemoryQueryCache(prefix?: string): void {
  if (!prefix) {
    queryCacheStore.clear();
    return;
  }
  for (const key of queryCacheStore.keys()) {
    if (key.startsWith(prefix)) {
      queryCacheStore.delete(key);
    }
  }
}

export function getMemoryQueryCacheSize(): number {
  return queryCacheStore.size;
}

export interface ProgressivePageResult<T> {
  visibleItems: T[];
  totalCount: number;
  visibleCount: number;
  remainingCount: number;
  hasMore: boolean;
}

export function paginateItems<T>(
  items: readonly T[],
  visibleLimit: number,
): ProgressivePageResult<T> {
  const safeLimit = Math.max(1, Math.floor(visibleLimit));
  const totalCount = items.length;
  const visibleItems = totalCount <= safeLimit ? [...items] : items.slice(0, safeLimit);
  const visibleCount = visibleItems.length;
  const remainingCount = Math.max(0, totalCount - visibleCount);

  return {
    visibleItems,
    totalCount,
    visibleCount,
    remainingCount,
    hasMore: remainingCount > 0,
  };
}
