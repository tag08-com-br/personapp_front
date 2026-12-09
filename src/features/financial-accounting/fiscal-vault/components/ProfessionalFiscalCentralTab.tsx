import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Eye,
  FileCheck2,
  FileSpreadsheet,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Target,
  X,
} from 'lucide-react';
import type { FiscalDocumentRecord } from '@/src/entities';
import {
  ACCOUNTANT_CLINICAL_PRIVACY_NOTICE,
  buildShieldedAccountantCsv,
  buildShieldedAccountantExport,
  calculateFinancialHealthReport,
  computeFiscalGoalsProgress,
} from '@/packages/core/src/index';
import { formatCurrencyBRL } from '@/packages/utils/src/index';
import { usePersonappData } from '@/src/app/PersonappContext';
import {
  getCanonicalPatientCpf,
  getOriginEventLabel,
} from '../../utils/sessionFinanceCircuitLogic';

interface ProfessionalFiscalCentralTabProps {
  onNotify?: (msg: string) => void;
}

const GOAL_PRESETS = [4000, 6000, 10000] as const;
const RESERVE_RATE_PRESETS = [6, 15, 27.5] as const;

function triggerFileDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function resolveStandardPatientCpf(patientId: string): string {
  if (patientId === 'pat-ana') return '384.912.640-18';
  if (patientId === 'pat-lucas') return '412.605.198-40';
  if (patientId === 'pat-sofia') return '419.503.228-74';
  return getCanonicalPatientCpf(patientId);
}

interface AutomationToggleRowProps {
  testId: string;
  label: string;
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}

function AutomationToggleRow({
  testId,
  label,
  description,
  checked,
  onChange,
}: AutomationToggleRowProps) {
  return (
    <div className="py-3 flex items-start justify-between gap-3">
      <div className="space-y-0.5 min-w-0">
        <p className="text-xs font-semibold text-[#141519] leading-snug">{label}</p>
        <p className="text-[11px] text-[#646874] leading-relaxed">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        data-testid={testId}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus:outline-none ${
          checked ? 'bg-[#141519]' : 'bg-[#D8DCE6]'
        }`}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
            checked ? 'translate-x-6' : 'translate-x-1'
          }`}
        />
      </button>
    </div>
  );
}

export function ProfessionalFiscalCentralTab({ onNotify }: ProfessionalFiscalCentralTabProps) {
  const {
    state,
    updateTaxProfile,
    issueFiscalDocument,
    issueBatchFiscalDocuments,
  } = usePersonappData();

  const [previewDoc, setPreviewDoc] = useState<FiscalDocumentRecord | null>(
    state.fiscalDocuments[0] ?? null,
  );
  const [accountantPreviewOpen, setAccountantPreviewOpen] = useState(false);

  const isPj = state.taxProfile.regime === 'pj_simples_fator_r';
  const requireCpfActive = state.taxProfile.requirePatientCpfForReceipt !== false;
  const applyReserveActive = state.taxProfile.applyDefaultTaxReserve !== false;

  const readyToEmitRecords = useMemo(
    () =>
      state.financials.filter(
        (rec) =>
          rec.status === 'pago' &&
          !state.fiscalDocuments.some((doc) => doc.financialRecordId === rec.id),
      ),
    [state.financials, state.fiscalDocuments],
  );

  const healthReport = useMemo(
    () =>
      calculateFinancialHealthReport({
        financials: state.financials,
        expenses: state.clinicExpenses,
        taxProfile: state.taxProfile,
      }),
    [state.financials, state.clinicExpenses, state.taxProfile],
  );

  const fiscalGoals = useMemo(
    () =>
      computeFiscalGoalsProgress({
        report: healthReport,
        fiscalDocuments: state.fiscalDocuments,
        taxProfile: state.taxProfile,
      }),
    [healthReport, state.fiscalDocuments, state.taxProfile],
  );

  const accountantPackage = useMemo(
    () =>
      buildShieldedAccountantExport({
        financials: state.financials,
        fiscalDocuments: state.fiscalDocuments,
        taxProfile: state.taxProfile,
        effectiveTaxRatePct: healthReport.effectiveTaxRatePct,
        getPatientCpf: resolveStandardPatientCpf,
        competencyLabel: 'Dezembro/2026',
      }),
    [
      state.financials,
      state.fiscalDocuments,
      state.taxProfile,
      healthReport.effectiveTaxRatePct,
    ],
  );

  const handleBatchEmit = () => {
    const res = issueBatchFiscalDocuments();
    if (res.issuedCount === 0) {
      onNotify?.('Todos os pagamentos quitados já possuem documento fiscal emitido.');
      return;
    }
    onNotify?.(
      `${res.issuedCount} documento(s) fiscal(is) emitido(s) em lote e espelhado(s) no Cofre IRPF dos pacientes.`,
    );
  };

  const handleDownloadAccountantCsv = () => {
    const csvContent = buildShieldedAccountantCsv(accountantPackage);
    triggerFileDownload(
      'personapp-pacote-contador-dez-2026.csv',
      csvContent,
      'text/csv;charset=utf-8;',
    );
    setAccountantPreviewOpen(false);
    onNotify?.(
      'Pacote Contábil Blindado (CSV) baixado sem dados clínicos, pronto para envio ao contador.',
    );
  };

  const handleDownloadFiscalReceipt = (doc: FiscalDocumentRecord) => {
    const content = [
      `PERSONAPP - COMPROVANTE FISCAL VALIDADO`,
      `Tipo: ${doc.kind === 'nfse_pj' ? 'NFS-e (Nota Fiscal de Servicos Eletronica)' : 'Recibo Receita Saude (PF)'}`,
      `Numero: ${doc.numberCode} | Codigo de Verificacao: ${doc.verificationCode}`,
      `Competencia: ${doc.competencyMonth} | Emissao: ${doc.issuedAtLabel}`,
      `------------------------------------------------------------`,
      `PRESTADOR: ${doc.professionalName}`,
      `REGISTRO: ${doc.professionalRegistry} | CNPJ/CPF: ${doc.professionalTaxId}`,
      `TOMADOR (PACIENTE): ${doc.patientName} | CPF: ${doc.patientCpf}`,
      `SERVICO: ${doc.serviceDescription}`,
      `VALOR BRUTO: ${formatCurrencyBRL(doc.grossAmount)}`,
      `DEDUTIVEL IRPF: Sim (100% saude mental) | Receita Saude: Validado`,
    ].join('\n');
    triggerFileDownload(
      `${doc.numberCode.replace(/[^a-zA-Z0-9-]/g, '_')}.txt`,
      content,
      'text/plain;charset=utf-8;',
    );
    onNotify?.(`Comprovante ${doc.numberCode} baixado.`);
  };

  const handleSelectReserveRate = (rate: number) => {
    if (isPj) {
      updateTaxProfile({ applyDefaultTaxReserve: true, customPjRatePct: rate });
    } else {
      updateTaxProfile({
        applyDefaultTaxReserve: true,
        useProgressivePfTable: false,
        customPfRatePct: rate,
      });
    }
    onNotify?.(`Percentual padrão de Reserva Fiscal definido em ${String(rate).replace('.', ',')}%.`);
  };

  const limitBarToneClass =
    fiscalGoals.annualTaxLimit.statusTone === 'alert'
      ? 'bg-[#DC2626]'
      : fiscalGoals.annualTaxLimit.statusTone === 'warning'
        ? 'bg-[#D97706]'
        : 'bg-[#16A34A]';

  return (
    <div className="space-y-6">
      {/* Barra de Operação Fiscal em 1 Clique */}
      <section
        aria-label="Central de emissão fiscal e integração Receita Saúde"
        className="bg-white rounded-3xl border border-[#E6E8EF] p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
      >
        <div className="space-y-1 max-w-xl">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display font-bold text-base text-[#141519]">
              Central Fiscal · {isPj ? 'NFS-e (PJ)' : 'Receita Saúde (PF)'}
            </h2>
            <span className="text-xs font-mono text-[#5B3FD6] font-semibold">
              {state.taxProfile.cnpjOrCpf} · {state.taxProfile.registryCode}
            </span>
          </div>
          <p className="text-xs text-[#646874]">
            Emissão em 1 clique ou em lote com envio automático para o Cofre IRPF do paciente e exportação blindada ao contador.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            data-testid="open-accountant-export-btn"
            onClick={() => setAccountantPreviewOpen(true)}
            className="px-4 py-2 rounded-full border border-[#141519] bg-white hover:bg-[#F7F7FA] text-xs font-semibold text-[#141519] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Exportar Pacote para Contador</span>
          </button>

          <button
            type="button"
            onClick={handleBatchEmit}
            disabled={readyToEmitRecords.length === 0}
            className={`px-4 py-2 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              readyToEmitRecords.length > 0
                ? 'bg-[#141519] text-white hover:bg-[#2a2c34]'
                : 'bg-[#F7F7FA] text-[#646874] cursor-not-allowed'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>
              Emitir em Lote ({readyToEmitRecords.length}{' '}
              {readyToEmitRecords.length === 1 ? 'pendente' : 'pendentes'})
            </span>
          </button>
        </div>
      </section>

      {/* Grid Principal: Fila Pronta para Emissão (7) + Metas & Regras Fiscais (5) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Fila Pronta para Emissão */}
        <section
          aria-label="Pagamentos prontos para emissão fiscal"
          className="lg:col-span-7 bg-white rounded-3xl border border-[#E6E8EF] overflow-hidden"
        >
          <div className="px-5 py-4 border-b border-[#E6E8EF] flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display font-bold text-sm text-[#141519]">
                Fila Pronta para Emissão ({readyToEmitRecords.length})
              </h3>
              <p className="text-xs text-[#646874]">
                Pagamentos quitados aguardando geração de {isPj ? 'NFS-e' : 'Recibo Receita Saúde'}.
              </p>
            </div>
          </div>

          {readyToEmitRecords.length === 0 ? (
            <div className="p-6 flex items-center gap-3 text-xs text-[#4B4F5C]">
              <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" />
              <span>
                Nenhum pagamento quitado pendente de nota ou recibo. Tudo sincronizado com o Cofre IRPF dos pacientes.
              </span>
            </div>
          ) : (
            <div className="divide-y divide-[#F0F1F6]">
              {readyToEmitRecords.map((rec) => (
                <div
                  key={rec.id}
                  className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F7F7FA]/60 transition-colors"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-[#141519]">{rec.patientName}</p>
                      <span className="font-mono text-[11px] text-[#4B4F5C] bg-[#F7F7FA] px-2 py-0.5 rounded-md">
                        CPF {resolveStandardPatientCpf(rec.patientId)}
                      </span>
                      <span className="text-[11px] font-medium text-[#5B3FD6] bg-[#EFECFF] px-2 py-0.5 rounded-md">
                        {getOriginEventLabel(rec)}
                      </span>
                    </div>
                    <p className="text-xs text-[#646874]">
                      {rec.dateLabel} · {rec.timeLabel} · {rec.modality} · {rec.receiptCode}
                    </p>
                  </div>
                  <div className="flex items-center gap-4 shrink-0">
                    <span className="font-mono text-sm font-bold tabular-nums text-[#141519]">
                      {formatCurrencyBRL(rec.amount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const res = issueFiscalDocument(rec.id);
                        if (res.created) {
                          onNotify?.(
                            `${res.numberCode} emitido para ${rec.patientName} e enviado ao Cofre IRPF.`,
                          );
                        } else if (res.reason) {
                          onNotify?.(res.reason);
                        }
                      }}
                      className="px-4 py-1.5 rounded-full bg-[#141519] text-white text-xs font-semibold hover:bg-[#2a2c34] transition-colors whitespace-nowrap"
                    >
                      {isPj ? 'Emitir NFS-e' : 'Gerar Recibo Receita Saúde'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Painel Lateral: Metas & Regras Fiscais (Superfície Única) */}
        <aside
          aria-label="Metas de faturamento e automações fiscais"
          data-testid="fiscal-goals-automations-panel"
          className="lg:col-span-5 bg-white rounded-3xl border border-[#E6E8EF] p-5 sm:p-6 space-y-5"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-2xl bg-[#EFECFF] text-[#5B3FD6] flex items-center justify-center shrink-0">
                <Target className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-display font-bold text-sm text-[#141519]">
                  Metas &amp; Regras Fiscais
                </h3>
                <p className="text-[11px] text-[#646874]">
                  Acompanhamento de teto e automações administrativas
                </p>
              </div>
            </div>
            <SlidersHorizontal className="w-4 h-4 text-[#646874]" />
          </div>

          {/* Barras de Progresso */}
          <div className="space-y-4">
            {/* Meta Mensal de Faturamento */}
            <div className="rounded-2xl bg-[#F7F7FA] p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#141519]">
                  Meta Mensal de Faturamento
                </span>
                <div className="flex items-center gap-1">
                  {GOAL_PRESETS.map((goal) => {
                    const active = fiscalGoals.monthlyGoal.targetAmount === goal;
                    return (
                      <button
                        key={goal}
                        type="button"
                        data-testid={`goal-preset-${goal}`}
                        onClick={() => {
                          updateTaxProfile({ monthlyRevenueGoal: goal });
                          onNotify?.(
                            `Meta mensal ajustada para ${formatCurrencyBRL(goal)}.`,
                          );
                        }}
                        className={`px-2 py-0.5 rounded-full font-mono text-[10px] font-semibold transition-colors ${
                          active
                            ? 'bg-[#141519] text-white'
                            : 'bg-white text-[#646874] hover:text-[#141519]'
                        }`}
                      >
                        {goal / 1000}k
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-baseline justify-between gap-2 font-mono tabular-nums">
                <span className="text-sm font-bold text-[#141519]">
                  {formatCurrencyBRL(fiscalGoals.monthlyGoal.currentAmount)}{' '}
                  <span className="text-xs font-normal text-[#646874]">
                    / {formatCurrencyBRL(fiscalGoals.monthlyGoal.targetAmount)}
                  </span>
                </span>
                <span className="text-xs font-bold text-[#141519]">
                  {fiscalGoals.monthlyGoal.progressPct}%
                </span>
              </div>

              <div className="h-2.5 rounded-full bg-white overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    fiscalGoals.monthlyGoal.achieved ? 'bg-[#16A34A]' : 'bg-[#141519]'
                  }`}
                  style={{ width: `${Math.max(4, fiscalGoals.monthlyGoal.progressPct)}%` }}
                />
              </div>

              <p className="text-[11px] text-[#646874] tabular-nums">
                {fiscalGoals.monthlyGoal.achieved
                  ? 'Meta mensal atingida com sucesso.'
                  : `Faltam ${formatCurrencyBRL(fiscalGoals.monthlyGoal.remainingAmount)} para concluir a meta do mês.`}
              </p>
            </div>

            {/* Limite Anual de Isenção / Faixa Tributária */}
            <div className="rounded-2xl bg-[#F7F7FA] p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#141519]">
                  {fiscalGoals.annualTaxLimit.label}
                </span>
                <span className="text-[10px] font-mono font-semibold text-[#5B3FD6] bg-[#EFECFF] px-2 py-0.5 rounded-full whitespace-nowrap">
                  {fiscalGoals.annualTaxLimit.regimeTag}
                </span>
              </div>

              <div className="flex items-baseline justify-between gap-2 font-mono tabular-nums">
                <span className="text-sm font-bold text-[#141519]">
                  {formatCurrencyBRL(fiscalGoals.annualTaxLimit.currentAnnualizedAmount)}{' '}
                  <span className="text-xs font-normal text-[#646874]">
                    / {formatCurrencyBRL(fiscalGoals.annualTaxLimit.ceilingAmount)}
                  </span>
                </span>
                <span className="text-xs font-bold text-[#141519]">
                  {fiscalGoals.annualTaxLimit.progressPct}%
                </span>
              </div>

              <div className="h-2.5 rounded-full bg-white overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${limitBarToneClass}`}
                  style={{
                    width: `${Math.max(4, fiscalGoals.annualTaxLimit.progressPct)}%`,
                  }}
                />
              </div>

              <p className="text-[11px] text-[#646874]">
                {fiscalGoals.annualTaxLimit.helperText}
              </p>
            </div>
          </div>

          {/* Toggles Rápidos de Automação Administrativa */}
          <div className="border-t border-[#F0F1F6] pt-2 divide-y divide-[#F0F1F6]">
            <AutomationToggleRow
              testId="toggle-auto-emit-wallet"
              label="Liberar recibo na Carteira automaticamente ao quitar"
              description="Espelha o comprovante fiscal no Cofre IRPF do paciente assim que o pagamento é marcado como quitado."
              checked={state.taxProfile.autoEmitOnPayment}
              onChange={(next) => {
                updateTaxProfile({ autoEmitOnPayment: next });
                onNotify?.(
                  next
                    ? 'Liberação automática na Carteira do paciente ativada.'
                    : 'Liberação automática pausada (emissão manual ou em lote).',
                );
              }}
            />

            <AutomationToggleRow
              testId="toggle-require-cpf"
              label="Exigir CPF antes de emitir recibo fiscal"
              description="Bloqueia a emissão de NFS-e / Receita Saúde se o pagador estiver sem CPF válido cadastrado."
              checked={requireCpfActive}
              onChange={(next) => {
                updateTaxProfile({ requirePatientCpfForReceipt: next });
                onNotify?.(
                  next
                    ? 'Validação obrigatória de CPF ativada antes da emissão.'
                    : 'Validação obrigatória de CPF flexibilizada.',
                );
              }}
            />

            <div>
              <AutomationToggleRow
                testId="toggle-default-tax-reserve"
                label="Aplicar percentual padrão de Reserva Fiscal"
                description="Separa automaticamente a provisão tributária no Cofre de Impostos do painel financeiro."
                checked={applyReserveActive}
                onChange={(next) => {
                  updateTaxProfile({ applyDefaultTaxReserve: next });
                  onNotify?.(
                    next
                      ? 'Reserva Fiscal automática reativada no Fluxo de Caixa.'
                      : 'Reserva Fiscal automática pausada temporariamente.',
                  );
                }}
              />
              {applyReserveActive && (
                <div className="pb-3 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-[#646874]">Alíquota padrão:</span>
                  <div className="inline-flex items-center gap-1 p-0.5 rounded-full bg-[#F7F7FA]">
                    {RESERVE_RATE_PRESETS.map((rate) => {
                      const activeRate =
                        Math.abs(healthReport.effectiveTaxRatePct - rate) < 0.05;
                      return (
                        <button
                          key={rate}
                          type="button"
                          onClick={() => handleSelectReserveRate(rate)}
                          className={`px-2.5 py-0.5 rounded-full font-mono text-[11px] font-semibold transition-colors ${
                            activeRate
                              ? 'bg-[#5B3FD6] text-white'
                              : 'text-[#646874] hover:text-[#141519]'
                          }`}
                        >
                          {String(rate).replace('.', ',')}%
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* CTA de Destaque: Exportar Pacote para Contador */}
          <div className="rounded-2xl bg-[#F3FCE9] p-4 space-y-3">
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <p className="text-xs font-bold text-[#1E4610]">
                  Exportação Contábil Blindada (8 colunas)
                </p>
                <p className="text-[11px] text-[#356324]">
                  Zero dados clínicos ou prontuários · pronto para Carnê-Leão e Simples Nacional.
                </p>
              </div>
            </div>
            <button
              type="button"
              data-testid="panel-accountant-export-btn"
              onClick={() => setAccountantPreviewOpen(true)}
              className="w-full py-2.5 px-4 rounded-full bg-[#141519] text-white text-xs font-semibold hover:bg-[#2a2c34] inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Exportar Pacote para Contador</span>
            </button>
          </div>
        </aside>
      </div>

      {/* Documentos Emitidos + Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section
          aria-label="Histórico de documentos fiscais emitidos"
          className="lg:col-span-7 bg-white rounded-3xl border border-[#E6E8EF] overflow-hidden"
        >
          <div className="px-5 py-4 border-b border-[#E6E8EF]">
            <h3 className="font-display font-bold text-sm text-[#141519]">
              Documentos Emitidos ({state.fiscalDocuments.length})
            </h3>
            <p className="text-xs text-[#646874]">
              Espelhados automaticamente na Carteira do paciente e contabilizados no pacote fiscal.
            </p>
          </div>
          <div className="divide-y divide-[#F0F1F6]">
            {state.fiscalDocuments.map((doc) => {
              const selected = previewDoc?.id === doc.id;
              return (
                <div
                  key={doc.id}
                  className={`px-5 py-3.5 flex items-center justify-between gap-3 transition-colors ${
                    selected ? 'bg-[#F7F7FA]' : 'hover:bg-[#F7F7FA]/50'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <FileCheck2 className="w-4 h-4 text-[#16A34A] shrink-0" />
                      <p className="text-xs font-bold text-[#141519] truncate">
                        {doc.numberCode} · {doc.patientName}
                      </p>
                    </div>
                    <p className="text-[11px] text-[#646874] mt-0.5 truncate">
                      {doc.issuedAtLabel} · Cód. {doc.verificationCode} ·{' '}
                      {doc.kind === 'nfse_pj' ? 'NFS-e PJ' : 'Receita Saúde PF'}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-mono text-xs font-bold tabular-nums text-[#141519]">
                      {formatCurrencyBRL(doc.grossAmount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setPreviewDoc(doc)}
                      aria-label={`Visualizar ${doc.numberCode}`}
                      className="px-3 py-1 rounded-full bg-[#F7F7FA] text-xs font-medium text-[#141519] hover:bg-[#ECEEF5] inline-flex items-center gap-1 transition-colors"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Ver</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Visualização do Documento Fiscal */}
        <section
          aria-label="Visualização detalhada do documento fiscal"
          className="lg:col-span-5 bg-white rounded-3xl border border-[#E6E8EF] p-5 space-y-4 self-start"
        >
          {previewDoc ? (
            <>
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#E6E8EF]">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-[#16A34A]">
                    {previewDoc.kind === 'nfse_pj'
                      ? 'NFS-e Validada · Padrão Nacional'
                      : 'Recibo Receita Saúde · Regra 2025/2026'}
                  </p>
                  <h3 className="font-display font-bold text-base text-[#141519] mt-0.5">
                    {previewDoc.numberCode}
                  </h3>
                </div>
                <span className="font-mono text-xs text-[#646874]">
                  {previewDoc.verificationCode}
                </span>
              </div>

              <div className="space-y-2.5 text-xs">
                <div className="flex justify-between gap-2">
                  <span className="text-[#646874]">Prestador</span>
                  <span className="font-semibold text-[#141519] text-right">
                    {previewDoc.professionalName}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#646874]">Registro &amp; CNPJ/CPF</span>
                  <span className="font-mono text-[#141519] text-right">
                    {previewDoc.professionalRegistry} · {previewDoc.professionalTaxId}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#646874]">Paciente (Tomador)</span>
                  <span className="font-semibold text-[#141519] text-right">
                    {previewDoc.patientName} · CPF {previewDoc.patientCpf}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#646874]">Competência / Emissão</span>
                  <span className="font-mono text-[#141519]">
                    {previewDoc.competencyMonth} · {previewDoc.issuedAtLabel}
                  </span>
                </div>
                <div className="p-3 rounded-2xl bg-[#F7F7FA] text-[#4B4F5C]">
                  {previewDoc.serviceDescription}
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-[#E6E8EF]">
                  <span className="font-semibold text-[#141519]">Valor Bruto Dedutível</span>
                  <span className="font-mono font-bold text-base tabular-nums text-[#141519]">
                    {formatCurrencyBRL(previewDoc.grossAmount)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleDownloadFiscalReceipt(previewDoc)}
                className="w-full py-2.5 px-4 rounded-full bg-[#141519] text-white text-xs font-semibold hover:bg-[#2a2c34] inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Baixar Comprovante Fiscal</span>
              </button>
            </>
          ) : (
            <p className="text-xs text-[#646874]">
              Selecione um documento emitido para visualizar os dados fiscais completos.
            </p>
          )}
        </section>
      </div>

      {/* Modal de Prévia Visual: Exportação Contábil Blindada (8 Colunas LGPD) */}
      {accountantPreviewOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Prévia do Pacote para Contador"
          data-testid="accountant-export-preview-modal"
          className="fixed inset-0 z-50 bg-[#141519]/50 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-3xl border border-[#E6E8EF] w-full max-w-6xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-6 py-5 border-b border-[#E6E8EF] flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-[#646874]">
                  {accountantPackage.competencyLabel} · {accountantPackage.regimeLabel}
                </p>
                <h2 className="font-display font-bold text-lg text-[#141519]">
                  Prévia do Pacote para Contador
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setAccountantPreviewOpen(false)}
                aria-label="Fechar prévia contábil"
                className="w-9 h-9 rounded-full bg-[#F7F7FA] flex items-center justify-center text-[#646874] hover:text-[#141519] transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto flex-1">
              <div
                data-testid="accountant-privacy-seal"
                className="rounded-2xl bg-[#F3FCE9] px-4 py-3 flex items-center gap-3"
              >
                <ShieldCheck className="w-5 h-5 text-[#16A34A] shrink-0" />
                <p className="text-xs font-semibold text-[#1E4610]">
                  {ACCOUNTANT_CLINICAL_PRIVACY_NOTICE}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="rounded-2xl bg-[#F7F7FA] p-3.5">
                  <p className="text-[11px] text-[#646874]">Lançamentos Quitados</p>
                  <p className="font-mono font-bold text-base tabular-nums text-[#141519] mt-0.5">
                    {accountantPackage.rows.length}
                  </p>
                </div>
                <div className="rounded-2xl bg-[#F7F7FA] p-3.5">
                  <p className="text-[11px] text-[#646874]">Total Bruto Exportado</p>
                  <p className="font-mono font-bold text-base tabular-nums text-[#141519] mt-0.5">
                    {formatCurrencyBRL(accountantPackage.totalGrossAmount)}
                  </p>
                </div>
                <div className="rounded-2xl bg-[#EFECFF] p-3.5">
                  <p className="text-[11px] text-[#3B2696]">Imposto Provisionado (PF/PJ)</p>
                  <p className="font-mono font-bold text-base tabular-nums text-[#5B3FD6] mt-0.5">
                    {formatCurrencyBRL(accountantPackage.totalTaxProvisioned)}
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#E6E8EF] bg-[#F7F7FA] text-[10px] uppercase tracking-wide text-[#646874] leading-tight">
                      <th className="py-2.5 px-2.5 font-semibold">Data da Quitação</th>
                      <th className="py-2.5 px-2.5 font-semibold">
                        ID Fiscal / Número do Recibo
                      </th>
                      <th className="py-2.5 px-2.5 font-semibold">Nome Completo / Pagador</th>
                      <th className="py-2.5 px-2.5 font-semibold">CPF do Pagador</th>
                      <th className="py-2.5 px-2.5 font-semibold">Natureza do Serviço</th>
                      <th className="py-2.5 px-2.5 font-semibold text-right">Valor Bruto</th>
                      <th className="py-2.5 px-2.5 font-semibold text-right">
                        Imposto Provisionado (PF/PJ)
                      </th>
                      <th className="py-2.5 px-2.5 font-semibold">
                        Status NFS-e / Receita Saúde
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6E8EF] text-xs">
                    {accountantPackage.rows.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="py-6 px-4 text-center text-[#646874]">
                          Nenhum lançamento quitado disponível para exportação neste período.
                        </td>
                      </tr>
                    ) : (
                      accountantPackage.rows.map((row, idx) => (
                        <tr
                          key={`${row.idFiscalOuRecibo}-${idx}`}
                          className="hover:bg-[#F7F7FA]/60 transition-colors"
                        >
                          <td className="py-3 px-2.5 font-mono tabular-nums text-[#141519] whitespace-nowrap">
                            {row.dataQuitacao}
                          </td>
                          <td className="py-3 px-2.5 font-mono font-semibold text-[#141519] whitespace-nowrap">
                            {row.idFiscalOuRecibo}
                          </td>
                          <td className="py-3 px-2.5 font-medium text-[#141519] whitespace-nowrap">
                            {row.nomeCompletoPagador}
                          </td>
                          <td className="py-3 px-2.5 font-mono tabular-nums text-[#4B4F5C] whitespace-nowrap">
                            {row.cpfPagador}
                          </td>
                          <td className="py-3 px-2.5 text-[#4B4F5C]">{row.naturezaServico}</td>
                          <td className="py-3 px-2.5 font-mono font-semibold text-right tabular-nums text-[#141519] whitespace-nowrap">
                            {formatCurrencyBRL(row.valorBruto)}
                          </td>
                          <td className="py-3 px-2.5 font-mono font-semibold text-right tabular-nums text-[#5B3FD6] whitespace-nowrap">
                            {formatCurrencyBRL(row.impostoProvisionado)}
                          </td>
                          <td className="py-3 px-2.5 text-[#1E4610] font-medium whitespace-nowrap">
                            {row.statusFiscal}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-[#E6E8EF] bg-[#F7F7FA] flex flex-wrap items-center justify-between gap-3">
              <p className="text-[11px] text-[#646874]">
                Arquivo CSV formatado com apenas as 8 colunas contábeis autorizadas.
              </p>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setAccountantPreviewOpen(false)}
                  className="px-4 py-2 rounded-full bg-white text-xs font-medium text-[#646874] hover:text-[#141519]"
                >
                  Fechar
                </button>
                <button
                  type="button"
                  data-testid="download-accountant-csv-btn"
                  onClick={handleDownloadAccountantCsv}
                  className="px-5 py-2 rounded-full bg-[#141519] text-white text-xs font-semibold hover:bg-[#2a2c34] inline-flex items-center gap-1.5 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Baixar CSV para Contador</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
