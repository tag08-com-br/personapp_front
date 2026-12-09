import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  calculateHiddenChatTimeImpact,
  formatConsumedMinutesLabel,
} from '@/packages/core/src/index';
import { usePersonappData } from '@/src/app/PersonappContext';
import { getOrComputeCached } from '@/src/shared/api/memoryQueryCache';

/**
 * Aggregate off-session chat time metrics across all canonical patients
 * for the Professional ERP/CRM Command Cockpit.
 */
export function useSmartChatFleetMetrics() {
  const { state } = usePersonappData();

  return useMemo(
    () =>
      getOrComputeCached(
        'smart-chat-fleet-metrics',
        [state.smartChatThreads],
        () => {
          const proThreads = state.smartChatThreads.filter(
            (t) => !t.professionalId || t.professionalId === 'pro-camila',
          );
          const totalMinutes = proThreads.reduce(
            (sum, t) => sum + t.monthlyConsumedMinutes,
            0,
          );
          const perPatient = proThreads.map((thread) => ({
            thread,
            impact: calculateHiddenChatTimeImpact({
              consumedMinutes: thread.monthlyConsumedMinutes,
              sessionDurationMinutes: thread.standardSessionMinutes,
              sessionPrice: thread.sessionPrice,
            }),
          }));
          const overLimitPatients = perPatient
            .filter((item) => item.impact.consumptionTier === 'alto')
            .sort((a, b) => b.thread.monthlyConsumedMinutes - a.thread.monthlyConsumedMinutes);

          const totalFinancialImpact = perPatient.reduce(
            (sum, item) => sum + item.impact.estimatedFinancialImpact,
            0,
          );

          return {
            totalMinutes,
            formattedTotalDuration: formatConsumedMinutesLabel(totalMinutes),
            totalFinancialImpact: Math.round(totalFinancialImpact * 100) / 100,
            overLimitPatients,
            topOverLimitPatient: overLimitPatients[0] ?? null,
          };
        },
      ),
    [state.smartChatThreads],
  );
}

/**
 * Dedicated domain hook for Smart Chat thread lookup, hidden clinical time metrics,
 * notebook items, and progressive message history loading.
 */
export function useSmartChatMetrics(activeThreadId: string, initialMessagesCount: number = 12) {
  const { state } = usePersonappData();
  const [visibleMessagesCount, setVisibleMessagesCount] = useState(initialMessagesCount);

  useEffect(() => {
    setVisibleMessagesCount(initialMessagesCount);
  }, [activeThreadId, initialMessagesCount]);

  const activeThread = useMemo(
    () =>
      getOrComputeCached(
        `chat-thread:${activeThreadId}`,
        [state.smartChatThreads, activeThreadId],
        () =>
          state.smartChatThreads.find((t) => t.id === activeThreadId) ??
          state.smartChatThreads[0],
      ),
    [state.smartChatThreads, activeThreadId],
  );

  const notebookItems = useMemo(
    () =>
      getOrComputeCached(
        `chat-notebook:${activeThread?.id ?? 'none'}`,
        [state.nextSessionNotebook, activeThread?.id],
        () =>
          state.nextSessionNotebook.filter((item) => item.threadId === activeThread?.id),
      ),
    [state.nextSessionNotebook, activeThread?.id],
  );

  const hiddenTimeImpact = useMemo(
    () =>
      activeThread
        ? getOrComputeCached(
            `chat-hidden-impact:${activeThread.id}`,
            [
              activeThread.monthlyConsumedMinutes,
              activeThread.standardSessionMinutes,
              activeThread.sessionPrice,
            ],
            () =>
              calculateHiddenChatTimeImpact({
                consumedMinutes: activeThread.monthlyConsumedMinutes,
                sessionDurationMinutes: activeThread.standardSessionMinutes,
                sessionPrice: activeThread.sessionPrice,
              }),
          )
        : null,
    [activeThread],
  );

  const messageWindow = useMemo(() => {
    const all = activeThread?.messages ?? [];
    if (all.length <= visibleMessagesCount) {
      return {
        visibleMessages: all,
        hiddenOlderCount: 0,
        hasOlderMessages: false,
      };
    }
    const startIdx = all.length - visibleMessagesCount;
    return {
      visibleMessages: all.slice(startIdx),
      hiddenOlderCount: startIdx,
      hasOlderMessages: true,
    };
  }, [activeThread?.messages, visibleMessagesCount]);

  const loadOlderMessages = useCallback(() => {
    setVisibleMessagesCount((prev) => prev + initialMessagesCount);
  }, [initialMessagesCount]);

  return {
    activeThread,
    notebookItems,
    hiddenTimeImpact,
    visibleMessages: messageWindow.visibleMessages,
    hiddenOlderCount: messageWindow.hiddenOlderCount,
    hasOlderMessages: messageWindow.hasOlderMessages,
    loadOlderMessages,
  };
}
