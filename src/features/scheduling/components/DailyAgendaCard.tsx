import React from 'react';
import { Calendar, CheckCircle2, ClipboardList, Lock, Wallet } from 'lucide-react';
import { usePersonappData } from '@/src/app/PersonappContext';
import {
  getSessionModalityLabel,
  getSessionStatusLabel,
} from '@/packages/core/src/index';
import {
  buildAgendaSlotContext,
  type AgendaContextBadge,
} from '@/src/features/clinical-dashboard/utils/erpCrmCockpitLogic';
import { Avatar } from '@/src/shared/ui';

function badgeToneClasses(tone: AgendaContextBadge['tone']): string {
  switch (tone) {
    case 'positive':
      return 'bg-[#EAFAD8] text-[#1E4610]';
    case 'danger':
      return 'bg-[#FFF2E2] text-[#A23B1B]';
    case 'warning':
      return 'bg-[#FFF7ED] text-[#9A3412]';
    case 'lavender':
      return 'bg-[#EFECFF] text-[#3B2696]';
    default:
      return 'bg-[#F7F7FA] text-[#4E525E]';
  }
}

export function DailyAgendaCard({
  onOpenPatientRecord,
  onOpenLiveRoom,
  onViewAllFinance,
}: {
  onOpenPatientRecord: (patientId: string) => void;
  onOpenLiveRoom: (sessionId?: string) => void;
  onViewAllFinance: () => void;
}) {
  const { state } = usePersonappData();

  return (
    <section
      aria-label="Agenda Viva e Fila de Atendimento"
      className="lg:col-span-7 bg-white rounded-3xl border border-[#E6E8EF] p-6 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display font-bold text-base text-[#141519] flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#141519]" />
            <span>Agenda Viva &amp; Fila de Atendimento</span>
          </h2>
          <p className="text-xs text-[#646874] mt-0.5">
            Contexto financeiro e clínico pronto antes de entrar na sala
          </p>
        </div>
        <button
          type="button"
          onClick={onViewAllFinance}
          className="text-xs font-semibold text-[#141519] hover:text-[#5B3FD6] transition-colors"
        >
          Ver financeiro
        </button>
      </div>

      <div className="divide-y divide-[#F0F1F6]">
        {state.agendaSlots.map((slot) => {
          const displayName =
            slot.patientId === state.patient.id ? state.patient.name : slot.patientName;
          const matchedSession = state.clinicalSessions.find(
            (s) => s.id === slot.sessionId || s.slotId === slot.id,
          );
          const effectiveStatus = matchedSession?.status ?? slot.status ?? 'confirmada';
          const account = state.patientSessionAccounts.find(
            (a) => a.patientId === slot.patientId,
          );
          const slotCtx = buildAgendaSlotContext({
            slot,
            session: matchedSession,
            account,
            financials: state.financials,
            primaryPatientId: state.patient.id,
            primaryTasks: state.tasks,
            secondaryTasks: state.secondaryTasks,
            anamnesisRequests: state.anamnesisRequests,
            financialGatePolicy: state.sessionPolicy.financialGatePolicy,
          });
          const statusLabel = getSessionStatusLabel(effectiveStatus);
          const modalityLabel = matchedSession
            ? getSessionModalityLabel(matchedSession.modality)
            : slot.modality;

          const primaryCtaLabel =
            matchedSession?.status === 'concluida' || matchedSession?.status === 'falta'
              ? 'Ver Resumo'
              : matchedSession?.status === 'em_andamento'
                ? 'Voltar à Sessão'
                : 'Iniciar Sessão';

          return (
            <div
              key={slot.id}
              className="py-4 first:pt-2 last:pb-1 space-y-2.5"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-12 shrink-0">
                    <span className="font-mono text-sm font-semibold tabular-nums text-[#141519] block">
                      {slot.time}
                    </span>
                    <span
                      className={`text-[10px] font-semibold block mt-0.5 ${
                        effectiveStatus === 'concluida'
                          ? 'text-[#1E4610]'
                          : effectiveStatus === 'falta'
                            ? 'text-[#A23B1B]'
                            : effectiveStatus === 'em_andamento'
                              ? 'text-[#5B3FD6]'
                              : 'text-[#646874]'
                      }`}
                    >
                      {statusLabel}
                    </span>
                  </div>

                  <Avatar src={slot.avatarUrl} name={displayName} sizeClass="w-10 h-10 shrink-0" />

                  <div className="min-w-0">
                    <p className="font-display font-semibold text-sm text-[#141519] truncate">
                      {displayName}
                    </p>
                    <p className="text-xs text-[#646874] truncate">
                      {modalityLabel} · {slot.focus}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 sm:justify-end shrink-0 pl-16 sm:pl-0">
                  <button
                    type="button"
                    aria-label={`Prontuário de ${displayName}`}
                    onClick={() => onOpenPatientRecord(slot.patientId)}
                    className="px-3.5 py-2 rounded-full bg-[#F7F7FA] text-xs font-medium text-[#141519] hover:bg-[#ECEEF5] transition-colors whitespace-nowrap shrink-0"
                  >
                    Prontuário
                  </button>
                  <button
                    type="button"
                    aria-label={`${primaryCtaLabel} com ${displayName}`}
                    onClick={() => onOpenLiveRoom(matchedSession?.id)}
                    className="px-4 py-2 rounded-full bg-[#141519] text-white text-xs font-medium hover:bg-[#2a2c34] transition-colors whitespace-nowrap shrink-0"
                  >
                    {primaryCtaLabel}
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 pl-0 sm:pl-[4rem]">
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[11px] font-medium whitespace-nowrap ${badgeToneClasses(
                    slotCtx.financialBadge.tone,
                  )}`}
                >
                  {slotCtx.hasFinancialBlocker ? (
                    <Lock className="w-3 h-3 shrink-0" />
                  ) : (
                    <Wallet className="w-3 h-3 shrink-0" />
                  )}
                  <span>{slotCtx.financialBadge.label}</span>
                </span>

                {slotCtx.activityBadge && (
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[11px] font-medium whitespace-nowrap ${badgeToneClasses(
                      slotCtx.activityBadge.tone,
                    )}`}
                  >
                    <CheckCircle2 className="w-3 h-3 shrink-0" />
                    <span>{slotCtx.activityBadge.label}</span>
                  </span>
                )}

                {slotCtx.anamnesisBadge && (
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[11px] font-medium whitespace-nowrap ${badgeToneClasses(
                      slotCtx.anamnesisBadge.tone,
                    )}`}
                  >
                    <ClipboardList className="w-3 h-3 shrink-0" />
                    <span>{slotCtx.anamnesisBadge.label}</span>
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
