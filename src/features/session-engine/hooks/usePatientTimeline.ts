import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ClinicalTimelineEntry, PatientSessionAccount } from '@/src/entities';
import { usePersonapp } from '@/src/app/PersonappContext';
import {
  getOrComputeCached,
  paginateItems,
} from '@/src/shared/api/memoryQueryCache';

export interface PatientTimelineQueryResult {
  allEntries: ClinicalTimelineEntry[];
  visibleEntries: ClinicalTimelineEntry[];
  totalCount: number;
  remainingCount: number;
  hasMore: boolean;
  account: PatientSessionAccount | undefined;
  loadMore: () => void;
  resetPagination: () => void;
}

/**
 * Dedicated domain hook for Patient Clinical Timeline.
 * Uses in-memory cache + progressive pagination to avoid repeated filtering/sorting in JSX.
 */
export function usePatientTimeline(
  patientId: string,
  pageSize: number = 3,
): PatientTimelineQueryResult {
  const { state } = usePersonapp();
  const [visibleLimit, setVisibleLimit] = useState(pageSize);

  useEffect(() => {
    setVisibleLimit(pageSize);
  }, [patientId, pageSize]);

  const allEntries = useMemo(
    () =>
      getOrComputeCached(
        `patient-timeline:${patientId}`,
        [state.clinicalTimeline, patientId],
        () => state.clinicalTimeline.filter((e) => e.patientId === patientId),
      ),
    [state.clinicalTimeline, patientId],
  );

  const account = useMemo(
    () =>
      getOrComputeCached(
        `patient-account:${patientId}`,
        [state.patientSessionAccounts, patientId],
        () => state.patientSessionAccounts.find((a) => a.patientId === patientId),
      ),
    [state.patientSessionAccounts, patientId],
  );

  const page = useMemo(
    () => paginateItems(allEntries, visibleLimit),
    [allEntries, visibleLimit],
  );

  const loadMore = useCallback(() => {
    setVisibleLimit((prev) => prev + pageSize);
  }, [pageSize]);

  const resetPagination = useCallback(() => {
    setVisibleLimit(pageSize);
  }, [pageSize]);

  return {
    allEntries,
    visibleEntries: page.visibleItems,
    totalCount: page.totalCount,
    remainingCount: page.remainingCount,
    hasMore: page.hasMore,
    account,
    loadMore,
    resetPagination,
  };
}
