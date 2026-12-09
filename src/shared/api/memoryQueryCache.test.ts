import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getMemoryQueryCacheSize,
  getOrComputeCached,
  invalidateMemoryQueryCache,
  paginateItems,
} from './memoryQueryCache';
import {
  cancelPendingSnapshotWrite,
  scheduleCachedSnapshotWrite,
} from './queryCache';

test('getOrComputeCached returns cached result on identical deps and recomputes on dep change', () => {
  invalidateMemoryQueryCache();
  let computeCalls = 0;
  const listA = [1, 2, 3];
  const listB = [1, 2, 3, 4];

  const first = getOrComputeCached('timeline:p1', [listA, 'p1'], () => {
    computeCalls += 1;
    return listA.reduce((acc, n) => acc + n, 0);
  });

  const second = getOrComputeCached('timeline:p1', [listA, 'p1'], () => {
    computeCalls += 1;
    return 999;
  });

  assert.equal(first, 6);
  assert.equal(second, 6);
  assert.equal(computeCalls, 1);

  const third = getOrComputeCached('timeline:p1', [listB, 'p1'], () => {
    computeCalls += 1;
    return listB.reduce((acc, n) => acc + n, 0);
  });

  assert.equal(third, 10);
  assert.equal(computeCalls, 2);
});

test('invalidateMemoryQueryCache clears targeted prefix and respects LRU maxEntries', () => {
  invalidateMemoryQueryCache();
  getOrComputeCached('fin:a', [1], () => 'a', 2);
  getOrComputeCached('fin:b', [2], () => 'b', 2);
  getOrComputeCached('chat:c', [3], () => 'c', 2);

  assert.equal(getMemoryQueryCacheSize(), 2);

  invalidateMemoryQueryCache('chat:');
  assert.equal(getMemoryQueryCacheSize(), 1);
  invalidateMemoryQueryCache();
  assert.equal(getMemoryQueryCacheSize(), 0);
});

test('paginateItems slices progressively and computes remainingCount/hasMore accurately', () => {
  const items = ['e1', 'e2', 'e3', 'e4', 'e5'];
  const page1 = paginateItems(items, 2);
  assert.deepEqual(page1.visibleItems, ['e1', 'e2']);
  assert.equal(page1.totalCount, 5);
  assert.equal(page1.remainingCount, 3);
  assert.equal(page1.hasMore, true);

  const page2 = paginateItems(items, 6);
  assert.deepEqual(page2.visibleItems, items);
  assert.equal(page2.remainingCount, 0);
  assert.equal(page2.hasMore, false);
});

test('scheduleCachedSnapshotWrite debounces rapid state updates and writes only latest snapshot once', async () => {
  const written: Array<{ rev: number }> = [];
  const fakeWriter = (snapshot: { rev: number }) => {
    written.push(snapshot);
  };

  scheduleCachedSnapshotWrite({ rev: 1 }, 35, fakeWriter);
  scheduleCachedSnapshotWrite({ rev: 2 }, 35, fakeWriter);
  scheduleCachedSnapshotWrite({ rev: 3 }, 35, fakeWriter);

  assert.equal(written.length, 0);
  await new Promise((resolve) => setTimeout(resolve, 65));

  assert.equal(written.length, 1);
  assert.deepEqual(written[0], { rev: 3 });

  scheduleCachedSnapshotWrite({ rev: 4 }, 35, fakeWriter);
  cancelPendingSnapshotWrite();
  await new Promise((resolve) => setTimeout(resolve, 65));
  assert.equal(written.length, 1);
});
