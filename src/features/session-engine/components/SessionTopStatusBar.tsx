import React from 'react';
import {
  Building2,
  CreditCard,
  PhoneCall,
  ShieldCheck,
  Video,
} from 'lucide-react';
import type {
  ClinicalSessionRecord,
  PatientSessionAccount,
  SessionModality,
  SessionStatus,
} from '@/src/entities';
import {
  getSessionModalityLabel,
  getSessionStatusLabel,
} from '@/packages/core/src/index';
import { SessionTimer } from './SessionTimer';

const STATE_MACHINE_STEPS: Array<{ key: SessionStatus; label: string }> = [
  { key: 'agendada', label: 'Agendada' },
  { key: 'confirmada', label: 'Confirmada' },
  { key: 'em_andamento', label: 'Em Andamento' },
  { key: 'concluida', label: 'Concluída' },
];

export const SessionTopStatusBar = React.memo(function SessionTopStatusBar({
  session,
  account,
  isProfessional,
  elapsedSecondsRef,
  onSelectDurationPreset,
  onChangeModality,
  onToggleCompensateBank,
  financialStatusText,
  financialHasIssue,
}: {
  session: ClinicalSessionRecord;
  account: PatientSessionAccount | undefined;
  isProfessional: boolean;
  elapsedSecondsRef: React.MutableRefObject<number>;
  onSelectDurationPreset: (minutes: number) => void;
  onChangeModality: (modality: SessionModality) => void;
  onToggleCompensateBank: () => void;
  financialStatusText: string;
  financialHasIssue: boolean;
}) {
  const isClosed = session.status === 'concluida' || session.status === 'falta';
  const currentStepIdx =
    session.status === 'falta'
      ? 3
      : STATE_MACHINE_STEPS.findIndex((s) => s.key === session.status);

  return (
    <section
      aria-label="Barra de status da sessão, cronômetro oficial e banco de minutos"
      className="bg-white rounded-3xl border border-[#E6E8EF] p-4 sm:p-5 space-y-4"
    >
      {/* Top Row: State Machine + Financial + Modality */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3.5 border-b border-[#F0F1F6]">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#1E4610] shrink-0" />
            <span className="font-display font-bold text-sm text-[#141519]">
              Motor de Sessões
            </span>
          </div>
          <span className="text-[#D4D7E2]">·</span>
          <ol
            aria-label="Ciclo de vida da sessão"
            className="flex flex-wrap items-center gap-1.5 text-xs"
          >
            {STATE_MACHINE_STEPS.map((step, idx) => {
              const isNoShowFinal = session.status === 'falta' && idx === 3;
              const isCurrent = idx === currentStepIdx;
              const isPassed = idx < currentStepIdx;
              const displayLabel = isNoShowFinal ? 'Falta / Consumida' : step.label;
              return (
                <li key={step.key} className="flex items-center gap-1.5">
                  <span
                    className={`font-medium transition-colors ${
                      isNoShowFinal
                        ? 'text-[#A23B1B] font-semibold'
                        : isCurrent
                          ? 'text-[#141519] font-bold underline decoration-[#C3AEFF] decoration-2 underline-offset-4'
                          : isPassed
                            ? 'text-[#1E4610]'
                            : 'text-[#8C909E]'
                    }`}
                  >
                    {displayLabel}
                  </span>
                  {idx < STATE_MACHINE_STEPS.length - 1 && (
                    <span className="text-[#C5C8D4]" aria-hidden="true">
                      →
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="text-[#646874]">
            Estado:{' '}
            <strong className="text-[#141519]">{getSessionStatusLabel(session.status)}</strong>
          </span>
          <span className="text-[#D4D7E2]">·</span>
          <span
            className={`inline-flex items-center gap-1.5 font-medium ${
              financialHasIssue ? 'text-[#A23B1B]' : 'text-[#1E4610]'
            }`}
          >
            <CreditCard className="w-3.5 h-3.5 shrink-0" />
            <span>{financialStatusText}</span>
          </span>
        </div>
      </div>

      {/* Bottom Row: Isolated SessionTimer + Minute Bank + Modality Switcher */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
        <SessionTimer
          session={session}
          account={account}
          isProfessional={isProfessional}
          elapsedSecondsRef={elapsedSecondsRef}
          onSelectDurationPreset={onSelectDurationPreset}
          onToggleCompensateBank={onToggleCompensateBank}
        />

        {/* Modality Dual-Mode Control */}
        <div className="lg:col-span-3 flex flex-col items-start lg:items-end gap-1">
          {!isClosed && isProfessional ? (
            <div
              role="group"
              aria-label="Selecionar modalidade da sessão"
              className="inline-flex items-center bg-[#F7F7FA] rounded-full p-0.5"
            >
              {(
                [
                  { id: 'online_video', label: 'Vídeo', icon: Video },
                  { id: 'online_audio', label: 'Áudio', icon: PhoneCall },
                  { id: 'presencial', label: 'Presencial', icon: Building2 },
                ] as const
              ).map(({ id, label, icon: Icon }) => {
                const active = session.modality === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onChangeModality(id)}
                    aria-pressed={active}
                    className={`px-2.5 py-1.5 rounded-full text-[11px] font-medium inline-flex items-center gap-1 transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#141519] text-white'
                        : 'text-[#646874] hover:text-[#141519]'
                    }`}
                  >
                    <Icon className="w-3 h-3 shrink-0" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="text-xs font-medium text-[#141519]">
              {getSessionModalityLabel(session.modality)}
            </p>
          )}
          <p className="text-[11px] text-[#646874]">
            Rascunho e tempo protegidos contra queda de rede
          </p>
        </div>
      </div>
    </section>
  );
});
