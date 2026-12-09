import React, { useMemo } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  CalendarCheck2,
  Clock,
  Lock,
  MessageSquare,
  Radar,
  SlidersHorizontal,
  TrendingUp,
  UserCheck,
} from 'lucide-react';
import { usePersonappData } from '@/src/app/PersonappContext';
import type { FinancialSubTab } from '@/src/app/NavigationContext';
import { BilateralInviteCard, DailyAgendaCard } from '@/src/features/scheduling';
import { ProductivityMetricsStrip } from '@/src/features/session-engine';
import { useFinancialMetrics } from '@/src/features/financial-accounting/hooks/useFinancialMetrics';
import { useSmartChatFleetMetrics } from '@/src/features/smart-chat/hooks/useSmartChatMetrics';
import {
  buildCrmPriorityRadar,
  calculateErpCrmKpis,
  formatBrlShort,
  type CrmRadarItem,
} from '../utils/erpCrmCockpitLogic';
import type {
  ClinicalAlert,
  ClinicalSessionRecord,
  PatientSessionAccount,
} from '@/src/entities';

export function ProfessionalDashboardView({
  primaryPatientName,
  selectedPatientId,
  alerts,
  sessions,
  accounts,
  peakPeriodLabel,
  preferredFormatLabel,
  onMarkAlertRead,
  onOpenPatientRecord,
  onOpenLiveRoom,
  onOpenSessions,
  onOpenFinance,
  onOpenPatientChat,
  onNotify,
}: {
  primaryPatientName: string;
  selectedPatientId: string;
  alerts: ClinicalAlert[];
  sessions: ClinicalSessionRecord[];
  accounts: PatientSessionAccount[];
  peakPeriodLabel: string;
  preferredFormatLabel: string;
  onMarkAlertRead: (alertId: string) => void;
  onOpenPatientRecord: (patientId: string) => void;
  onOpenLiveRoom: (sessionId?: string) => void;
  onOpenSessions: () => void;
  onOpenFinance: (subTab?: FinancialSubTab) => void;
  onOpenPatientChat: (patientId: string) => void;
  onNotify?: (msg: string) => void;
}) {
  const { state } = usePersonappData();
  const { healthReport } = useFinancialMetrics();
  const chatFleet = useSmartChatFleetMetrics();

  const erpKpis = useMemo(
    () =>
      calculateErpCrmKpis({
        grossPaidRevenue: healthReport.grossPaidRevenue,
        netAfterGatewayFees: healthReport.netAfterGatewayFees,
        taxProvisionVault: healthReport.taxProvisionVault,
        effectiveTaxRatePct: healthReport.effectiveTaxRatePct,
        futureReceivablesAmount: healthReport.futureReceivablesAmount,
        overdueAmount: healthReport.overdueAmount,
        sessions,
        accounts,
        primaryPatientId: state.patient.id,
        primaryTasks: state.tasks,
        secondaryTasks: state.secondaryTasks,
      }),
    [
      healthReport.grossPaidRevenue,
      healthReport.netAfterGatewayFees,
      healthReport.taxProvisionVault,
      healthReport.effectiveTaxRatePct,
      healthReport.futureReceivablesAmount,
      healthReport.overdueAmount,
      sessions,
      accounts,
      state.patient.id,
      state.tasks,
      state.secondaryTasks,
    ],
  );

  const crmRadar = useMemo(
    () =>
      buildCrmPriorityRadar({
        primaryPatient: state.patient,
        rosterPatients: state.rosterPatients,
        accounts,
        financials: state.financials,
        smartChatThreads: state.smartChatThreads,
        alerts,
        moodHistory: state.moodHistory,
        secondaryMoods: state.secondaryMoods,
        anamnesisRequests: state.anamnesisRequests,
        sosSignals: state.sosSignals,
      }),
    [
      state.patient,
      state.rosterPatients,
      accounts,
      state.financials,
      state.smartChatThreads,
      alerts,
      state.moodHistory,
      state.secondaryMoods,
      state.anamnesisRequests,
      state.sosSignals,
    ],
  );

  const highPriorityCount = crmRadar.filter((item) => item.severity === 'alta').length;
  const unreadClinicalAlerts = alerts.filter((a) => !a.read);

  const handleRadarAction = (item: CrmRadarItem) => {
    if (item.actionType === 'open_record') {
      onOpenPatientRecord(item.patientId);
    } else if (item.actionType === 'open_chat') {
      onOpenPatientChat(item.patientId);
    } else {
      onOpenFinance('cobrancas');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs text-[#646874]">Sexta-feira, 04 de Dezembro de 2026</p>
          <h1 className="text-2xl font-display font-bold text-[#141519]">
            Central de Comando · ERP &amp; CRM
          </h1>
        </div>
        <div className="flex items-center gap-2 text-xs text-[#646874]">
          <Lock className="w-3.5 h-3.5 text-[#141519]" />
          <span>Prontuários protegidos por sigilo e criptografia</span>
        </div>
      </div>

      {/* A. Top Executive KPI Strip — 4 Connected Clickable Cards */}
      <div
        aria-label="Indicadores Executivos ERP e CRM"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
      >
        {/* KPI 1: ERP Financeiro */}
        <button
          type="button"
          onClick={() => onOpenFinance('fluxo')}
          className="text-left bg-white rounded-3xl border border-[#E6E8EF] p-5 hover:border-[#141519] transition-colors group flex flex-col justify-between gap-3"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#646874] flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5 text-[#1E4610]" />
              <span>Receita Líquida</span>
            </span>
            <ArrowUpRight className="w-3.5 h-3.5 text-[#9DA3B2] group-hover:text-[#141519] transition-colors" />
          </div>

          <div>
            <p className="text-xl font-mono font-bold tabular-nums text-[#141519]">
              {formatBrlShort(erpKpis.netRealizedAfterTax)}
            </p>
            <p className="text-[11px] text-[#646874] tabular-nums mt-0.5">
              + {formatBrlShort(erpKpis.provisionedReceivables)} a receber
            </p>
          </div>

          <div className="space-y-1.5 pt-1 border-t border-[#F0F1F6]">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-[#646874]">Provisão fiscal ({erpKpis.effectiveTaxRatePct}%)</span>
              <span className="font-mono font-semibold tabular-nums text-[#5B3FD6]">
                {formatBrlShort(erpKpis.taxProvisionVault)}
              </span>
            </div>
            <div
              role="progressbar"
              aria-label="Parcela de provisão fiscal sobre receita"
              aria-valuenow={erpKpis.taxShareOfNetPct}
              aria-valuemin={0}
              aria-valuemax={100}
              className="h-1.5 w-full rounded-full bg-[#F0F1F6] overflow-hidden flex"
            >
              <div
                className="h-full bg-[#141519]"
                style={{ width: `${Math.max(0, 100 - erpKpis.taxShareOfNetPct)}%` }}
              />
              <div
                className="h-full bg-[#5B3FD6]"
                style={{ width: `${erpKpis.taxShareOfNetPct}%` }}
              />
            </div>
          </div>
        </button>

        {/* KPI 2: ERP Operacional */}
        <button
          type="button"
          onClick={onOpenSessions}
          className="text-left bg-white rounded-3xl border border-[#E6E8EF] p-5 hover:border-[#141519] transition-colors group flex flex-col justify-between gap-3"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#646874] flex items-center gap-1.5">
              <CalendarCheck2 className="w-3.5 h-3.5 text-[#141519]" />
              <span>Ocupação &amp; Faltas</span>
            </span>
            <ArrowUpRight className="w-3.5 h-3.5 text-[#9DA3B2] group-hover:text-[#141519] transition-colors" />
          </div>

          <div>
            <p className="text-2xl font-display font-bold tabular-nums text-[#141519]">
              {erpKpis.occupancyRatePct}%
            </p>
            <p className="text-[11px] text-[#646874] tabular-nums mt-0.5">
              {erpKpis.noShowCount === 0
                ? 'Sem faltas no ciclo'
                : `${erpKpis.noShowCount} falta(s) · regra de pacote ativa`}
            </p>
          </div>

          <div className="pt-1 border-t border-[#F0F1F6] flex items-center justify-between text-[11px]">
            <span className="text-[#646874]">Créditos consumidos</span>
            <span className="font-mono font-semibold tabular-nums text-[#141519]">
              {erpKpis.packageCreditsConsumed}/{erpKpis.packageCreditsTotal}
            </span>
          </div>
        </button>

        {/* KPI 3: CRM Clínico */}
        <button
          type="button"
          onClick={() => onOpenPatientRecord(selectedPatientId)}
          className="text-left bg-white rounded-3xl border border-[#E6E8EF] p-5 hover:border-[#141519] transition-colors group flex flex-col justify-between gap-3"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#646874] flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-[#5B3FD6]" />
              <span>Engajamento Terapêutico</span>
            </span>
            <ArrowUpRight className="w-3.5 h-3.5 text-[#9DA3B2] group-hover:text-[#141519] transition-colors" />
          </div>

          <div>
            <p className="text-2xl font-display font-bold tabular-nums text-[#141519]">
              {erpKpis.averageEngagementPct}%
            </p>
            <p className="text-[11px] text-[#646874] tabular-nums mt-0.5">
              {erpKpis.totalTasksCompleted} de {erpKpis.totalTasksActive} tarefas ·{' '}
              {erpKpis.trackedPatientsCount} pacientes
            </p>
          </div>

          <div className="space-y-1.5 pt-1 border-t border-[#F0F1F6]">
            <div className="h-1.5 w-full rounded-full bg-[#F0F1F6] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#8CE043]"
                style={{ width: `${erpKpis.averageEngagementPct}%` }}
              />
            </div>
            <p className="text-[11px] text-[#646874] truncate">
              Média geral de atividades (7 dias)
            </p>
          </div>
        </button>

        {/* KPI 4: CRM de Tempo (Atenção Fora de Sessão) */}
        <button
          type="button"
          onClick={() =>
            onOpenPatientChat(
              chatFleet.topOverLimitPatient?.thread.patientId ?? selectedPatientId,
            )
          }
          className={`text-left rounded-3xl border p-5 transition-colors group flex flex-col justify-between gap-3 ${
            chatFleet.topOverLimitPatient
              ? 'bg-[#FFFDF9] border-[#FFD29D] hover:border-[#A23B1B]'
              : 'bg-white border-[#E6E8EF] hover:border-[#141519]'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#646874] flex items-center gap-1.5">
              <Clock
                className={`w-3.5 h-3.5 ${
                  chatFleet.topOverLimitPatient ? 'text-[#A23B1B]' : 'text-[#141519]'
                }`}
              />
              <span>Atenção Fora de Sessão</span>
            </span>
            <ArrowUpRight className="w-3.5 h-3.5 text-[#9DA3B2] group-hover:text-[#141519] transition-colors" />
          </div>

          <div>
            <p className="text-xl font-mono font-bold tabular-nums text-[#141519]">
              {chatFleet.formattedTotalDuration}
            </p>
            <p className="text-[11px] text-[#646874] tabular-nums mt-0.5">
              Impacto est. {formatBrlShort(chatFleet.totalFinancialImpact)} no ciclo
            </p>
          </div>

          <div className="pt-1 border-t border-[#F0E6D8]">
            {chatFleet.topOverLimitPatient ? (
              <p className="text-[11px] font-semibold text-[#A23B1B] flex items-center gap-1 truncate">
                <AlertTriangle className="w-3 h-3 shrink-0" />
                <span className="truncate">
                  {chatFleet.topOverLimitPatient.thread.patientName} ·{' '}
                  {chatFleet.topOverLimitPatient.impact.formattedDuration}
                </span>
              </p>
            ) : (
              <p className="text-[11px] text-[#1E4610] font-medium">
                Todos os pacientes dentro do limite
              </p>
            )}
          </div>
        </button>
      </div>

      {/* B & C. Main 12-Col Grid: Agenda Viva (Left) + Radar CRM (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <DailyAgendaCard
          onOpenPatientRecord={onOpenPatientRecord}
          onOpenLiveRoom={onOpenLiveRoom}
          onViewAllFinance={() => onOpenFinance('fluxo')}
        />

        <section
          aria-label="Radar CRM de Pacientes"
          className="lg:col-span-5 bg-white rounded-3xl border border-[#E6E8EF] p-6 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display font-bold text-base text-[#141519] flex items-center gap-2">
                <Radar className="w-4 h-4 text-[#5B3FD6]" />
                <span>Radar CRM de Pacientes</span>
              </h2>
              <p className="text-xs text-[#646874] mt-0.5">
                Ações prioritárias ordenadas por impacto clínico e financeiro
              </p>
            </div>
            <span className="text-[11px] font-semibold tabular-nums text-[#A23B1B] bg-[#FFF2E2] px-2.5 py-1 rounded-full shrink-0">
              {highPriorityCount} alta(s)
            </span>
          </div>

          <div className="divide-y divide-[#F0F1F6]">
            {crmRadar.map((item) => {
              const toneAccent =
                item.category === 'alerta_sos'
                  ? 'bg-[#EFECFF]/70'
                  : item.category === 'consumo_chat'
                    ? 'bg-[#FFF7ED]/70'
                    : 'hover:bg-[#F7F7FA]';

              const ActionIcon =
                item.actionType === 'open_record'
                  ? UserCheck
                  : item.actionType === 'open_chat'
                    ? MessageSquare
                    : SlidersHorizontal;

              return (
                <article
                  key={item.id}
                  data-testid={`crm-radar-item-${item.category}`}
                  className={`py-4 first:pt-2 last:pb-1 px-2 -mx-2 rounded-2xl transition-colors space-y-2.5 ${toneAccent}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${
                            item.severity === 'alta'
                              ? 'bg-[#D9532F]'
                              : item.severity === 'media'
                                ? 'bg-[#5B3FD6]'
                                : 'bg-[#646874]'
                          }`}
                        />
                        <span className="text-xs font-semibold text-[#141519] truncate">
                          {item.patientName}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#646874] pl-3.5">{item.categoryLabel}</p>
                    </div>
                    <span className="font-mono text-[11px] font-semibold tabular-nums text-[#141519] bg-[#F7F7FA] px-2 py-0.5 rounded-md shrink-0 whitespace-nowrap">
                      {item.metricTag}
                    </span>
                  </div>

                  <div>
                    <p className="font-display font-bold text-sm text-[#141519] leading-snug">
                      {item.title}
                    </p>
                    <p className="text-xs text-[#545864] mt-1 leading-relaxed">{item.detail}</p>
                  </div>

                  <div className="pt-0.5 flex justify-end">
                    <button
                      type="button"
                      aria-label={`${item.actionLabel} — ${item.patientName}`}
                      onClick={() => handleRadarAction(item)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#141519] text-white text-xs font-medium hover:bg-[#2a2c34] transition-colors"
                    >
                      <ActionIcon className="w-3.5 h-3.5 shrink-0" />
                      <span>{item.actionLabel}</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          {unreadClinicalAlerts.length > 0 && (
            <div className="pt-3 border-t border-[#F0F1F6] space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#646874]">
                Atualizações recentes do app ({unreadClinicalAlerts.length})
              </p>
              <div className="divide-y divide-[#F0F1F6]">
                {unreadClinicalAlerts.slice(0, 2).map((alert) => (
                  <div
                    key={alert.id}
                    className="py-2.5 first:pt-1 last:pb-0 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[#141519] truncate">
                        {alert.patientName}: {alert.title}
                      </p>
                      <p className="text-[11px] text-[#646874] truncate">{alert.timeAgo}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onMarkAlertRead(alert.id)}
                      className="px-3 py-1 rounded-full bg-[#F7F7FA] text-[#141519] text-[11px] font-semibold shrink-0 hover:bg-[#141519] hover:text-white transition-colors"
                    >
                      Ciente
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="pt-3 border-t border-[#F0F1F6] grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-[#F7F7FA] p-3">
              <p className="text-[11px] text-[#646874]">Horário ativo · {primaryPatientName}</p>
              <p className="text-xs font-display font-bold text-[#141519] mt-0.5">
                {peakPeriodLabel}
              </p>
            </div>
            <div className="rounded-2xl bg-[#EFECFF] p-3">
              <p className="text-[11px] text-[#2D205F]">Formato preferido</p>
              <p className="text-xs font-display font-bold text-[#141519] mt-0.5">
                {preferredFormatLabel}
              </p>
            </div>
          </div>
        </section>
      </div>

      <ProductivityMetricsStrip
        sessions={sessions}
        accounts={accounts}
        onSelectPatientRecord={onOpenPatientRecord}
      />

      <BilateralInviteCard
        viewerRole="profissional"
        onNotify={onNotify}
        testIdPrefix="pro-dashboard-invite"
      />
    </div>
  );
}
