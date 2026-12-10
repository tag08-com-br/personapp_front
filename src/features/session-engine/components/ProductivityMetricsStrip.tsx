import React from 'react';
import {
  Activity,
  Building2,
  Clock,
  TrendingUp,
  Video,
} from 'lucide-react';
import type {
  ClinicalSessionRecord,
  PatientSessionAccount,
} from '@/src/entities';
import {
  computeSessionProductivityMetrics,
  formatSignedMinutes,
} from '@/packages/core/src/index';

export function ProductivityMetricsStrip({
  sessions,
  accounts,
  onSelectPatientRecord,
}: {
  sessions: ClinicalSessionRecord[];
  accounts: PatientSessionAccount[];
  onSelectPatientRecord: (patientId: string) => void;
}) {
  const metrics = computeSessionProductivityMetrics({ sessions, accounts });

  return (
    <section
      aria-label="Indicadores de Carga e Produtividade do Motor de Sessões"
      className="bg-white rounded-3xl border border-[#E6E8EF] p-5 sm:p-6 space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="font-display font-bold text-base text-[#141519]">
            Indicadores de Carga e Produtividade
          </h2>
          <p className="text-xs text-[#646874]">
            Atualizados automaticamente pelo Motor de Sessões a cada atendimento concluído ou falta
          </p>
        </div>
        <span className="text-xs font-mono text-[#646874] tabular-nums">
          {metrics.completedCount} concluídas · {metrics.noShowCount} falta(s)
        </span>
      </div>

      {/* 3 Primary KPI Columns */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-[#F7F7FA] p-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-[#646874]">
            <span>Comparecimento vs. Faltas</span>
            <TrendingUp className="w-4 h-4 text-[#1E4610]" />
          </div>
          <p
            data-testid="metric-attendance-rate"
            className="font-display font-extrabold text-2xl text-[#141519] tabular-nums"
          >
            {metrics.attendanceRatePct}%
          </p>
          <p className="text-[11px] text-[#4B4F5C] tabular-nums">
            {metrics.completedCount} realizadas de {metrics.totalFinishedOrNoShow} encerradas ·{' '}
            {metrics.noShowCount} falta(s)
          </p>
        </div>

        <div className="rounded-2xl bg-[#F7F7FA] p-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-[#646874]">
            <span>Proporção Online vs. Presencial</span>
            <div className="flex items-center gap-1 text-[#141519]">
              <Video className="w-3.5 h-3.5" />
              <Building2 className="w-3.5 h-3.5" />
            </div>
          </div>
          <p className="font-display font-extrabold text-2xl text-[#141519] tabular-nums">
            {metrics.onlineSharePct}% / {metrics.presencialSharePct}%
          </p>
          <div className="w-full h-2 rounded-full bg-[#E6E8EF] overflow-hidden flex">
            <div
              className="bg-[#C3AEFF] h-full"
              style={{ width: `${metrics.onlineSharePct}%` }}
            />
            <div
              className="bg-[#C5F88E] h-full"
              style={{ width: `${metrics.presencialSharePct}%` }}
            />
          </div>
          <p className="text-[11px] text-[#4B4F5C] tabular-nums">
            {metrics.onlineCount} online · {metrics.presencialCount} presenciais
          </p>
        </div>

        <div className="rounded-2xl bg-[#F7F7FA] p-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-[#646874]">
            <span>Tempo de atendimentos concluídos</span>
            <Clock className="w-4 h-4 text-[#5B3FD6]" />
          </div>
          <p
            data-testid="metric-monthly-hours"
            className="font-display font-extrabold text-2xl text-[#141519] tabular-nums"
          >
            {metrics.monthlyHoursFormatted}
          </p>
          <p className="text-[11px] text-[#4B4F5C] tabular-nums">
            {metrics.monthlyMinutesDelivered} min somados nas sessões concluídas disponíveis no
            cenário (sem filtro mensal)
          </p>
        </div>
      </div>

      {/* Patient Clinical Demand / Load Running List */}
      <div className="pt-3 border-t border-[#F0F1F6] space-y-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-[#141519]">
          <Activity className="w-3.5 h-3.5 text-[#5B3FD6]" />
          <span>Demanda Clínica, Créditos e Banco de Minutos por Paciente</span>
        </div>

        <div className="divide-y divide-[#F0F1F6]">
          {metrics.patientDemandBreakdown.map((item) => (
            <button
              key={item.patientId}
              type="button"
              onClick={() => onSelectPatientRecord(item.patientId)}
              className="w-full text-left py-3 px-2 -mx-2 rounded-xl hover:bg-[#F7F7FA] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-display font-bold text-xs text-[#141519] truncate">
                    {item.patientName}
                  </span>
                  <span
                    className={`text-[11px] font-semibold ${
                      item.clinicalWeight === 'Alto'
                        ? 'text-[#A23B1B]'
                        : item.clinicalWeight === 'Moderado'
                          ? 'text-[#5B3FD6]'
                          : 'text-[#1E4610]'
                    }`}
                  >
                    · Peso {item.clinicalWeight}
                  </span>
                </div>
                <p className="text-[11px] text-[#4B4F5C] mt-0.5">
                  {item.billingMode === 'pacote'
                    ? `Pacote · ${item.remainingCredits} crédito(s) restante(s)`
                    : 'Modalidade Avulsa'}
                </p>
              </div>
              <p className="text-[11px] text-[#646874] font-mono tabular-nums shrink-0">
                {item.sessionsCount} sessões · Banco {formatSignedMinutes(item.minuteBankDelta)}
              </p>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
