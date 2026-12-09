import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  FileCheck2,
  Landmark,
  Plus,
  Receipt,
  ShieldCheck,
  Trash2,
  UserCheck,
  Wallet,
  X,
} from 'lucide-react';
import type { ExpenseCategory, FinancialSessionRecord, FiscalDocumentRecord } from '@/src/entities';
import {
  buildComparativeCashflowSeries,
  computeFinancialHeroVaultSummary,
  computeRevenueOriginByService,
  getExpenseCategoryLabel,
  getPaymentMethodLabel,
  groupExtratoVivoByDate,
  type ComparativeCashflowPeriod,
  type ExtratoVivoItem,
} from '@/packages/core/src/index';
import { formatCurrencyBRL } from '@/packages/utils/src/index';
import { useNavigation } from '@/src/app/NavigationContext';
import { usePersonappData } from '@/src/app/PersonappContext';
import { useFinancialMetrics } from '../../hooks/useFinancialMetrics';
import { getCanonicalPatientCpf } from '../../utils/sessionFinanceCircuitLogic';

interface CashflowAndTaxTabProps {
  onNotify?: (msg: string) => void;
}

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'aluguel_sala',
  'conselho_crp_crm',
  'supervisao_clinica',
  'impostos_contabilidade',
  'ferramentas',
];

const HERO_RESERVE_PRESETS = [6, 15, 27.5] as const;

type ExtratoFilter = 'todos' | 'pendentes' | 'quitados';

interface ReceiptPreviewState {
  record: FinancialSessionRecord;
  serviceLabel: string;
  fiscalDoc?: FiscalDocumentRecord;
}

export const CashflowAndTaxTab = React.memo(function CashflowAndTaxTab({
  onNotify,
}: CashflowAndTaxTabProps) {
  const {
    state,
    updateTaxProfile,
    addClinicExpense,
    removeClinicExpense,
    payFinancialRecordWithMethod,
    issueFiscalDocument,
  } = usePersonappData();
  const { setFinancialSubTab } = useNavigation();
  const { healthReport: report } = useFinancialMetrics();

  const [chartPeriod, setChartPeriod] = useState<ComparativeCashflowPeriod>('semanal');
  const [selectedPointId, setSelectedPointId] = useState<string | null>(null);
  const [extratoFilter, setExtratoFilter] = useState<ExtratoFilter>('todos');
  const [receiptPreview, setReceiptPreview] = useState<ReceiptPreviewState | null>(null);

  const [expenseTitle, setExpenseTitle] = useState('');
  const [expenseCategory, setExpenseCategory] = useState<ExpenseCategory>('aluguel_sala');
  const [expenseAmount, setExpenseAmount] = useState('');
  const [expenseRecurring, setExpenseRecurring] = useState(true);

  const isPj = state.taxProfile.regime === 'pj_simples_fator_r';

  const heroVault = useMemo(
    () =>
      computeFinancialHeroVaultSummary({
        report,
        financials: state.financials,
        taxProfile: state.taxProfile,
      }),
    [report, state.financials, state.taxProfile],
  );

  const comparativeSeries = useMemo(
    () =>
      buildComparativeCashflowSeries({
        report,
        taxProfile: state.taxProfile,
        period: chartPeriod,
      }),
    [report, state.taxProfile, chartPeriod],
  );

  const maxChartAmount = useMemo(
    () => Math.max(100, ...comparativeSeries.map((pt) => pt.grossAmount)),
    [comparativeSeries],
  );

  const activeChartPoint = useMemo(() => {
    const found = comparativeSeries.find((pt) => pt.id === selectedPointId);
    return found ?? comparativeSeries[comparativeSeries.length - 1];
  }, [comparativeSeries, selectedPointId]);

  const revenueOrigin = useMemo(
    () =>
      computeRevenueOriginByService({
        financials: state.financials,
        report,
        taxProfile: state.taxProfile,
      }),
    [state.financials, report, state.taxProfile],
  );

  const extratoGroups = useMemo(() => {
    const filtered = state.financials.filter((rec) => {
      if (extratoFilter === 'quitados') return rec.status === 'pago';
      if (extratoFilter === 'pendentes') return rec.status !== 'pago';
      return true;
    });
    return groupExtratoVivoByDate({
      financials: filtered,
      fiscalDocuments: state.fiscalDocuments,
    });
  }, [state.financials, state.fiscalDocuments, extratoFilter]);

  const handleSelectHeroReserveRate = (rate: number) => {
    if (isPj) {
      updateTaxProfile({
        applyDefaultTaxReserve: true,
        customPjRatePct: rate,
      });
    } else {
      updateTaxProfile({
        applyDefaultTaxReserve: true,
        useProgressivePfTable: false,
        customPfRatePct: rate,
      });
    }
    onNotify?.(
      `Reserva Fiscal atualizada para ${String(rate).replace('.', ',')}% · Cofre de Impostos recalculado.`,
    );
  };

  const handleQuickSettle = (item: ExtratoVivoItem) => {
    const method = item.record.paymentMethod ?? 'pix_direto';
    const res = payFinancialRecordWithMethod(item.record.id, method, 1, {
      settlementType: 'pago',
    });
    onNotify?.(
      res.autoIssuedCode
        ? `Pagamento de ${item.record.patientName} quitado · ${res.autoIssuedCode} emitido automaticamente.`
        : `Pagamento de ${item.record.patientName} quitado · Recibo IF-04 disponível.`,
    );
  };

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(expenseAmount.replace(',', '.'));
    if (!expenseTitle.trim() || Number.isNaN(numeric) || numeric <= 0) return;
    addClinicExpense({
      title: expenseTitle,
      category: expenseCategory,
      amount: numeric,
      recurring: expenseRecurring,
    });
    onNotify?.(
      `Despesa "${expenseTitle.trim()}" (${formatCurrencyBRL(numeric)}) lançada · Margem Líquida Real recalculada.`,
    );
    setExpenseTitle('');
    setExpenseAmount('');
  };

  const serviceBarColor = (key: string) => {
    if (key === 'pacote_mensal') return 'bg-[#5B3FD6]';
    if (key === 'terapia_casal') return 'bg-[#65A30D]';
    return 'bg-[#141519]';
  };

  // Build normalized SVG polyline coordinates for the comparative net trend overlay
  const netCurvePoints = useMemo(() => {
    if (comparativeSeries.length === 0) return '';
    return comparativeSeries
      .map((pt, idx) => {
        const x = ((idx + 0.5) / comparativeSeries.length) * 100;
        const y = 92 - (pt.netAmount / maxChartAmount) * 76;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  }, [comparativeSeries, maxChartAmount]);

  return (
    <div className="space-y-6">
      {/* 1. Cartão Hero Financeiro com Reserva Fiscal ("Cofre de Impostos") */}
      <section
        aria-label="Saldo consolidado do período e cofre de impostos"
        data-testid="financial-hero-vault-card"
        className="bg-white rounded-3xl border border-[#E6E8EF] p-5 sm:p-6 space-y-5"
      >
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-[#646874]">
                Saldo Consolidado do Período
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-[#F7F7FA] text-[11px] font-semibold text-[#141519]">
                {heroVault.regimeShortLabel}
              </span>
            </div>
            <div className="flex flex-wrap items-baseline gap-3">
              <p
                data-testid="hero-consolidated-balance"
                className="font-mono text-3xl sm:text-4xl font-bold tabular-nums text-[#141519] tracking-tight"
              >
                {formatCurrencyBRL(heroVault.consolidatedPeriodBalance)}
              </p>
              <span className="text-xs text-[#646874] tabular-nums">
                {formatCurrencyBRL(heroVault.grossPaidRevenue)} quitado +{' '}
                {formatCurrencyBRL(heroVault.pendingReceivablesAmount)} a receber
              </span>
            </div>
          </div>

          {/* Seletor rápido de alíquota da Reserva Fiscal */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-[#646874]">Reserva Fiscal:</span>
            <div
              role="group"
              aria-label="Percentual da reserva fiscal estimada"
              className="inline-flex items-center gap-1 p-1 rounded-full bg-[#F7F7FA]"
            >
              {HERO_RESERVE_PRESETS.map((rate) => {
                const isSelected =
                  heroVault.reserveEnabled && Math.abs(heroVault.reserveRatePct - rate) < 0.05;
                return (
                  <button
                    key={rate}
                    type="button"
                    data-testid={`hero-reserve-rate-${rate}`}
                    onClick={() => handleSelectHeroReserveRate(rate)}
                    className={`px-3 py-1 rounded-full font-mono text-xs font-semibold transition-colors whitespace-nowrap ${
                      isSelected
                        ? 'bg-[#141519] text-white'
                        : 'text-[#646874] hover:text-[#141519]'
                    }`}
                  >
                    {String(rate).replace('.', ',')}%
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* 3 Indicadores Acionáveis (Superfície Única — sem bordas aninhadas) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {/* Receita Líquida Recebida */}
          <div className="rounded-2xl bg-[#F3FCE9] p-4 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#1E4610]">
                Receita Líquida Recebida
              </span>
              <span className="text-[11px] font-mono font-semibold text-[#1E4610] tabular-nums">
                Quitados
              </span>
            </div>
            <div>
              <p
                data-testid="hero-net-received"
                className="font-mono text-2xl font-bold tabular-nums text-[#141519]"
              >
                {formatCurrencyBRL(heroVault.netReceivedRevenue)}
              </p>
              <p className="text-[11px] text-[#356324] mt-0.5">
                Bruto quitado ({formatCurrencyBRL(heroVault.grossPaidRevenue)}) já descontado o cofre fiscal
              </p>
            </div>
          </div>

          {/* Reserva Fiscal Estimada (Cofre de Impostos) */}
          <div className="rounded-2xl bg-[#EFECFF] p-4 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#3B2696]">
                Reserva Fiscal Estimada
              </span>
              <span className="text-[11px] font-mono font-semibold text-[#5B3FD6] tabular-nums">
                {heroVault.reserveEnabled
                  ? `${heroVault.reserveRatePct.toFixed(1).replace('.', ',')}%`
                  : 'Pausada'}
              </span>
            </div>
            <div>
              <p
                data-testid="hero-tax-reserve"
                className="font-mono text-2xl font-bold tabular-nums text-[#5B3FD6]"
              >
                {formatCurrencyBRL(heroVault.estimatedTaxReserve)}
              </p>
              <p className="text-[11px] text-[#4C389F] mt-0.5">
                {heroVault.reserveEnabled
                  ? `Cofre separado (${isPj ? 'Simples Nacional' : 'Carnê-Leão'}) sem misturar com caixa livre`
                  : 'Automação de reserva desativada em Central Fiscal'}
              </p>
            </div>
          </div>

          {/* A Receber / Pacotes Pendentes */}
          <div className="rounded-2xl bg-[#FFF2E2] p-4 flex flex-col justify-between gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#8C3315]">
                A Receber / Pacotes Pendentes
              </span>
              <span className="text-[11px] font-mono font-semibold text-[#A23B1B] tabular-nums">
                {heroVault.pendingCount} {heroVault.pendingCount === 1 ? 'item' : 'itens'}
              </span>
            </div>
            <div className="flex items-end justify-between gap-3">
              <div>
                <p
                  data-testid="hero-pending-receivables"
                  className="font-mono text-2xl font-bold tabular-nums text-[#141519]"
                >
                  {formatCurrencyBRL(heroVault.pendingReceivablesAmount)}
                </p>
                <p className="text-[11px] text-[#7D3A1F] mt-0.5">
                  Sessões em aberto e pacotes pendentes
                </p>
              </div>
              <button
                type="button"
                data-testid="hero-collect-pending-btn"
                onClick={() => {
                  setFinancialSubTab('cobrancas');
                  onNotify?.('Abrindo fila de cobranças e pacotes para quitação rápida.');
                }}
                className="px-3.5 py-2 rounded-full bg-[#141519] text-white text-xs font-semibold hover:bg-[#2a2c34] inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0"
              >
                <span>Cobrar / Quitar</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 2. 4-KPI Real Cashflow Strip (100% Preservado) */}
      <section
        aria-label="Indicadores de saúde financeira real e cofre de impostos"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
      >
        <div className="bg-white rounded-3xl border border-[#E6E8EF] p-5">
          <p className="text-xs font-medium text-[#646874]">Faturamento Bruto (Pago)</p>
          <p className="font-mono text-2xl font-bold tabular-nums text-[#141519] mt-1">
            {formatCurrencyBRL(report.grossPaidRevenue)}
          </p>
          <p className="text-xs text-[#646874] tabular-nums mt-1.5">
            A receber {formatCurrencyBRL(report.futureReceivablesAmount)} · Atraso{' '}
            {formatCurrencyBRL(report.overdueAmount)}
          </p>
        </div>

        <div className="bg-white rounded-3xl border border-[#E6E8EF] p-5">
          <p className="text-xs font-medium text-[#646874]">Taxas / Retenções Externas</p>
          <p className="font-mono text-2xl font-bold tabular-nums text-[#141519] mt-1">
            {report.totalGatewayFees > 0
              ? `-${formatCurrencyBRL(report.totalGatewayFees)}`
              : formatCurrencyBRL(0)}
          </p>
          <p className="text-xs text-[#646874] tabular-nums mt-1.5">
            Recebido direto: {formatCurrencyBRL(report.netAfterGatewayFees)}
          </p>
        </div>

        <div className="bg-white rounded-3xl border border-[#E6E8EF] p-5">
          <p className="text-xs font-medium text-[#646874]">
            Cofre de Impostos ({report.effectiveTaxRatePct.toFixed(1).replace('.', ',')}%)
          </p>
          <p className="font-mono text-2xl font-bold tabular-nums text-[#5B3FD6] mt-1">
            -{formatCurrencyBRL(report.taxProvisionVault)}
          </p>
          <p className="text-xs text-[#646874] mt-1.5">
            {isPj ? 'Provisão PJ · Simples Fator R' : 'Provisão PF · Carnê-Leão'}
          </p>
        </div>

        <div className="bg-white rounded-3xl border border-[#E6E8EF] p-5">
          <p className="text-xs font-medium text-[#646874]">Livre Real no Bolso</p>
          <p
            className={`font-mono text-2xl font-bold tabular-nums mt-1 ${
              report.realFreePocketAmount >= 0 ? 'text-[#16A34A]' : 'text-[#DC2626]'
            }`}
          >
            {formatCurrencyBRL(report.realFreePocketAmount)}
          </p>
          <p className="text-xs font-medium text-[#141519] tabular-nums mt-1.5">
            Margem Líquida Real: {report.realNetMarginPct.toFixed(1).replace('.', ',')}%
          </p>
        </div>
      </section>

      {/* 3. Área Central em 12 Colunas: Curva Comparativa + Origem (7) | Extrato Vivo (5) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Esquerda (7 cols): Curva Comparativa & Origem da Receita */}
        <div className="lg:col-span-7 space-y-6">
          {/* Curva Comparativa Bruto vs. Líquido */}
          <section
            aria-label="Fluxo de caixa comparativo bruto versus líquido"
            data-testid="comparative-cashflow-card"
            className="bg-white rounded-3xl border border-[#E6E8EF] p-5 sm:p-6 space-y-5"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display font-bold text-base text-[#141519]">
                  Fluxo de Caixa · Bruto vs. Líquido
                </h2>
                <p className="text-xs text-[#646874]">
                  Comparativo entre receita recebida e valor líquido após reserva fiscal.
                </p>
              </div>

              <div
                role="tablist"
                aria-label="Periodicidade do fluxo de caixa"
                className="inline-flex items-center gap-1 p-1 rounded-full bg-[#F7F7FA] self-start sm:self-auto shrink-0"
              >
                {(
                  [
                    { id: 'semanal', label: 'Semanal' },
                    { id: 'mensal', label: 'Mensal' },
                  ] as const
                ).map((opt) => {
                  const active = chartPeriod === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      data-testid={`cashflow-period-${opt.id}`}
                      onClick={() => {
                        setChartPeriod(opt.id);
                        setSelectedPointId(null);
                      }}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-[#141519] text-white'
                          : 'text-[#646874] hover:text-[#141519]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Legenda limpa */}
            <div className="flex flex-wrap items-center gap-4 text-xs text-[#4B4F5C]">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-[#141519]" />
                Receita Bruta
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-[#84CC16]" />
                Receita Líquida
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#5B3FD6] font-medium ml-auto font-mono tabular-nums">
                Alíquota ativa: {heroVault.reserveRatePct.toFixed(1).replace('.', ',')}%
              </span>
            </div>

            {/* Gráfico Comparativo em Barras + Linha de Tendência SVG */}
            <div className="relative pt-2">
              <div className="relative h-48 flex items-end justify-between gap-3 sm:gap-5 px-2">
                {/* Linhas horizontais sutis de grade */}
                <div className="pointer-events-none absolute inset-x-0 top-2 bottom-8 flex flex-col justify-between">
                  <div className="border-b border-dashed border-[#ECEEF5]" />
                  <div className="border-b border-dashed border-[#ECEEF5]" />
                  <div className="border-b border-dashed border-[#ECEEF5]" />
                </div>

                {/* Curva suave SVG conectando a Receita Líquida */}
                <svg
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-2 top-0 bottom-8 w-[calc(100%-1rem)] h-[calc(100%-2rem)] overflow-visible"
                >
                  <polyline
                    fill="none"
                    stroke="#65A30D"
                    strokeWidth="1.6"
                    strokeDasharray="2.5 2"
                    vectorEffect="non-scaling-stroke"
                    points={netCurvePoints}
                  />
                </svg>

                {comparativeSeries.map((pt) => {
                  const grossHeightPct = Math.max(12, Math.round((pt.grossAmount / maxChartAmount) * 100));
                  const netHeightPct = Math.max(10, Math.round((pt.netAmount / maxChartAmount) * 100));
                  const isFocused = activeChartPoint?.id === pt.id;

                  return (
                    <button
                      key={pt.id}
                      type="button"
                      onClick={() => setSelectedPointId(pt.id)}
                      className={`group relative z-10 flex-1 h-full flex flex-col justify-end items-center gap-2 rounded-2xl px-1.5 py-1 transition-colors ${
                        isFocused ? 'bg-[#F7F7FA]' : 'hover:bg-[#F7F7FA]/60'
                      }`}
                    >
                      <div className="w-full flex-1 flex items-end justify-center gap-1.5 pt-4">
                        <div
                          className="w-5 sm:w-7 rounded-t-xl bg-[#141519] transition-all duration-300"
                          style={{ height: `${grossHeightPct}%` }}
                          title={`Bruto: ${formatCurrencyBRL(pt.grossAmount)}`}
                        />
                        <div
                          className="w-5 sm:w-7 rounded-t-xl bg-[#C5F88E] group-hover:bg-[#A3E635] transition-all duration-300"
                          style={{ height: `${netHeightPct}%` }}
                          title={`Líquido: ${formatCurrencyBRL(pt.netAmount)}`}
                        />
                      </div>
                      <span
                        className={`text-[11px] font-medium whitespace-nowrap ${
                          pt.isCurrentPeriod
                            ? 'text-[#141519] font-bold'
                            : 'text-[#646874]'
                        }`}
                      >
                        {pt.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Faixa de leitura numérica do período focado */}
            {activeChartPoint && (
              <div className="rounded-2xl bg-[#F7F7FA] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                <span className="font-semibold text-[#141519]">
                  {activeChartPoint.label}
                </span>
                <div className="flex flex-wrap items-center gap-4 font-mono tabular-nums">
                  <span className="text-[#141519]">
                    Bruto: <strong>{formatCurrencyBRL(activeChartPoint.grossAmount)}</strong>
                  </span>
                  <span className="text-[#5B3FD6]">
                    Reserva: <strong>-{formatCurrencyBRL(activeChartPoint.taxReserveAmount)}</strong>
                  </span>
                  <span className="text-[#16A34A]">
                    Líquido: <strong>{formatCurrencyBRL(activeChartPoint.netAmount)}</strong>
                  </span>
                </div>
              </div>
            )}
          </section>

          {/* Origem da Receita por Serviço & Divisão (Líquido vs. Reserva Fiscal) */}
          <section
            aria-label="Origem da receita por serviço e destinação financeira"
            data-testid="revenue-origin-card"
            className="bg-white rounded-3xl border border-[#E6E8EF] p-5 sm:p-6 space-y-5"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display font-bold text-base text-[#141519]">
                  Origem da Receita por Serviço
                </h2>
                <p className="text-xs text-[#646874]">
                  Distribuição das entradas quitadas e divisão automática entre caixa livre e reserva fiscal.
                </p>
              </div>
              <span className="font-mono text-xs font-bold tabular-nums text-[#141519]">
                {formatCurrencyBRL(revenueOrigin.destinationSplit.totalReceived)}
              </span>
            </div>

            {/* Lista de serviços */}
            <div className="space-y-3.5">
              {revenueOrigin.services.map((svc) => (
                <div key={svc.key} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#141519]">
                      {svc.label}{' '}
                      <span className="font-normal text-[#646874]">
                        ({svc.count} {svc.count === 1 ? 'lançamento' : 'lançamentos'})
                      </span>
                    </span>
                    <span className="font-mono font-semibold tabular-nums text-[#141519]">
                      {formatCurrencyBRL(svc.amount)} · {svc.sharePct}%
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-[#F7F7FA] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${serviceBarColor(svc.key)}`}
                      style={{
                        width: `${svc.amount > 0 ? Math.max(8, svc.sharePct) : 0}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Fluxo de Destinação: Líquido vs. Reserva Fiscal */}
            <div className="pt-4 border-t border-[#F0F1F6] space-y-3">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#141519]">
                  Destinação do Valor Recebido
                </span>
                <span className="text-[#646874]">Líquido vs. Reserva Fiscal</span>
              </div>

              <div className="h-3.5 rounded-full bg-[#F0F1F6] overflow-hidden flex">
                <div
                  className="h-full bg-[#141519] transition-all duration-300"
                  style={{
                    width: `${revenueOrigin.destinationSplit.netAvailablePct}%`,
                  }}
                  title={`Líquido: ${formatCurrencyBRL(revenueOrigin.destinationSplit.netAvailableAmount)}`}
                />
                {revenueOrigin.destinationSplit.taxReservePct > 0 && (
                  <div
                    className="h-full bg-[#5B3FD6] transition-all duration-300"
                    style={{
                      width: `${revenueOrigin.destinationSplit.taxReservePct}%`,
                    }}
                    title={`Reserva Fiscal: ${formatCurrencyBRL(revenueOrigin.destinationSplit.taxReserveAmount)}`}
                  />
                )}
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-2xl bg-[#F7F7FA] px-3.5 py-2.5 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-medium text-[#141519]">
                    <span className="w-2 h-2 rounded-full bg-[#141519]" />
                    Líquido ({revenueOrigin.destinationSplit.netAvailablePct.toFixed(1).replace('.', ',')}%)
                  </span>
                  <span className="font-mono font-bold tabular-nums text-[#141519]">
                    {formatCurrencyBRL(revenueOrigin.destinationSplit.netAvailableAmount)}
                  </span>
                </div>
                <div className="rounded-2xl bg-[#EFECFF] px-3.5 py-2.5 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-medium text-[#3B2696]">
                    <span className="w-2 h-2 rounded-full bg-[#5B3FD6]" />
                    Reserva ({revenueOrigin.destinationSplit.taxReservePct.toFixed(1).replace('.', ',')}%)
                  </span>
                  <span className="font-mono font-bold tabular-nums text-[#5B3FD6]">
                    {formatCurrencyBRL(revenueOrigin.destinationSplit.taxReserveAmount)}
                  </span>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Direita (5 cols): Extrato Vivo Agrupado por Data (Superfície Única) */}
        <section
          aria-label="Extrato vivo de lançamentos agrupado por data"
          data-testid="extrato-vivo-panel"
          className="lg:col-span-5 bg-white rounded-3xl border border-[#E6E8EF] overflow-hidden"
        >
          <div className="px-5 py-4 border-b border-[#E6E8EF] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-2xl bg-[#EAFAD8] text-[#1E4610] flex items-center justify-center shrink-0">
                  <Receipt className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="font-display font-bold text-sm text-[#141519]">
                    Extrato Vivo
                  </h2>
                  <p className="text-[11px] text-[#646874]">
                    Ações em 1 clique · Recibos IF-04 e quitações
                  </p>
                </div>
              </div>
              <span className="font-mono text-xs font-semibold tabular-nums text-[#646874]">
                {state.financials.length} reg.
              </span>
            </div>

            <div className="inline-flex items-center gap-1 p-1 rounded-full bg-[#F7F7FA]">
              {(
                [
                  { id: 'todos', label: 'Todos' },
                  { id: 'pendentes', label: 'Pendentes' },
                  { id: 'quitados', label: 'Quitados' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setExtratoFilter(tab.id)}
                  className={`px-3 py-1 rounded-full text-[11px] font-semibold transition-colors ${
                    extratoFilter === tab.id
                      ? 'bg-[#141519] text-white'
                      : 'text-[#646874] hover:text-[#141519]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {extratoGroups.length === 0 ? (
            <div className="p-6 text-center space-y-1">
              <p className="text-xs font-semibold text-[#141519]">
                Nenhum lançamento neste filtro
              </p>
              <p className="text-[11px] text-[#646874]">
                Altere o filtro acima para visualizar todos os registros do período.
              </p>
            </div>
          ) : (
            <div>
              {extratoGroups.map((group) => (
                <div key={group.bucket}>
                  <div className="px-5 py-2 bg-[#F7F7FA] flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wide text-[#646874]">
                      {group.label}
                    </span>
                    <span className="text-[11px] font-mono tabular-nums text-[#646874]">
                      {group.items.length}
                    </span>
                  </div>
                  <div className="divide-y divide-[#F0F1F6]">
                    {group.items.map((item) => (
                      <div
                        key={item.record.id}
                        data-testid={`extrato-row-${item.record.id}`}
                        className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-[#F7F7FA]/60 transition-colors"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <p className="text-xs font-bold text-[#141519] truncate">
                            {item.record.patientName}
                          </p>
                          <p className="text-[11px] text-[#646874] truncate">
                            {item.serviceLabel} · {item.record.timeLabel} ·{' '}
                            {getPaymentMethodLabel(item.record.paymentMethod ?? 'pix_direto')}
                          </p>
                        </div>

                        <div className="flex flex-col items-end gap-1.5 shrink-0">
                          <div className="flex items-center gap-2">
                            <span
                              className={`px-2 py-0.5 rounded-md text-[10px] font-semibold ${
                                item.isSettled
                                  ? 'bg-[#EAFAD8] text-[#1E4610]'
                                  : item.statusLabel === 'Parcial'
                                    ? 'bg-[#EFECFF] text-[#5B3FD6]'
                                    : 'bg-[#FFF2E2] text-[#A23B1B]'
                              }`}
                            >
                              {item.statusLabel}
                            </span>
                            <span className="font-mono text-xs font-bold tabular-nums text-[#141519]">
                              {formatCurrencyBRL(item.record.amount)}
                            </span>
                          </div>

                          {item.isSettled ? (
                            <button
                              type="button"
                              data-testid={`extrato-recibo-${item.record.id}`}
                              onClick={() =>
                                setReceiptPreview({
                                  record: item.record,
                                  serviceLabel: item.serviceLabel,
                                  fiscalDoc: item.linkedFiscalDoc,
                                })
                              }
                              className="text-[11px] font-semibold text-[#5B3FD6] hover:text-[#3B2696] inline-flex items-center gap-1 transition-colors"
                            >
                              <FileCheck2 className="w-3 h-3" />
                              <span>Ver Recibo IF-04</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              data-testid={`extrato-quitar-${item.record.id}`}
                              onClick={() => handleQuickSettle(item)}
                              className="px-3 py-1 rounded-full bg-[#141519] text-white text-[11px] font-semibold hover:bg-[#2a2c34] transition-colors"
                            >
                              Quitar
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* 4. Inteligência Tributária: Regime PF vs PJ & Alerta Inteligente */}
      <section
        aria-label="Inteligência tributária e configuração fiscal"
        className="bg-white rounded-3xl border border-[#E6E8EF] p-5 sm:p-6 space-y-5"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#EFECFF] flex items-center justify-center text-[#5B3FD6] shrink-0">
              <Landmark className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display font-bold text-base text-[#141519]">
                Inteligência Tributária · Regime PF vs. PJ
              </h2>
              <p className="text-xs text-[#646874]">
                Separação automática entre caixa livre e provisão fiscal mensal ({state.taxProfile.cnpjOrCpf} · {state.taxProfile.registryCode}).
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#F7F7FA] rounded-full self-start lg:self-auto shrink-0">
            <button
              type="button"
              onClick={() => {
                updateTaxProfile({ regime: 'pj_simples_fator_r' });
                onNotify?.('Regime atualizado para PJ · Simples Nacional (Fator R).');
              }}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                isPj ? 'bg-[#141519] text-white' : 'text-[#646874] hover:text-[#141519]'
              }`}
            >
              <Building2 className="w-3.5 h-3.5 shrink-0" />
              <span>PJ · Simples (Fator R)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                updateTaxProfile({ regime: 'pf_carne_leao' });
                onNotify?.('Regime atualizado para PF · Carnê-Leão / Receita Saúde.');
              }}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                !isPj ? 'bg-[#141519] text-white' : 'text-[#646874] hover:text-[#141519]'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5 shrink-0" />
              <span>PF · Carnê-Leão</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-5 rounded-2xl bg-[#F7F7FA] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#141519]">
                {isPj ? 'Alíquota Simples Nacional (Fator R)' : 'Cálculo Carnê-Leão (PF)'}
              </span>
              {isPj ? (
                <div className="flex items-center gap-1.5">
                  {[6, 8.5, 11.2, 15.5].map((rate) => (
                    <button
                      key={rate}
                      type="button"
                      onClick={() =>
                        updateTaxProfile({
                          applyDefaultTaxReserve: true,
                          customPjRatePct: rate,
                        })
                      }
                      className={`px-2.5 py-1 rounded-full font-mono text-xs font-semibold transition-colors ${
                        state.taxProfile.customPjRatePct === rate
                          ? 'bg-[#5B3FD6] text-white'
                          : 'bg-white text-[#646874] hover:text-[#141519]'
                      }`}
                    >
                      {String(rate).replace('.', ',')}%
                    </button>
                  ))}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    updateTaxProfile({
                      applyDefaultTaxReserve: true,
                      useProgressivePfTable: !state.taxProfile.useProgressivePfTable,
                    })
                  }
                  className="px-3 py-1 rounded-full bg-white text-xs font-medium text-[#141519] hover:bg-[#ECEEF5]"
                >
                  {state.taxProfile.useProgressivePfTable
                    ? 'Tabela Progressiva IRPF (Ativa)'
                    : `Alíquota Fixa (${state.taxProfile.customPfRatePct}%)`}
                </button>
              )}
            </div>

            <div className="pt-2 border-t border-[#E6E8EF]/80 space-y-1.5 text-xs text-[#4B4F5C]">
              <div className="flex items-center justify-between">
                <span>Despesas dedutíveis no Livro-Caixa</span>
                <span className="font-mono font-semibold tabular-nums text-[#141519]">
                  -{formatCurrencyBRL(report.totalOperatingExpenses)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>Retenções B2B / Convênios (ISS/IRRF)</span>
                <span className="font-mono font-semibold tabular-nums text-[#141519]">
                  {formatCurrencyBRL(report.corporateWithheldAmount)}
                </span>
              </div>
            </div>
          </div>

          <div
            className={`lg:col-span-7 rounded-2xl p-4 flex flex-col justify-between gap-3 ${
              report.pfToCnpjAlert.triggered ? 'bg-[#FFF7ED]' : 'bg-[#F3FCE9]'
            }`}
          >
            <div className="flex items-start gap-2.5">
              {report.pfToCnpjAlert.triggered ? (
                <AlertTriangle className="w-4 h-4 text-[#C2410C] shrink-0 mt-0.5" />
              ) : (
                <Wallet className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" />
              )}
              <div className="space-y-1">
                <p className="text-xs font-bold text-[#141519]">
                  {report.pfToCnpjAlert.triggered
                    ? 'Alerta Inteligente · Hora de avaliar abertura de CNPJ'
                    : 'Simulador Comparativo PF (Carnê-Leão) vs. PJ (Fator R)'}
                </p>
                <p className="text-xs text-[#4B4F5C] leading-relaxed">
                  {report.pfToCnpjAlert.message}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 pt-2 border-t border-black/10 text-xs">
              <div>
                <span className="text-[#646874] block">Estimativa PF</span>
                <span className="font-mono font-bold tabular-nums text-[#141519]">
                  {formatCurrencyBRL(report.pfToCnpjAlert.estimatedPfTax)}
                </span>
              </div>
              <div>
                <span className="text-[#646874] block">
                  Estimativa PJ ({state.taxProfile.customPjRatePct}%)
                </span>
                <span className="font-mono font-bold tabular-nums text-[#141519]">
                  {formatCurrencyBRL(report.pfToCnpjAlert.estimatedPjTax)}
                </span>
              </div>
              <div>
                <span className="text-[#646874] block">Economia mensal PJ</span>
                <span className="font-mono font-bold tabular-nums text-[#16A34A]">
                  {formatCurrencyBRL(report.pfToCnpjAlert.estimatedMonthlySavings)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Composição da Margem Líquida Real & Livro-Caixa */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section
          aria-label="Composição da margem líquida real"
          className="lg:col-span-5 bg-white rounded-3xl border border-[#E6E8EF] p-5 sm:p-6 space-y-4"
        >
          <div>
            <h2 className="font-display font-bold text-sm text-[#141519]">
              Composição da Margem Líquida Real
            </h2>
            <p className="text-xs text-[#646874]">
              Do faturamento bruto pago até o livre real no bolso.
            </p>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between text-[#4B4F5C]">
              <span>Faturamento Bruto Pago</span>
              <span className="font-mono font-semibold tabular-nums text-[#141519]">
                {formatCurrencyBRL(report.grossPaidRevenue)}
              </span>
            </div>
            <div className="flex items-center justify-between text-[#646874]">
              <span>(-) Taxas Externas</span>
              <span className="font-mono tabular-nums">
                {report.totalGatewayFees > 0
                  ? `-${formatCurrencyBRL(report.totalGatewayFees)}`
                  : formatCurrencyBRL(0)}
              </span>
            </div>
            <div className="flex items-center justify-between text-[#5B3FD6]">
              <span>(-) Cofre de Impostos</span>
              <span className="font-mono font-semibold tabular-nums">
                -{formatCurrencyBRL(report.taxProvisionVault)}
              </span>
            </div>
            <div className="flex items-center justify-between text-[#4B4F5C]">
              <span>(-) Despesas do Consultório</span>
              <span className="font-mono tabular-nums">
                -{formatCurrencyBRL(report.totalOperatingExpenses)}
              </span>
            </div>
            <div className="pt-3 border-t border-[#E6E8EF] flex items-center justify-between font-bold text-sm text-[#141519]">
              <span>(=) Livre Real no Bolso</span>
              <span className="font-mono tabular-nums text-[#16A34A]">
                {formatCurrencyBRL(report.realFreePocketAmount)}
              </span>
            </div>
          </div>
        </section>

        <section
          aria-label="Despesas clínicas e lançamento rápido"
          className="lg:col-span-7 bg-white rounded-3xl border border-[#E6E8EF] p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display font-bold text-sm text-[#141519]">
                Despesas Clínicas &amp; Livro-Caixa
              </h2>
              <p className="text-xs text-[#646874]">
                Lance custos fixos ou pontuais (Aluguel, CRP/CRM, Supervisão) para atualizar o lucro real.
              </p>
            </div>
            <span className="font-mono text-sm font-bold tabular-nums text-[#141519]">
              {formatCurrencyBRL(report.totalOperatingExpenses)}
            </span>
          </div>

          <form
            onSubmit={handleAddExpense}
            className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 p-3.5 rounded-2xl bg-[#F7F7FA]"
          >
            <input
              type="text"
              placeholder="Ex.: Supervisão clínica quinzenal"
              aria-label="Descrição da despesa"
              value={expenseTitle}
              onChange={(e) => setExpenseTitle(e.target.value)}
              className="sm:col-span-5 px-3 py-2 rounded-xl bg-white text-xs text-[#141519] focus:outline-none focus:ring-1 focus:ring-[#141519]"
            />
            <select
              aria-label="Categoria da despesa"
              value={expenseCategory}
              onChange={(e) => setExpenseCategory(e.target.value as ExpenseCategory)}
              className="sm:col-span-5 px-2.5 py-2 rounded-xl bg-white text-xs text-[#141519] focus:outline-none focus:ring-1 focus:ring-[#141519]"
            >
              {EXPENSE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {getExpenseCategoryLabel(cat)}
                </option>
              ))}
            </select>
            <input
              type="number"
              min="1"
              step="0.01"
              placeholder="Valor R$"
              aria-label="Valor da despesa em reais"
              value={expenseAmount}
              onChange={(e) => setExpenseAmount(e.target.value)}
              className="sm:col-span-2 px-2.5 py-2 rounded-xl bg-white font-mono text-xs tabular-nums text-[#141519] focus:outline-none focus:ring-1 focus:ring-[#141519]"
            />
            <div className="sm:col-span-12 flex items-center justify-between gap-3 pt-1">
              <label className="inline-flex items-center gap-2 text-xs text-[#4B4F5C] cursor-pointer">
                <input
                  type="checkbox"
                  checked={expenseRecurring}
                  onChange={(e) => setExpenseRecurring(e.target.checked)}
                  className="rounded border-[#E6E8EF]"
                />
                <span>Despesa mensal recorrente</span>
              </label>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-full bg-[#141519] text-white text-xs font-semibold hover:bg-[#2a2c34] inline-flex items-center gap-1.5 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Lançar Despesa</span>
              </button>
            </div>
          </form>

          <div className="divide-y divide-[#F0F1F6]">
            {state.clinicExpenses.length === 0 ? (
              <p className="py-4 text-xs text-[#646874]">Nenhuma despesa lançada neste mês.</p>
            ) : (
              state.clinicExpenses.map((exp) => (
                <div
                  key={exp.id}
                  className="py-3 px-2 -mx-2 rounded-xl flex items-center justify-between gap-3 hover:bg-[#F7F7FA] transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#141519] truncate">{exp.title}</p>
                    <p className="text-[11px] text-[#646874]">
                      {getExpenseCategoryLabel(exp.category)} · {exp.dateLabel}
                      {exp.recurring ? ' · Recorrente' : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-mono text-xs font-semibold tabular-nums text-[#141519]">
                      -{formatCurrencyBRL(exp.amount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        removeClinicExpense(exp.id);
                        onNotify?.(`Despesa "${exp.title}" removida.`);
                      }}
                      aria-label={`Remover despesa ${exp.title}`}
                      className="text-[#646874] hover:text-[#DC2626] transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Modal de Visualização Rápida: Recibo IF-04 (Zero Dados Clínicos) */}
      {receiptPreview && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Visualização do Recibo Financeiro IF-04"
          data-testid="if04-receipt-modal"
          className="fixed inset-0 z-50 bg-[#141519]/50 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-3xl border border-[#E6E8EF] w-full max-w-lg overflow-hidden shadow-2xl">
            <div className="px-6 py-4 border-b border-[#E6E8EF] flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#16A34A]">
                  Recibo Financeiro · Blindagem LGPD (IF-04)
                </p>
                <h3 className="font-display font-bold text-base text-[#141519] mt-0.5">
                  {receiptPreview.fiscalDoc?.numberCode ?? receiptPreview.record.receiptCode}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setReceiptPreview(null)}
                aria-label="Fechar recibo IF-04"
                className="w-8 h-8 rounded-full bg-[#F7F7FA] flex items-center justify-center text-[#646874] hover:text-[#141519]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="rounded-2xl bg-[#F3FCE9] px-3.5 py-2.5 flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 text-[#16A34A] shrink-0" />
                <p className="text-[11px] font-semibold text-[#1E4610]">
                  Comprovante estritamente financeiro — sem diagnósticos, evoluções ou notas de prontuário.
                </p>
              </div>

              <div className="space-y-2.5 text-xs">
                <div className="flex justify-between gap-2">
                  <span className="text-[#646874]">Pagador</span>
                  <span className="font-semibold text-[#141519]">
                    {receiptPreview.record.patientName} · CPF{' '}
                    {receiptPreview.fiscalDoc?.patientCpf ??
                      getCanonicalPatientCpf(receiptPreview.record.patientId)}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#646874]">Prestador</span>
                  <span className="font-mono text-[#141519]">
                    {state.activeProfessionalName} · {state.taxProfile.registryCode}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#646874]">Natureza</span>
                  <span className="font-medium text-[#141519]">
                    Atendimento em Saúde / Psicoterapia ({receiptPreview.serviceLabel})
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#646874]">Quitação &amp; Método</span>
                  <span className="font-mono text-[#141519]">
                    {receiptPreview.record.paidAtLabel ?? receiptPreview.record.dateLabel} ·{' '}
                    {getPaymentMethodLabel(receiptPreview.record.paymentMethod ?? 'pix_direto')}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#646874]">Status Fiscal</span>
                  <span className="font-semibold text-[#16A34A] inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {receiptPreview.fiscalDoc
                      ? `${receiptPreview.fiscalDoc.numberCode} · Cód. ${receiptPreview.fiscalDoc.verificationCode}`
                      : 'Quitado · Pronto para emitir NFS-e / Receita Saúde'}
                  </span>
                </div>
                <div className="pt-3 border-t border-[#E6E8EF] flex items-center justify-between">
                  <span className="font-semibold text-[#141519]">Valor Quitado</span>
                  <span className="font-mono text-lg font-bold tabular-nums text-[#141519]">
                    {formatCurrencyBRL(receiptPreview.record.amount)}
                  </span>
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-[#E6E8EF] bg-[#F7F7FA] flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setReceiptPreview(null)}
                className="px-4 py-2 rounded-full bg-white text-xs font-medium text-[#646874] hover:text-[#141519]"
              >
                Fechar
              </button>
              <div className="flex items-center gap-2">
                {!receiptPreview.fiscalDoc && (
                  <button
                    type="button"
                    onClick={() => {
                      const res = issueFiscalDocument(receiptPreview.record.id);
                      if (res.created) {
                        onNotify?.(
                          `${res.numberCode} emitido para ${receiptPreview.record.patientName} e enviado ao Cofre IRPF.`,
                        );
                        setReceiptPreview(null);
                      } else if (res.reason) {
                        onNotify?.(res.reason);
                      }
                    }}
                    className="px-4 py-2 rounded-full bg-[#141519] text-white text-xs font-semibold hover:bg-[#2a2c34] transition-colors"
                  >
                    Emitir Documento Fiscal
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setReceiptPreview(null);
                    setFinancialSubTab('fiscal');
                  }}
                  className="px-4 py-2 rounded-full bg-[#141519] text-white text-xs font-semibold hover:bg-[#2a2c34] transition-colors"
                >
                  Abrir na Central Fiscal
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
});
