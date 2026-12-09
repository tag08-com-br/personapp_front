import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FinancialSessionRecord } from '@/src/entities';
import {
  calculateFinancialHealthReport,
  calculatePaymentFeeBreakdown,
  getPaymentMethodLabel,
  getPaymentStatusLabel,
  getResolvedPaidAmount,
} from '@/packages/core/src/index';
import { usePersonappData } from '@/src/app/PersonappContext';
import {
  getOrComputeCached,
  paginateItems,
} from '@/src/shared/api/memoryQueryCache';

export type FinancialStatusFilter = 'todos' | 'pago' | 'pendente' | 'parcial';

export interface EnrichedFinancialRow {
  record: FinancialSessionRecord;
  methodLabel: string;
  statusLabel: 'Quitado' | 'Pendente' | 'Parcial';
  paidAmount: number;
  remainingAmount: number;
  fee: number;
  net: number;
}

/**
 * Dedicated domain hook for Financial & Tax Intelligence metrics.
 * Caches heavy tax/margin reports and administrative payment breakdowns in memory and provides progressive pagination.
 */
export function useFinancialMetrics(
  statusFilter: FinancialStatusFilter = 'todos',
  pageSize: number = 5,
) {
  const { state } = usePersonappData();
  const [visibleLimit, setVisibleLimit] = useState(pageSize);

  useEffect(() => {
    setVisibleLimit(pageSize);
  }, [statusFilter, pageSize]);

  const healthReport = useMemo(
    () =>
      getOrComputeCached(
        'financial-health-report',
        [state.financials, state.clinicExpenses, state.taxProfile],
        () =>
          calculateFinancialHealthReport({
            financials: state.financials,
            expenses: state.clinicExpenses,
            taxProfile: state.taxProfile,
          }),
      ),
    [state.financials, state.clinicExpenses, state.taxProfile],
  );

  const filteredRows = useMemo<EnrichedFinancialRow[]>(
    () =>
      getOrComputeCached(
        `financial-rows:${statusFilter}`,
        [state.financials, statusFilter],
        () => {
          const filtered =
            statusFilter === 'todos'
              ? state.financials
              : statusFilter === 'pendente'
                ? state.financials.filter(
                    (rec) => rec.status === 'pendente' || rec.status === 'atrasado',
                  )
                : state.financials.filter((rec) => rec.status === statusFilter);
          return filtered.map((rec) => {
            const fallback = calculatePaymentFeeBreakdown({
              grossAmount: rec.amount,
              method: rec.paymentMethod ?? 'pix_direto',
              installments: rec.installments,
            });
            const paidAmount = getResolvedPaidAmount(rec);
            const remainingAmount = Math.max(0, Math.round((rec.amount - paidAmount) * 100) / 100);
            return {
              record: rec,
              methodLabel: getPaymentMethodLabel(rec.paymentMethod ?? 'pix_direto'),
              statusLabel: getPaymentStatusLabel(rec.status),
              paidAmount,
              remainingAmount,
              fee: rec.gatewayFeeAmount ?? fallback.gatewayFeeAmount,
              net: rec.netReceivedAmount ?? fallback.netReceivedAmount,
            };
          });
        },
      ),
    [state.financials, statusFilter],
  );

  const page = useMemo(
    () => paginateItems(filteredRows, visibleLimit),
    [filteredRows, visibleLimit],
  );

  const loadMore = useCallback(() => {
    setVisibleLimit((prev) => prev + pageSize);
  }, [pageSize]);

  return {
    healthReport,
    allFilteredRows: filteredRows,
    visibleRows: page.visibleItems,
    totalFilteredCount: page.totalCount,
    remainingCount: page.remainingCount,
    hasMore: page.hasMore,
    loadMore,
  };
}
