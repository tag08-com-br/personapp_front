import React from 'react';
import { Building2, CheckCircle2, Lock, PhoneCall, Video } from 'lucide-react';
import type {
  ClinicalSessionRecord,
  FinancialSessionRecord,
  PatientSessionAccount,
  SessionPolicyConfig,
} from '@/src/entities';
import { evaluateFinancialGatekeeper } from '@/packages/core/src/index';

interface SessionHeaderSwitcherProps {
  isProfessional: boolean;
  selectedSession: ClinicalSessionRecord;
  todaySessions: ClinicalSessionRecord[];
  accounts: PatientSessionAccount[];
  financials: FinancialSessionRecord[];
  policy: SessionPolicyConfig;
  onSelectSession: (sessionId: string) => void;
  onOpenClinicalRecord: (patientId: string) => void;
  onBackToTrail: () => void;
}

export const SessionHeaderSwitcher = React.memo(function SessionHeaderSwitcher({
  isProfessional,
  selectedSession,
  todaySessions,
  accounts,
  financials,
  policy,
  onSelectSession,
  onOpenClinicalRecord,
  onBackToTrail,
}: SessionHeaderSwitcherProps) {
  return (
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
      <div>
        <h1 className="font-display font-extrabold text-xl text-[#141519] tracking-tight">
          {isProfessional
            ? `Atendimento · ${selectedSession.patientName}`
            : `Minha Sessão · ${selectedSession.professionalName}`}
        </h1>
        <p className="text-xs text-[#646874]">
          {selectedSession.dateLabel} às{' '}
          <span className="font-mono">{selectedSession.timeLabel}</span> ·{' '}
          {selectedSession.focus}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {isProfessional ? (
          <>
            <div
              role="group"
              aria-label="Alternar sessão da agenda de hoje"
              className="flex flex-wrap items-center gap-1.5"
            >
              {todaySessions.map((sess) => {
                const active = sess.id === selectedSession.id;
                const sessAcc = accounts.find((a) => a.patientId === sess.patientId);
                const sessGate = evaluateFinancialGatekeeper({
                  account: sessAcc,
                  financials,
                  policy: policy.financialGatePolicy,
                });
                const ModIcon =
                  sess.modality === 'presencial'
                    ? Building2
                    : sess.modality === 'online_audio'
                      ? PhoneCall
                      : Video;

                return (
                  <button
                    key={sess.id}
                    type="button"
                    onClick={() => onSelectSession(sess.id)}
                    aria-pressed={active}
                    className={`px-3 py-2 rounded-2xl border text-xs font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#141519] text-white border-[#141519]'
                        : 'bg-white text-[#141519] border-[#E6E8EF] hover:border-[#141519]'
                    }`}
                  >
                    <ModIcon className="w-3.5 h-3.5 shrink-0" />
                    <span className="font-mono">{sess.timeLabel}</span>
                    <span>{sess.patientName.split(' ')[0]}</span>
                    {sessGate.overdueAmount > 0 && sess.status === 'confirmada' && (
                      <Lock
                        className={`w-3 h-3 ${active ? 'text-[#FFD5BA]' : 'text-[#A23B1B]'}`}
                        aria-label="Pendência financeira"
                      />
                    )}
                    {sess.status === 'concluida' && (
                      <CheckCircle2
                        className={`w-3 h-3 ${active ? 'text-[#C5F88E]' : 'text-[#1E4610]'}`}
                        aria-label="Concluída"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => onOpenClinicalRecord(selectedSession.patientId)}
              className="px-3.5 py-2 rounded-full border border-[#E6E8EF] bg-white text-xs font-medium text-[#141519] hover:border-[#141519] whitespace-nowrap"
            >
              Abrir Prontuário
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={onBackToTrail}
            className="px-4 py-2 rounded-full border border-[#E6E8EF] bg-white text-xs font-medium text-[#141519] hover:border-[#141519] whitespace-nowrap"
          >
            Voltar para Minha Trilha
          </button>
        )}
      </div>
    </div>
  );
});
