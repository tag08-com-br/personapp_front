import React, { Suspense, lazy, useMemo, useState } from 'react';
import {
  CheckCircle2,
  FileText,
  MessageSquare,
  Sparkles,
  SquareCheckBig,
} from 'lucide-react';
import type {
  ActivityInsightVaultItem,
  ClinicalSessionRecord,
  PatientSessionAccount,
  PatientTask,
} from '@/src/entities';
import {
  calculateMinuteBankDelta,
  formatSignedMinutes,
} from '@/packages/core/src/index';
import { ChunkLoadingFallback } from '@/src/shared/ui';

const ClinicalEngagementPanel = lazy(() =>
  import('@/src/features/therapeutic-activities/components/ClinicalEngagementPanel').then((m) => ({
    default: m.ClinicalEngagementPanel,
  })),
);
const SessionSmartChatRecados = lazy(() =>
  import('./SessionSmartChatRecados').then((m) => ({
    default: m.SessionSmartChatRecados,
  })),
);

type RightPanelTab = 'notas' | 'material' | 'recados';

export const ClinicalSessionNotesPanel = React.memo(function ClinicalSessionNotesPanel({
  session,
  account,
  isProfessional,
  elapsedMinutes,
  professionalNotes,
  patientNotes,
  onChangeProfessionalNotes,
  onChangePatientNotes,
  onFinishSession,
  vaultItems,
  patientTasks,
  onOpenPatientTask,
}: {
  session: ClinicalSessionRecord;
  account: PatientSessionAccount | undefined;
  isProfessional: boolean;
  elapsedMinutes: number;
  professionalNotes: string;
  patientNotes: string;
  onChangeProfessionalNotes: (val: string) => void;
  onChangePatientNotes: (val: string) => void;
  onFinishSession: () => void;
  vaultItems: ActivityInsightVaultItem[];
  patientTasks: PatientTask[];
  onOpenPatientTask?: (taskId: string) => void;
}) {
  const [activeTab, setActiveTab] = useState<RightPanelTab>('notas');

  const isLive = session.status === 'em_andamento';
  const isClosed = session.status === 'concluida' || session.status === 'falta';
  const effectiveDuration = Math.max(1, elapsedMinutes);

  const minutePreview = useMemo(
    () =>
      calculateMinuteBankDelta({
        contractedMinutes: session.contractedMinutes,
        actualMinutes: effectiveDuration,
        previousBankDelta: account?.minuteBankDelta ?? 0,
        applyToBank: session.compensateMinuteBank,
      }),
    [session.contractedMinutes, effectiveDuration, account?.minuteBankDelta, session.compensateMinuteBank],
  );

  const completedOpenTasksCount = useMemo(
    () => patientTasks.filter((t) => !t.archived && t.status === 'concluida').length,
    [patientTasks],
  );

  return (
    <section
      aria-label="Bloco clínico de anotações sincronizado com a Linha do Tempo"
      className="bg-white rounded-3xl border border-[#E6E8EF] flex flex-col overflow-hidden"
    >
      {/* Tab Header */}
      <div className="px-4 pt-4 pb-3 border-b border-[#F0F1F6] flex items-center justify-between gap-2">
        <div
          role="tablist"
          aria-label="Abas do painel lateral da sessão"
          className={`w-full grid ${isProfessional ? 'grid-cols-3' : 'grid-cols-2'} bg-[#F7F7FA] rounded-full p-0.5`}
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'notas'}
            onClick={() => setActiveTab('notas')}
            className={`px-2.5 py-1.5 rounded-full text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
              activeTab === 'notas'
                ? 'bg-[#141519] text-white'
                : 'text-[#646874] hover:text-[#141519]'
            }`}
          >
            <FileText className="w-3.5 h-3.5 shrink-0" />
            <span>{isProfessional ? 'Evolução' : 'Minhas Notas'}</span>
          </button>

          {isProfessional && (
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'material'}
              onClick={() => setActiveTab('material')}
              className={`px-2.5 py-1.5 rounded-full text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                activeTab === 'material'
                  ? 'bg-[#141519] text-white'
                  : 'text-[#646874] hover:text-[#141519]'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>Material</span>
            </button>
          )}

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'recados'}
            onClick={() => setActiveTab('recados')}
            className={`px-2.5 py-1.5 rounded-full text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
              activeTab === 'recados'
                ? 'bg-[#141519] text-white'
                : 'text-[#646874] hover:text-[#141519]'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5 shrink-0" />
            <span>Recados</span>
          </button>
        </div>
      </div>

      {/* Tab Body */}
      {activeTab === 'notas' && (
        <div className="p-5 space-y-4">
          {isProfessional ? (
            <>
              <div className="space-y-2">
                <label
                  htmlFor="clinical-session-private-notes"
                  className="flex items-center justify-between text-xs font-semibold text-[#141519]"
                >
                  <span>Anotações Privadas do Prontuário ({session.patientName})</span>
                  <span className="text-[11px] font-normal text-[#646874]">
                    Sigiloso · LGPD
                  </span>
                </label>
                <textarea
                  id="clinical-session-private-notes"
                  rows={7}
                  disabled={isClosed}
                  value={professionalNotes}
                  onChange={(e) => onChangeProfessionalNotes(e.target.value)}
                  placeholder="Anote hipóteses clínicas, intervenções da sessão, sinais observados e plano para a próxima semana..."
                  className="w-full rounded-2xl bg-[#F7F7FA] px-4 py-3 text-sm text-[#141519] leading-relaxed focus:outline-none focus:bg-white focus:ring-1 focus:ring-[#141519] disabled:opacity-75"
                />
                <p className="text-[11px] text-[#646874]">
                  Salvo automaticamente a cada alteração. Ao encerrar, este texto vira um marco na{' '}
                  <strong className="text-[#141519]">Linha do Tempo Clínica</strong>.
                </p>
              </div>

              {/* Live Domino Effect Closure CTA */}
              {isLive && (
                <div className="rounded-2xl bg-[#F7F7FA] p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-display font-bold text-xs text-[#141519]">
                      Resumo do Encerramento (Efeito Dominó)
                    </p>
                    <span className="font-mono text-xs font-semibold text-[#141519] tabular-nums">
                      {effectiveDuration} min ({minutePreview.formattedSessionDelta})
                    </span>
                  </div>

                  <ul className="space-y-1.5 text-[11px] text-[#4B4F5C]">
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#1E4610] shrink-0" />
                      <span>
                        Prontuário Vivo: cria marco + atualiza Banco de Minutos para{' '}
                        <strong className="font-mono text-[#141519]">
                          {formatSignedMinutes(minutePreview.nextBankDelta)}
                        </strong>
                      </span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#1E4610] shrink-0" />
                      <span>
                        Financeiro:{' '}
                        {account?.billingMode === 'pacote' && account.packageRemainingCredits > 0
                          ? `debita 1 crédito do pacote (${account.packageRemainingCredits} → ${account.packageRemainingCredits - 1})`
                          : `lança R$ ${(account?.sessionPrice ?? 240).toFixed(2).replace('.', ',')} em Contas a Receber`}
                      </span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#1E4610] shrink-0" />
                      <span>
                        Produtividade & Atividades: recalcula indicadores e arquiva{' '}
                        {completedOpenTasksCount} atividade(s) concluída(s)
                      </span>
                    </li>
                  </ul>

                  <button
                    type="button"
                    onClick={onFinishSession}
                    className="w-full py-3 px-4 rounded-full bg-[#141519] text-white text-xs font-semibold hover:bg-[#2a2c34] transition-colors inline-flex items-center justify-center gap-2"
                  >
                    <SquareCheckBig className="w-4 h-4 text-[#C5F88E]" />
                    <span>Encerrar Sessão e Atualizar Ecossistema</span>
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="space-y-4">
              <div className="space-y-2">
                <label
                  htmlFor="patient-session-notes-panel"
                  className="flex items-center justify-between text-xs font-semibold text-[#141519]"
                >
                  <span>Minhas Anotações da Sessão</span>
                  <span className="text-[11px] font-normal text-[#646874]">
                    Salvo na sua jornada
                  </span>
                </label>
                <textarea
                  id="patient-session-notes-panel"
                  rows={5}
                  disabled={isClosed}
                  value={patientNotes}
                  onChange={(e) => onChangePatientNotes(e.target.value)}
                  placeholder="Anote aqui pontos importantes que você quer lembrar depois da consulta..."
                  className="w-full rounded-2xl bg-[#F7F7FA] px-4 py-3 text-sm text-[#141519] leading-relaxed focus:outline-none focus:bg-white focus:ring-1 focus:ring-[#141519] disabled:opacity-75"
                />
              </div>

              <div className="pt-3 border-t border-[#F0F1F6] space-y-2.5">
                <h3 className="font-display font-bold text-xs uppercase tracking-wide text-[#646874]">
                  Atividades da Semana na Trilha
                </h3>
                {patientTasks.filter((t) => !t.archived).length === 0 ? (
                  <p className="text-xs text-[#646874]">
                    Nenhuma atividade pendente no momento.
                  </p>
                ) : (
                  <div className="divide-y divide-[#F0F1F6]">
                    {patientTasks
                      .filter((t) => !t.archived)
                      .slice(0, 3)
                      .map((task) => (
                        <div
                          key={task.id}
                          className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="font-display font-semibold text-xs text-[#141519] truncate">
                              {task.title}
                            </p>
                            <p className="text-[11px] text-[#646874]">
                              {task.status === 'concluida' ? 'Concluída' : task.dueLabel}
                            </p>
                          </div>
                          {onOpenPatientTask && task.status !== 'concluida' && (
                            <button
                              type="button"
                              onClick={() => onOpenPatientTask(task.id)}
                              className="px-3 py-1 rounded-full bg-[#141519] text-white text-[11px] font-medium shrink-0"
                            >
                              Abrir
                            </button>
                          )}
                        </div>
                      ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'material' && isProfessional && (
        <div className="p-4">
          <Suspense fallback={<ChunkLoadingFallback label="Carregando material clínico..." compact />}>
            <ClinicalEngagementPanel
              patientId={session.patientId}
              patientName={session.patientName}
              vaultItems={vaultItems}
              compactForSession
            />
          </Suspense>
        </div>
      )}

      {activeTab === 'recados' && (
        <div className="p-3 space-y-2">
          <p className="px-2 text-[11px] text-[#646874]">
            Apenas para recados rápidos pré/pós-sessão. Sessões oficiais não são realizadas por chat.
          </p>
          <Suspense fallback={<ChunkLoadingFallback label="Carregando recados..." compact />}>
            <SessionSmartChatRecados
              patientId={session.patientId}
              patientName={session.patientName}
            />
          </Suspense>
        </div>
      )}
    </section>
  );
});
