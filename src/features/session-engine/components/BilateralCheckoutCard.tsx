import React from 'react';
import {
  Archive,
  BarChart3,
  CheckCircle2,
  Clock,
  CreditCard,
  FileCheck2,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type {
  ClinicalSessionRecord,
  ClinicalTimelineEntry,
  PatientSessionAccount,
} from '@/src/entities';
import {
  formatSignedMinutes,
  getSessionModalityLabel,
} from '@/packages/core/src/index';

export function BilateralCheckoutCard({
  session,
  account,
  timelineEntry,
  isProfessional,
  onConfirmPatientCheckout,
  onOpenNextWeekBuilder,
  onViewClinicalTimeline,
  onViewBilling,
  onViewFiscalCentral,
}: {
  session: ClinicalSessionRecord;
  account: PatientSessionAccount | undefined;
  timelineEntry: ClinicalTimelineEntry | undefined;
  isProfessional: boolean;
  onConfirmPatientCheckout: () => void;
  onOpenNextWeekBuilder: () => void;
  onViewClinicalTimeline: () => void;
  onViewBilling: () => void;
  onViewFiscalCentral?: () => void;
}) {
  if (session.status !== 'concluida' && session.status !== 'falta') {
    return null;
  }

  const isNoShow = session.status === 'falta';
  const duration = session.actualDurationMinutes ?? session.contractedMinutes;

  return (
    <section
      aria-label="Resumo do Efeito Dominó e Comprovação Bilateral"
      className={`rounded-3xl border p-5 sm:p-6 space-y-5 ${
        isNoShow
          ? 'bg-[#FFF5F2] border-[#F4C4B4]'
          : 'bg-[#F8FDF2] border-[#CDEEA5]'
      }`}
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-black/5">
        <div className="flex items-start gap-3">
          <div
            className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
              isNoShow
                ? 'bg-[#FFD5BA] text-[#8F2D12]'
                : 'bg-[#C5F88E] text-[#1E4610]'
            }`}
          >
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display font-bold text-base text-[#141519]">
              {isNoShow
                ? `Falta / Sessão Consumida Processada · ${session.patientName}`
                : `Sessão Concluída (${duration} min) · Efeito Dominó Executado`}
            </h2>
            <p className="text-xs text-[#4B4F5C]">
              {getSessionModalityLabel(session.modality)} · Encerrada às{' '}
              <span className="font-mono">{session.proof.endedAtLabel ?? session.timeLabel}</span> ·
              Proteção contra cobrança duplicada ativa
            </p>
          </div>
        </div>

        {isProfessional && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onViewClinicalTimeline}
              className="px-3.5 py-2 rounded-full bg-white border border-[#E6E8EF] text-xs font-medium text-[#141519] hover:border-[#141519] transition-colors whitespace-nowrap"
            >
              Ver Linha do Tempo
            </button>
            <button
              type="button"
              onClick={onViewBilling}
              className="px-3.5 py-2 rounded-full bg-white border border-[#E6E8EF] text-xs font-medium text-[#141519] hover:border-[#141519] transition-colors whitespace-nowrap"
            >
              Ver Fluxo de Caixa
            </button>
            {onViewFiscalCentral && (
              <button
                type="button"
                onClick={onViewFiscalCentral}
                className="px-3.5 py-2 rounded-full bg-[#141519] text-white text-xs font-medium hover:bg-[#2a2c34] transition-colors whitespace-nowrap"
              >
                Central Fiscal
              </button>
            )}
          </div>
        )}
      </div>

      {/* 4-Pillar Domino Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
        <div className="bg-white/90 rounded-2xl p-3.5 space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#141519]">
            <FileCheck2 className="w-3.5 h-3.5 text-[#5B3FD6]" />
            <span>1. Prontuário Vivo</span>
          </div>
          <p className="text-xs text-[#4B4F5C] leading-relaxed">
            Marco cronológico salvo na Linha do Tempo de {session.patientName}.
          </p>
          <p className="text-[11px] font-mono text-[#646874]">
            Banco de Minutos: {formatSignedMinutes(account?.minuteBankDelta ?? 0)}
          </p>
        </div>

        <div className="bg-white/90 rounded-2xl p-3.5 space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#141519]">
            <CreditCard className="w-3.5 h-3.5 text-[#1E4610]" />
            <span>2. Financeiro &amp; Pacote</span>
          </div>
          <p className="text-xs text-[#4B4F5C] leading-relaxed">
            {timelineEntry?.billingSummary ?? 'Lançamento financeiro atualizado sem duplicidade.'}
          </p>
        </div>

        <div className="bg-white/90 rounded-2xl p-3.5 space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#141519]">
            <BarChart3 className="w-3.5 h-3.5 text-[#141519]" />
            <span>3. Produtividade</span>
          </div>
          <p className="text-xs text-[#4B4F5C] leading-relaxed">
            Taxa de comparecimento, horas do mês e carga clínica recalculados no painel.
          </p>
        </div>

        <div className="bg-white/90 rounded-2xl p-3.5 space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#141519]">
            <Archive className="w-3.5 h-3.5 text-[#5B3FD6]" />
            <span>4. Ciclo de Atividades</span>
          </div>
          <p className="text-xs text-[#4B4F5C] leading-relaxed">
            {isNoShow
              ? 'Atividades em aberto preservadas na trilha.'
              : session.archivedTaskTitles && session.archivedTaskTitles.length > 0
                ? `${session.archivedTaskTitles.length} atividade(s) concluída(s) arquivada(s).`
                : 'Trilha pronta para novas missões da próxima semana.'}
          </p>
        </div>
      </div>

      {/* Bilateral Check-out Proof + Next Week Missions Trigger */}
      {!isNoShow && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center pt-1">
          {/* Bilateral Check-out */}
          <div className="lg:col-span-7 bg-white/95 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#141519]">
                {session.proof.patientCheckoutConfirmed ? (
                  <CheckCircle2 className="w-4 h-4 text-[#1E4610]" />
                ) : (
                  <Clock className="w-4 h-4 text-[#5B3FD6]" />
                )}
                <span>
                  {session.proof.patientCheckoutConfirmed
                    ? 'Comprovação Bilateral Confirmada'
                    : 'Aguardando Check-out Bilateral (1 Clique)'}
                </span>
              </div>
              <p className="text-xs text-[#4B4F5C]">
                {session.proof.patientCheckoutConfirmed
                  ? `"${session.proof.patientSignatureSummary}" · Confirmado em ${session.proof.patientCheckoutAtLabel}`
                  : `Notificação enviada para ${session.patientName}: "Sessão de ${duration} min concluída com ${session.professionalName}".`}
              </p>
              {session.proof.channelLogId && (
                <p className="text-[11px] font-mono text-[#646874]">
                  Log criptografado de entrada/saída: {session.proof.channelLogId}
                </p>
              )}
            </div>

            {!session.proof.patientCheckoutConfirmed && (
              <button
                type="button"
                onClick={onConfirmPatientCheckout}
                className="px-4 py-2.5 rounded-full bg-[#C5F88E] text-[#141519] text-xs font-bold hover:bg-[#b7f279] transition-colors whitespace-nowrap shrink-0"
              >
                {isProfessional
                  ? 'Confirmar Check-out (Visão Paciente)'
                  : 'Confirmar Sessão (1 Clique)'}
              </button>
            )}
          </div>

          {/* Next Week Therapeutic Missions */}
          {isProfessional && (
            <div className="lg:col-span-5 bg-[#141519] text-white rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <p className="font-display font-bold text-xs flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#C5F88E]" />
                  <span>Próximo Ciclo Terapêutico</span>
                </p>
                <p className="text-[11px] text-white/75">
                  Envie agora as missões gamificadas da próxima semana para {session.patientName}.
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenNextWeekBuilder}
                className="px-4 py-2.5 rounded-full bg-[#C3AEFF] text-[#141519] text-xs font-bold hover:bg-[#b59bff] transition-colors whitespace-nowrap shrink-0"
              >
                Disparar Missões
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
