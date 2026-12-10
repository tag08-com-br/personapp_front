import React, { useMemo } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  BarChart2,
  Bell,
  CalendarCheck2,
  Clock,
  Info,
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
  const unreadClinicalAlerts = useMemo(() => alerts.filter((a) => !a.read), [alerts]);

  // Presentation-only deduplication against Radar CRM without mutating source data or priority rules
  const { visibleRecentAlerts, deduplicatedWithRadarCount } = useMemo(() => {
    const radarFallbackAlertIds = new Set(
      crmRadar
        .filter((item) => item.id.startsWith('radar-alert-'))
        .map((item) => item.id.replace('radar-alert-', '')),
    );
    const radarClinicalMoodPatients = new Set(
      crmRadar
        .filter((item) => item.id.startsWith('radar-clinical-mood-'))
        .map((item) => item.patientId),
    );

    const visible: ClinicalAlert[] = [];
    let duplicated = 0;

    for (const alert of unreadClinicalAlerts) {
      const isDirectRadarDuplicate = radarFallbackAlertIds.has(alert.id);
      const isSameSleepOrStressSignal =
        radarClinicalMoodPatients.has(alert.patientId) &&
        /sono|estresse/i.test(`${alert.title} ${alert.detail}`);

      if (isDirectRadarDuplicate || isSameSleepOrStressSignal) {
        duplicated += 1;
      } else {
        visible.push(alert);
      }
    }

    return {
      visibleRecentAlerts: visible,
      deduplicatedWithRadarCount: duplicated,
    };
  }, [crmRadar, unreadClinicalAlerts]);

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
      {/* 1. Header with fixed scenario date and explicit F0 demonstrative identification */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs text-[#646874]">Sexta-feira, 04 de Dezembro de 2026</p>
          <h1 className="text-2xl font-display font-bold text-[#141519] tracking-tight mt-0.5">
            Dashboard Profissional
          </h1>
        </div>
        <div
          data-testid="pro-dashboard-f0-indicator"
          className="flex items-center gap-1.5 text-xs text-[#646874]"
        >
          <Info className="w-3.5 h-3.5 text-[#5B3FD6] shrink-0" />
          <span>Ambiente demonstrativo (F0) · Cenário fictício</span>
        </div>
      </header>

      {/* 2. Four Executive KPIs with accurate domain semantics */}
      <section
        aria-label="Indicadores do Dashboard Profissional"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
      >
        {/* KPI 1: Financeiro */}
        <button
          type="button"
          data-testid="pro-kpi-finance"
          onClick={() => onOpenFinance('fluxo')}
          className="text-left bg-white rounded-3xl border border-[#E6E8EF] p-5 hover:border-[#141519] transition-colors group flex flex-col justify-between gap-3"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#646874] flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5 text-[#1E4610] shrink-0" />
              <span>Receita Líquida</span>
            </span>
            <ArrowUpRight className="w-3.5 h-3.5 text-[#9DA3B2] group-hover:text-[#141519] transition-colors shrink-0" />
          </div>

          <div>
            <p className="text-xl font-mono font-bold tabular-nums text-[#141519]">
              {formatBrlShort(erpKpis.netRealizedAfterTax)}
            </p>
            <p className="text-[11px] text-[#646874] tabular-nums mt-0.5">
              + {formatBrlShort(erpKpis.provisionedReceivables)} a receber
            </p>
          </div>

          <div className="space-y-1.5 pt-2 border-t border-[#F0F1F6]">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="text-[#646874]">
                Provisão fiscal ({erpKpis.effectiveTaxRatePct}%)
              </span>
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

        {/* KPI 2: Sessões e Faltas (quantidades diretas sem afirmar taxa validada de ocupação) */}
        <button
          type="button"
          data-testid="pro-kpi-sessions"
          onClick={onOpenSessions}
          className="text-left bg-white rounded-3xl border border-[#E6E8EF] p-5 hover:border-[#141519] transition-colors group flex flex-col justify-between gap-3"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#646874] flex items-center gap-1.5">
              <CalendarCheck2 className="w-3.5 h-3.5 text-[#141519] shrink-0" />
              <span>Sessões e Faltas</span>
            </span>
            <ArrowUpRight className="w-3.5 h-3.5 text-[#9DA3B2] group-hover:text-[#141519] transition-colors shrink-0" />
          </div>

          <div>
            <p className="text-2xl font-display font-bold tabular-nums text-[#141519]">
              {erpKpis.totalSessionsInCycle}{' '}
              <span className="text-sm font-medium text-[#646874]">sessões</span>
            </p>
            <p className="text-[11px] text-[#646874] tabular-nums mt-0.5">
              {erpKpis.noShowCount === 0
                ? 'Sem faltas registradas no ciclo'
                : `${erpKpis.noShowCount} falta(s) registrada(s) no ciclo`}
            </p>
          </div>

          <div className="pt-2 border-t border-[#F0F1F6] flex items-center justify-between gap-2 text-[11px]">
            <span className="text-[#646874]">Créditos consumidos</span>
            <span className="font-mono font-semibold tabular-nums text-[#141519]">
              {erpKpis.packageCreditsConsumed}/{erpKpis.packageCreditsTotal}
            </span>
          </div>
        </button>

        {/* KPI 3: Conclusão média de atividades (sem janela fictícia de 7 dias ou alegação clínica) */}
        <button
          type="button"
          data-testid="pro-kpi-activities"
          onClick={() => onOpenPatientRecord(selectedPatientId)}
          className="text-left bg-white rounded-3xl border border-[#E6E8EF] p-5 hover:border-[#141519] transition-colors group flex flex-col justify-between gap-3"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#646874] flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-[#5B3FD6] shrink-0" />
              <span>Conclusão de atividades</span>
            </span>
            <ArrowUpRight className="w-3.5 h-3.5 text-[#9DA3B2] group-hover:text-[#141519] transition-colors shrink-0" />
          </div>

          <div>
            <p className="text-2xl font-display font-bold tabular-nums text-[#141519]">
              {erpKpis.averageEngagementPct}%
            </p>
            <p className="text-[11px] text-[#646874] tabular-nums mt-0.5">
              {erpKpis.totalTasksCompleted} de {erpKpis.totalTasksActive} tarefas ativas ·{' '}
              {erpKpis.trackedPatientsCount} pacientes
            </p>
          </div>

          <div className="space-y-1.5 pt-2 border-t border-[#F0F1F6]">
            <div className="h-1.5 w-full rounded-full bg-[#F0F1F6] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#8CE043]"
                style={{ width: `${erpKpis.averageEngagementPct}%` }}
              />
            </div>
            <p className="text-[11px] text-[#646874]">
              Média por paciente · tarefas ativas não arquivadas
            </p>
          </div>
        </button>

        {/* KPI 4: Atenção Fora de Sessão (estimativa demonstrativa explícita) */}
        <button
          type="button"
          data-testid="pro-kpi-chat-attention"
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
                className={`w-3.5 h-3.5 shrink-0 ${
                  chatFleet.topOverLimitPatient ? 'text-[#A23B1B]' : 'text-[#141519]'
                }`}
              />
              <span>Atenção Fora de Sessão</span>
            </span>
            <ArrowUpRight className="w-3.5 h-3.5 text-[#9DA3B2] group-hover:text-[#141519] transition-colors shrink-0" />
          </div>

          <div>
            <p className="text-xl font-mono font-bold tabular-nums text-[#141519]">
              {chatFleet.formattedTotalDuration}
            </p>
            <p className="text-[11px] text-[#646874] tabular-nums mt-0.5">
              Estimativa demonstrativa: {formatBrlShort(chatFleet.totalFinancialImpact)} (não é
              cobrança)
            </p>
          </div>

          <div className="pt-2 border-t border-[#F0E6D8]">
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
      </section>

      {/* 3, 4 & 5. Agenda Viva + Radar CRM + Atualizações Recentes + Padrões de Interação
          Mobile/tablet follows strict 3 -> 4 -> 5 reading order; lg+ places Radar CRM across rows 1-3 on the right to eliminate empty vertical void */}
      <div className="grid grid-cols-1 lg:grid-cols-12 lg:grid-rows-[auto_auto_1fr] gap-6 items-start">
        <DailyAgendaCard
          onOpenPatientRecord={onOpenPatientRecord}
          onOpenLiveRoom={onOpenLiveRoom}
          onViewAllFinance={() => onOpenFinance('fluxo')}
        />

        <section
          aria-label="Radar CRM de Pacientes"
          className="lg:col-span-5 lg:col-start-8 lg:row-start-1 lg:row-span-3 bg-white rounded-3xl border border-[#E6E8EF] p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="font-display font-bold text-base text-[#141519] flex items-center gap-2">
                <Radar className="w-4 h-4 text-[#5B3FD6] shrink-0" />
                <span>Radar CRM de Pacientes</span>
              </h2>
              <p className="text-xs text-[#646874] mt-0.5">
                Sinais e pendências que podem exigir revisão
              </p>
            </div>
            <span className="text-[11px] font-semibold tabular-nums text-[#A23B1B] shrink-0 whitespace-nowrap pt-0.5">
              {highPriorityCount} alta(s)
            </span>
          </div>

          <div className="divide-y divide-[#F0F1F6]">
            {crmRadar.map((item) => {
              const toneAccent =
                item.category === 'alerta_sos'
                  ? 'bg-[#EFECFF]/60'
                  : item.category === 'consumo_chat'
                    ? 'bg-[#FFF7ED]/60'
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
                  className={`py-3.5 first:pt-2 last:pb-1 px-2.5 -mx-2.5 rounded-2xl transition-colors space-y-2 ${toneAccent}`}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <div className="min-w-0 flex items-center gap-1.5 flex-wrap text-xs">
                      <span
                        className={`text-[10px] font-semibold uppercase tracking-wide ${
                          item.severity === 'alta'
                            ? 'text-[#A23B1B]'
                            : item.severity === 'media'
                              ? 'text-[#5B3FD6]'
                              : 'text-[#646874]'
                        }`}
                      >
                        {item.severity === 'alta'
                          ? 'Alta'
                          : item.severity === 'media'
                            ? 'Média'
                            : 'Normal'}
                      </span>
                      <span className="text-[#C5C8D4]" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-semibold text-[#141519] truncate">
                        {item.patientName}
                      </span>
                      <span className="text-[#C5C8D4]" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-[11px] text-[#646874]">{item.categoryLabel}</span>
                    </div>
                    <span className="font-mono text-[11px] font-semibold tabular-nums text-[#141519] shrink-0 whitespace-nowrap">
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
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#141519] text-white text-xs font-medium hover:bg-[#2a2c34] transition-colors whitespace-nowrap"
                    >
                      <ActionIcon className="w-3.5 h-3.5 shrink-0" />
                      <span>{item.actionLabel}</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      {/* 4. Atualizações recentes (deduplicadas com o Radar CRM) */}
        <section
          aria-label="Atualizações recentes do app"
          data-testid="pro-recent-updates-section"
          className="lg:col-span-7 lg:col-start-1 lg:row-start-2 bg-white rounded-3xl border border-[#E6E8EF] p-5 sm:p-6 flex flex-col justify-between gap-4"
        >
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display font-bold text-base text-[#141519] flex items-center gap-2">
                  <Bell className="w-4 h-4 text-[#141519] shrink-0" />
                  <span>Atualizações recentes do app</span>
                </h2>
                <p className="text-xs text-[#646874] mt-0.5">
                  Notificações não lidas fora dos itens já destacados no Radar
                </p>
              </div>
              <span className="text-xs font-mono font-semibold tabular-nums text-[#4B4F5C]">
                {visibleRecentAlerts.length} pendente(s)
              </span>
            </div>

            {visibleRecentAlerts.length > 0 ? (
              <div className="divide-y divide-[#F0F1F6]">
                {visibleRecentAlerts.slice(0, 2).map((alert) => (
                  <div
                    key={alert.id}
                    data-testid={`recent-update-item-${alert.id}`}
                    className="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#141519] leading-snug">
                        {alert.patientName} · {alert.title}
                      </p>
                      <p className="text-[11px] text-[#646874] mt-0.5 line-clamp-2">
                        {alert.detail} · {alert.timeAgo}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onMarkAlertRead(alert.id)}
                      className="px-3.5 py-1.5 rounded-full bg-[#F7F7FA] text-[#141519] text-xs font-semibold shrink-0 hover:bg-[#141519] hover:text-white transition-colors whitespace-nowrap"
                    >
                      Ciente
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#646874] py-2">
                Nenhuma atualização adicional pendente de leitura no momento.
              </p>
            )}
          </div>

          {deduplicatedWithRadarCount > 0 && (
            <p className="text-[11px] text-[#646874] pt-2 border-t border-[#F0F1F6]">
              {deduplicatedWithRadarCount} ocorrência(s) clínica(s) já exibida(s) no Radar CRM
              acima não foram repetidas aqui.
            </p>
          )}
        </section>

        {/* 5. Padrões de interação (paciente de referência explícito, sem interpretação clínica) */}
        <section
          aria-label="Padrões de interação registrados"
          data-testid="pro-interaction-patterns-section"
          className="lg:col-span-7 lg:col-start-1 lg:row-start-3 self-start bg-white rounded-3xl border border-[#E6E8EF] p-5 sm:p-6 flex flex-col justify-between gap-4"
        >
          <div className="space-y-4">
            <div>
              <h2 className="font-display font-bold text-base text-[#141519] flex items-center gap-2">
                <BarChart2 className="w-4 h-4 text-[#5B3FD6] shrink-0" />
                <span>Padrões de interação</span>
              </h2>
              <p className="text-xs text-[#646874] mt-0.5">
                Referência: <strong className="font-semibold text-[#141519]">{primaryPatientName}</strong>{' '}
                (paciente principal da demonstração)
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-2xl bg-[#F7F7FA] p-3.5">
                <p className="text-[11px] text-[#646874]">Horário mais ativo</p>
                <p className="text-sm font-display font-bold text-[#141519] mt-1">
                  {peakPeriodLabel || 'Sem registros suficientes'}
                </p>
              </div>
              <div className="rounded-2xl bg-[#EFECFF] p-3.5">
                <p className="text-[11px] text-[#2D205F]">Formato preferido</p>
                <p className="text-sm font-display font-bold text-[#141519] mt-1">
                  {preferredFormatLabel || 'Sem registros suficientes'}
                </p>
              </div>
            </div>
          </div>

          <p className="text-[11px] text-[#646874] pt-2 border-t border-[#F0F1F6]">
            Dados descritivos de interação no aplicativo registrados para {primaryPatientName}, sem
            interpretação clínica.
          </p>
        </section>
      </div>

      {/* 6. Indicadores de produtividade */}
      <ProductivityMetricsStrip
        sessions={sessions}
        accounts={accounts}
        onSelectPatientRecord={onOpenPatientRecord}
      />

      {/* 7. Convites bilaterais em posição secundária */}
      <div className="pt-1">
        <BilateralInviteCard
          viewerRole="profissional"
          onNotify={onNotify}
          testIdPrefix="pro-dashboard-invite"
        />
      </div>
    </div>
  );
}
