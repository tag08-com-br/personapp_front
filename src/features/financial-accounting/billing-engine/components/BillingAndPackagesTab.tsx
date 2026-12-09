import React, { Suspense, lazy, useMemo, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  Plus,
  SlidersHorizontal,
} from 'lucide-react';
import type { AdministrativePaymentMethod } from '@/src/entities';
import {
  ADMINISTRATIVE_PAYMENT_METHODS,
  formatSignedMinutes,
  getCostCenterLabel,
  normalizePaymentMethod,
} from '@/packages/core/src/index';
import { formatCurrencyBRL } from '@/packages/utils/src/index';
import { usePersonapp } from '@/src/app/PersonappContext';
import {
  useFinancialMetrics,
  type FinancialStatusFilter,
} from '../../hooks/useFinancialMetrics';

const PackageCheckoutModal = lazy(() =>
  import('./PackageCheckoutModal').then((m) => ({
    default: m.PackageCheckoutModal,
  })),
);

interface BillingAndPackagesTabProps {
  onNotify?: (msg: string) => void;
}

export const BillingAndPackagesTab = React.memo(function BillingAndPackagesTab({
  onNotify,
}: BillingAndPackagesTabProps) {
  const {
    state,
    toggleFinancialStatus,
    payFinancialRecordWithMethod,
    purchasePatientPackage,
  } = usePersonapp();

  const [statusFilter, setStatusFilter] = useState<FinancialStatusFilter>('todos');
  const [checkoutAccountId, setCheckoutAccountId] = useState<string | null>(null);
  const [editingRecordId, setEditingRecordId] = useState<string | null>(null);
  const [settleMethod, setSettleMethod] = useState<AdministrativePaymentMethod>('pix_direto');
  const [partialAmountInput, setPartialAmountInput] = useState<string>('');

  const {
    visibleRows,
    hasMore,
    remainingCount,
    loadMore,
  } = useFinancialMetrics(statusFilter, 5);

  const adminSummary = useMemo(() => {
    let quitadoTotal = 0;
    let quitadoCount = 0;
    let pendenteTotal = 0;
    let pendenteCount = 0;
    let parcialRecebido = 0;
    let parcialCount = 0;

    for (const rec of state.financials) {
      if (rec.status === 'pago') {
        quitadoCount += 1;
        quitadoTotal += rec.amount;
      } else if (rec.status === 'parcial') {
        parcialCount += 1;
        const paid = rec.paidAmount ?? Math.round(rec.amount * 0.5 * 100) / 100;
        parcialRecebido += paid;
        pendenteTotal += Math.max(0, rec.amount - paid);
      } else {
        pendenteCount += 1;
        pendenteTotal += rec.amount;
      }
    }

    return {
      quitadoTotal,
      quitadoCount,
      pendenteTotal,
      pendenteCount,
      parcialRecebido,
      parcialCount,
    };
  }, [state.financials]);

  const checkoutAccount = useMemo(
    () => state.patientSessionAccounts.find((a) => a.patientId === checkoutAccountId),
    [state.patientSessionAccounts, checkoutAccountId],
  );

  const handleOneClickSettle = (
    recId: string,
    patientName: string,
    fallbackMethod?: AdministrativePaymentMethod,
  ) => {
    const method = fallbackMethod ?? 'pix_direto';
    const res = payFinancialRecordWithMethod(recId, method, 1, {
      settlementType: 'pago',
    });
    setEditingRecordId(null);
    onNotify?.(
      res.autoIssuedCode
        ? `Pagamento de ${patientName} registrado como Quitado · Recibo ${res.autoIssuedCode} (IF-04) liberado na Carteira.`
        : `Pagamento de ${patientName} registrado como Quitado · Recibo Financeiro (IF-04) liberado na Carteira.`,
    );
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Controle Administrativo Direto (Sem Subadquirência) */}
        <section
          aria-label="Resumo administrativo de recebimentos diretos"
          className="lg:col-span-5 bg-white rounded-3xl border border-[#E6E8EF] p-5 sm:p-6 space-y-4"
        >
          <div className="space-y-1">
            <h2 className="font-display font-bold text-sm text-[#141519]">
              Controle Administrativo de Recebimentos
            </h2>
            <p className="text-xs text-[#646874]">
              Registro direto (Pix Direto, TED, Maquininha ou Dinheiro), sem retenção intermediária.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-2.5">
            <div className="rounded-2xl bg-[#F3FCE9] px-4 py-3 flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-[#1E4610]">
                Quitados ({adminSummary.quitadoCount})
              </p>
              <p className="font-mono font-bold text-base tabular-nums text-[#16A34A]">
                {formatCurrencyBRL(adminSummary.quitadoTotal)}
              </p>
            </div>

            <div className="rounded-2xl bg-[#F7F7FA] px-4 py-3 flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-[#5B3FD6]">
                Parciais ({adminSummary.parcialCount})
              </p>
              <p className="font-mono font-bold text-base tabular-nums text-[#141519]">
                {formatCurrencyBRL(adminSummary.parcialRecebido)}
              </p>
            </div>

            <div className="rounded-2xl bg-[#FFF7ED] px-4 py-3 flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-[#A23B1B]">
                Pendente ({adminSummary.pendenteCount + adminSummary.parcialCount})
              </p>
              <p className="font-mono font-bold text-base tabular-nums text-[#A23B1B]">
                {formatCurrencyBRL(adminSummary.pendenteTotal)}
              </p>
            </div>
          </div>

          <p className="text-[11px] font-medium text-[#1E4610]">
            100% repasse direto ao profissional
          </p>
        </section>

        {/* Saldos de Pacotes & Banco de Minutos */}
        <section
          aria-label="Pacotes de sessões e banco de minutos por paciente"
          className="lg:col-span-7 bg-white rounded-3xl border border-[#E6E8EF] p-5 sm:p-6 space-y-4"
        >
          <div>
            <h2 className="font-display font-bold text-sm text-[#141519]">
              Pacotes de Sessões &amp; Banco de Minutos
            </h2>
            <p className="text-xs text-[#646874]">
              Baixa automática ao encerrar sessão ou registrar falta (&lt;{state.sessionPolicy.cancellationWindowHours}h), com Termo de Ciência ativo.
            </p>
          </div>

          <div className="divide-y divide-[#F0F1F6]">
            {state.patientSessionAccounts.map((acc) => (
              <div
                key={acc.patientId}
                className="py-3.5 first:pt-1 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-display font-bold text-sm text-[#141519]">{acc.patientName}</p>
                    <span className="font-mono text-xs font-semibold text-[#5B3FD6] tabular-nums">
                      · Banco {formatSignedMinutes(acc.minuteBankDelta)}
                    </span>
                  </div>
                  <p className="text-xs text-[#4B4F5C]">
                    {acc.billingMode === 'pacote'
                      ? `${acc.packageName ?? 'Pacote'} · ${acc.packageRemainingCredits}/${acc.packageTotalCredits} créditos`
                      : `Sessão Avulsa · ${formatCurrencyBRL(acc.sessionPrice)}`}
                    {acc.nextRenewalDateLabel ? ` · Renovação ${acc.nextRenewalDateLabel}` : ''}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setCheckoutAccountId(acc.patientId)}
                  className="py-2 px-3.5 rounded-full bg-[#F7F7FA] hover:bg-[#141519] hover:text-white text-xs font-semibold text-[#141519] inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Registrar / Renovar Pacote</span>
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Tabela de Lançamentos Administrativos */}
      <section className="bg-white rounded-3xl border border-[#E6E8EF] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#F0F1F6] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-bold text-sm text-[#141519]">
              Controle de Cobranças &amp; Quitações
            </h2>
            <p className="text-xs text-[#646874]">
              Status claros (Quitado, Pendente, Parcial). Ao quitar em 1 clique, o Recibo Financeiro (IF-04) é liberado na Carteira do Paciente.
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-[#F7F7FA] rounded-full self-start sm:self-auto">
            {(
              [
                { id: 'todos', label: 'Todos' },
                { id: 'pago', label: 'Quitado' },
                { id: 'pendente', label: 'Pendente' },
                { id: 'parcial', label: 'Parcial' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setStatusFilter(f.id)}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                  statusFilter === f.id
                    ? 'bg-[#141519] text-white'
                    : 'text-[#646874] hover:text-[#141519]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E6E8EF] text-[11px] uppercase tracking-wide text-[#646874] bg-[#F7F7FA]">
                <th className="py-3 px-4 font-semibold">Paciente &amp; Centro</th>
                <th className="py-3 px-3 font-semibold">Data &amp; Meio</th>
                <th className="py-3 px-3 font-semibold text-right">Valor Total</th>
                <th className="py-3 px-3 font-semibold text-right">Recebido</th>
                <th className="py-3 px-3 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6E8EF] text-sm">
              {visibleRows.map(({ record: rec, methodLabel, statusLabel, paidAmount, remainingAmount }) => {
                const statusColor =
                  statusLabel === 'Quitado'
                    ? 'text-[#16A34A]'
                    : statusLabel === 'Parcial'
                      ? 'text-[#5B3FD6]'
                      : rec.status === 'atrasado'
                        ? 'text-[#DC2626]'
                        : 'text-[#D97706]';
                const isEditing = editingRecordId === rec.id;

                return (
                  <React.Fragment key={rec.id}>
                    <tr className="hover:bg-[#F7F7FA]/70 transition-colors">
                      <td className="py-3 px-4">
                        <p className="font-medium text-xs sm:text-sm text-[#141519]">
                          {rec.patientName}
                        </p>
                        <p className="text-[11px] text-[#646874]">
                          {rec.costCenter ? getCostCenterLabel(rec.costCenter) : rec.modality} · {rec.receiptCode}
                          {rec.originEvent === 'falta_consumida' ? ' · Falta <24h' : ''}
                          {rec.fiscalStatus === 'emitido' ? ' · Recibo IF-04 liberado' : ''}
                        </p>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <p className="font-mono text-xs tabular-nums text-[#141519]">
                          {rec.dateLabel} · {rec.timeLabel}
                        </p>
                        <p className="text-[11px] text-[#646874]">{methodLabel}</p>
                      </td>
                      <td className="py-3 px-3 font-mono text-xs font-semibold text-right tabular-nums text-[#141519] whitespace-nowrap">
                        {formatCurrencyBRL(rec.amount)}
                      </td>
                      <td className="py-3 px-3 font-mono text-xs font-bold text-right tabular-nums whitespace-nowrap">
                        <span
                          className={
                            statusLabel === 'Quitado'
                              ? 'text-[#16A34A]'
                              : statusLabel === 'Parcial'
                                ? 'text-[#5B3FD6]'
                                : 'text-[#646874]'
                          }
                        >
                          {formatCurrencyBRL(paidAmount)}
                        </span>
                        {remainingAmount > 0 && statusLabel === 'Parcial' && (
                          <span className="block text-[10px] font-normal text-[#646874]">
                            Falta {formatCurrencyBRL(remainingAmount)}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span className={`text-xs font-semibold ${statusColor}`}>
                          {statusLabel}
                        </span>
                        {rec.status === 'atrasado' && (
                          <span className="block text-[10px] text-[#DC2626]">Em atraso</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {rec.status === 'pago' ? (
                          <button
                            type="button"
                            onClick={() => {
                              toggleFinancialStatus(rec.id);
                              onNotify?.(`Cobrança de ${rec.patientName} reaberta como Pendente.`);
                            }}
                            className="px-3 py-1.5 rounded-full border border-[#E6E8EF] text-xs font-medium text-[#646874] hover:text-[#141519] hover:border-[#141519] transition-colors"
                          >
                            Reabrir
                          </button>
                        ) : (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              data-testid={`settle-payment-btn-${rec.id}`}
                              onClick={() =>
                                handleOneClickSettle(
                                  rec.id,
                                  rec.patientName,
                                  normalizePaymentMethod(rec.paymentMethod),
                                )
                              }
                              className="px-3 py-1.5 rounded-full bg-[#16A34A] text-white text-xs font-semibold hover:bg-[#15803d] transition-colors inline-flex items-center gap-1.5"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Registrar Pagamento Recebido</span>
                            </button>
                            <button
                              type="button"
                              aria-label={`Ajustar meio ou valor parcial de ${rec.patientName}`}
                              onClick={() => {
                                if (isEditing) {
                                  setEditingRecordId(null);
                                } else {
                                  setEditingRecordId(rec.id);
                                  setSettleMethod(normalizePaymentMethod(rec.paymentMethod));
                                  setPartialAmountInput(
                                    String(Math.round(rec.amount * 0.5 * 100) / 100),
                                  );
                                }
                              }}
                              className="p-1.5 rounded-full border border-[#E6E8EF] text-[#646874] hover:text-[#141519] hover:border-[#141519] transition-colors"
                              title="Escolher meio de pagamento ou registrar valor parcial"
                            >
                              <SlidersHorizontal className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                    {isEditing && (
                      <tr className="bg-[#F7F7FA]">
                        <td colSpan={6} className="px-4 py-3.5">
                          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-xs font-semibold text-[#141519] inline-flex items-center gap-1.5">
                                <CreditCard className="w-3.5 h-3.5 text-[#5B3FD6]" />
                                Meio recebido:
                              </span>
                              {ADMINISTRATIVE_PAYMENT_METHODS.map((opt) => (
                                <button
                                  key={opt.id}
                                  type="button"
                                  onClick={() => setSettleMethod(opt.id)}
                                  className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                                    settleMethod === opt.id
                                      ? 'bg-[#141519] text-white'
                                      : 'bg-white border border-[#E6E8EF] text-[#4B4F5C] hover:border-[#141519]'
                                  }`}
                                >
                                  {opt.label}
                                </button>
                              ))}
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              <label className="text-xs text-[#646874] inline-flex items-center gap-1.5">
                                <span>Parcial (R$):</span>
                                <input
                                  type="number"
                                  min="1"
                                  max={rec.amount}
                                  step="10"
                                  value={partialAmountInput}
                                  onChange={(e) => setPartialAmountInput(e.target.value)}
                                  className="w-24 px-2.5 py-1 rounded-xl border border-[#E6E8EF] bg-white font-mono text-xs tabular-nums text-[#141519]"
                                />
                              </label>
                              <button
                                type="button"
                                onClick={() => {
                                  const val = Number(partialAmountInput.replace(',', '.')) || rec.amount * 0.5;
                                  payFinancialRecordWithMethod(rec.id, settleMethod, 1, {
                                    settlementType: 'parcial',
                                    receivedAmount: val,
                                  });
                                  setEditingRecordId(null);
                                  onNotify?.(
                                    `Recebimento parcial (${formatCurrencyBRL(val)}) registrado para ${rec.patientName}.`,
                                  );
                                }}
                                className="px-3.5 py-1.5 rounded-full bg-[#5B3FD6] text-white text-xs font-semibold hover:bg-[#4c32bc] transition-colors"
                              >
                                Registrar Parcial
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleOneClickSettle(rec.id, rec.patientName, settleMethod)
                                }
                                className="px-4 py-1.5 rounded-full bg-[#16A34A] text-white text-xs font-semibold hover:bg-[#15803d] transition-colors"
                              >
                                Quitar 100% e Liberar Recibo
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingRecordId(null)}
                                className="px-2.5 py-1.5 rounded-full text-xs text-[#646874] hover:text-[#141519]"
                              >
                                Cancelar
                              </button>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>

        {hasMore && (
          <div className="p-4 border-t border-[#F0F1F6] flex justify-center">
            <button
              type="button"
              onClick={loadMore}
              data-testid="billing-load-more"
              className="px-4 py-2 rounded-full bg-[#F7F7FA] hover:bg-[#141519] hover:text-white text-xs font-semibold text-[#141519] transition-colors"
            >
              Carregar mais lançamentos ({remainingCount} restantes)
            </button>
          </div>
        )}
      </section>

      {checkoutAccount && (
        <Suspense fallback={null}>
          <PackageCheckoutModal
            open={Boolean(checkoutAccount)}
            onClose={() => setCheckoutAccountId(null)}
            patientName={checkoutAccount.patientName}
            unitSessionPrice={checkoutAccount.sessionPrice ?? 240}
            viewerRole="profissional"
            cancellationWindowHours={state.sessionPolicy.cancellationWindowHours}
            onConfirmPurchase={(payload) => {
              const res = purchasePatientPackage({
                patientId: checkoutAccount.patientId,
                ...payload,
              });
              if (res.ok) {
                onNotify?.(
                  res.autoIssuedCode
                    ? `Pacote de ${payload.sessionsQuantity} sessões registrado para ${checkoutAccount.patientName} · Recibo ${res.autoIssuedCode} (IF-04) liberado.`
                    : `Pacote de ${payload.sessionsQuantity} sessões registrado para ${checkoutAccount.patientName} como ${res.status === 'parcial' ? 'Parcial' : 'Pendente'}.`,
                );
              }
              return res;
            }}
          />
        </Suspense>
      )}
    </div>
  );
});
