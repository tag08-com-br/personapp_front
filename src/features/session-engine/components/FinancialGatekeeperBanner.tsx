import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Lock,
  Play,
  ShieldAlert,
  UserX,
} from 'lucide-react';
import type {
  ClinicalSessionRecord,
  FinancialGatePolicy,
  SessionPolicyConfig,
} from '@/src/entities';
import {
  evaluateCancellationPolicy,
  type FinancialGatekeeperResult,
} from '@/packages/core/src/index';

export function FinancialGatekeeperBanner({
  session,
  policy,
  gatekeeper,
  isProfessional,
  onUpdatePolicy,
  onConfirmSlot,
  onStartSession,
  onMarkNoShow,
  onSettleOverdue,
}: {
  session: ClinicalSessionRecord;
  policy: SessionPolicyConfig;
  gatekeeper: FinancialGatekeeperResult;
  isProfessional: boolean;
  onUpdatePolicy: (nextPolicy: FinancialGatePolicy) => void;
  onConfirmSlot: () => void;
  onStartSession: (overrideReason?: string) => void;
  onMarkNoShow: () => void;
  onSettleOverdue: () => void;
}) {
  const [confirmNoShowOpen, setConfirmNoShowOpen] = useState(false);

  const cancellationEval = evaluateCancellationPolicy({
    hoursUntilSession: session.hoursUntilSession,
    windowHours: policy.cancellationWindowHours,
  });

  if (session.status === 'em_andamento' || session.status === 'concluida' || session.status === 'falta') {
    return null;
  }

  const isBlocked = gatekeeper.decision === 'blocked';
  const isWarning = gatekeeper.decision === 'warning_override';

  return (
    <section
      aria-label="Trava Financeira Inteligente e Regras de Compromisso Pré-Sessão"
      className={`rounded-3xl border p-5 space-y-4 ${
        isBlocked
          ? 'bg-[#FFF5F2] border-[#F4C4B4]'
          : isWarning
            ? 'bg-[#FFF9F2] border-[#F2D5B8]'
            : 'bg-white border-[#E6E8EF]'
      }`}
    >
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div
            className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
              isBlocked
                ? 'bg-[#FFD5BA] text-[#8F2D12]'
                : isWarning
                  ? 'bg-[#FFE7CF] text-[#8F4B12]'
                  : 'bg-[#EAFAD8] text-[#1E4610]'
            }`}
          >
            {isBlocked ? (
              <Lock className="w-5 h-5" />
            ) : isWarning ? (
              <AlertTriangle className="w-5 h-5" />
            ) : (
              <CheckCircle2 className="w-5 h-5" />
            )}
          </div>

          <div className="space-y-1">
            <h2 className="font-display font-bold text-sm text-[#141519]">
              {isBlocked
                ? 'Trava Financeira: Sala Bloqueada Automaticamente'
                : isWarning
                  ? 'Trava Financeira: Pendência Detectada (Liberação Manual Permitida)'
                  : 'Pré-Sessão Liberada · Slot Travado na Agenda'}
            </h2>
            <p className="text-xs text-[#4B4F5C] leading-relaxed">{gatekeeper.summary}</p>
            <p className="text-[11px] text-[#646874]">
              Regra de cancelamento: janela gratuita até{' '}
              <strong className="text-[#141519]">{policy.cancellationWindowHours}h</strong> antes ·
              Faltam <strong className="text-[#141519]">{session.hoursUntilSession}h</strong> para
              esta sessão ({cancellationEval.isLate ? 'fora da janela gratuita' : 'dentro da janela'}).
            </p>
          </div>
        </div>

        {/* Policy switcher for Professional */}
        {isProfessional && (
          <div className="flex flex-col items-start lg:items-end gap-1.5 shrink-0">
            <span className="text-[10px] font-semibold uppercase tracking-wide text-[#646874]">
              Política da Trava Financeira
            </span>
            <div
              role="group"
              aria-label="Escolher política da Trava Financeira"
              className="inline-flex items-center bg-[#F7F7FA] rounded-full p-0.5"
            >
              <button
                type="button"
                onClick={() => onUpdatePolicy('bloqueio_automatico')}
                aria-pressed={policy.financialGatePolicy === 'bloqueio_automatico'}
                className={`px-3 py-1.5 rounded-full text-[11px] font-medium transition-colors whitespace-nowrap ${
                  policy.financialGatePolicy === 'bloqueio_automatico'
                    ? 'bg-[#141519] text-white'
                    : 'text-[#646874] hover:text-[#141519]'
                }`}
              >
                Bloqueio automático
              </button>
              <button
                type="button"
                onClick={() => onUpdatePolicy('alerta_liberacao_manual')}
                aria-pressed={policy.financialGatePolicy === 'alerta_liberacao_manual'}
                className={`px-3 py-1.5 rounded-full text-[11px] font-medium transition-colors whitespace-nowrap ${
                  policy.financialGatePolicy === 'alerta_liberacao_manual'
                    ? 'bg-[#141519] text-white'
                    : 'text-[#646874] hover:text-[#141519]'
                }`}
              >
                Alerta + liberação manual
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Primary Action Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-black/5">
        <div className="flex flex-wrap items-center gap-2.5">
          {session.status === 'agendada' && isProfessional && (
            <button
              type="button"
              onClick={onConfirmSlot}
              className="px-4 py-2 rounded-full border border-[#141519] text-xs font-semibold text-[#141519] hover:bg-[#141519] hover:text-white transition-colors whitespace-nowrap"
            >
              Confirmar e Travar Horário
            </button>
          )}

          {session.status === 'confirmada' && isProfessional && (
            <>
              <button
                type="button"
                disabled={isBlocked}
                onClick={() =>
                  onStartSession(
                    isWarning ? 'Liberação manual autorizada pelo profissional em sala' : undefined,
                  )
                }
                className={`px-5 py-2.5 rounded-full text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap ${
                  isBlocked
                    ? 'bg-[#E6E8EF] text-[#8C909E] cursor-not-allowed'
                    : 'bg-[#141519] text-white hover:bg-[#2a2c34]'
                }`}
              >
                <Play className="w-3.5 h-3.5" />
                <span>
                  {isBlocked
                    ? 'Iniciar Sessão (Bloqueado)'
                    : isWarning
                      ? 'Liberar Manualmente e Iniciar Sessão'
                      : 'Iniciar Sessão'}
                </span>
              </button>

              {(isBlocked || isWarning) && (
                <button
                  type="button"
                  onClick={onSettleOverdue}
                  className="px-4 py-2.5 rounded-full bg-white border border-[#141519] text-xs font-semibold text-[#141519] hover:bg-[#F7F7FA] transition-colors whitespace-nowrap"
                >
                  Regularizar Pendência Agora
                </button>
              )}
            </>
          )}

          {!isProfessional && (
            <p className="text-xs font-medium text-[#4B4F5C]">
              {isBlocked
                ? 'Existe uma pendência financeira impedindo a abertura da sala. Regularize para entrar.'
                : 'Aguardando a especialista iniciar oficialmente o atendimento.'}
            </p>
          )}
        </div>

        {/* No-Show (<24h) action for professional */}
        {isProfessional && (
          <div className="flex items-center gap-2">
            {!confirmNoShowOpen ? (
              <button
                type="button"
                onClick={() => setConfirmNoShowOpen(true)}
                className="px-3.5 py-2 rounded-full border border-[#E6E8EF] bg-white text-xs font-medium text-[#A23B1B] hover:border-[#A23B1B] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <UserX className="w-3.5 h-3.5" />
                <span>Registrar Falta (&lt;{policy.cancellationWindowHours}h)</span>
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-2 bg-[#FFF5F2] rounded-full px-3.5 py-1.5">
                <ShieldAlert className="w-3.5 h-3.5 text-[#A23B1B] shrink-0" />
                <span className="text-[11px] text-[#8F2D12]">
                  Marcar como Falta / Consumida e manter cobrança?
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onMarkNoShow();
                    setConfirmNoShowOpen(false);
                  }}
                  className="px-3 py-1 rounded-full bg-[#A23B1B] text-white text-[11px] font-semibold whitespace-nowrap"
                >
                  Confirmar Falta
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmNoShowOpen(false)}
                  className="px-2.5 py-1 rounded-full text-[11px] text-[#646874] hover:text-[#141519]"
                >
                  Voltar
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
