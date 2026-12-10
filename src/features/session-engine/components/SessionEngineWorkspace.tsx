import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Building2,
  CalendarClock,
  ChevronLeft,
  FolderOpen,
  PhoneCall,
  Video,
} from 'lucide-react';
import { usePersonapp } from '@/src/app/PersonappContext';
import {
  evaluateFinancialGatekeeper,
  formatSignedMinutes,
  getSessionModalityLabel,
  getSessionStatusLabel,
} from '@/packages/core/src/index';
import { ChunkLoadingFallback } from '@/src/shared/ui';
import { SessionAgendaCalendarView } from './SessionAgendaCalendarView';
import { SessionTopStatusBar } from './SessionTopStatusBar';
import { FinancialGatekeeperBanner } from './FinancialGatekeeperBanner';
import { ClinicalSessionNotesPanel } from './ClinicalSessionNotesPanel';
import { BilateralCheckoutCard } from './BilateralCheckoutCard';

// Lazy-load session stage modes & activity builder modal on demand
const OnlineSessionStage = lazy(() =>
  import('./OnlineSessionStage').then((m) => ({ default: m.OnlineSessionStage })),
);
const PresencialNotebookStage = lazy(() =>
  import('./PresencialNotebookStage').then((m) => ({
    default: m.PresencialNotebookStage,
  })),
);
const ActivityBuilderModal = lazy(() =>
  import('@/src/features/therapeutic-activities/components/ActivityBuilder').then((m) => ({
    default: m.ActivityBuilderModal,
  })),
);

export function SessionEngineWorkspace() {
  const {
    state,
    activeRole,
    activeSessionId,
    setActiveSessionId,
    sessionViewMode,
    setSessionViewMode,
    setWorkspace,
    setPatientTab,
    setActiveTaskId,
    selectedPatientProfessionalId,
    setSelectedPatientProfessionalId,
    setProfessionalTab,
    setFinancialSubTab,
    openPatientDetail,
    updateSessionPolicy,
    setSessionModality,
    confirmSessionSlot,
    startClinicalSession,
    updateSessionDraftNotes,
    finishClinicalSession,
    markSessionNoShow,
    confirmPatientSessionCheckout,
    settlePatientOverdueDebt,
    assignNewTask,
  } = usePersonapp();

  const isProfessional = activeRole === 'profissional';

  const activeLinkedProfessionals = useMemo(() => {
    const activeIds = new Set(
      state.links.filter((l) => l.status === 'ativo').map((l) => l.professionalId),
    );
    return state.professionals.filter((p) => activeIds.has(p.id));
  }, [state.links, state.professionals]);

  const activePatientPro = useMemo(
    () =>
      activeLinkedProfessionals.find((p) => p.id === selectedPatientProfessionalId) ??
      activeLinkedProfessionals[0],
    [activeLinkedProfessionals, selectedPatientProfessionalId],
  );

  const visibleSessions = useMemo(() => {
    if (isProfessional) return state.clinicalSessions;
    const mySessions = state.clinicalSessions.filter((s) => s.patientId === state.patient.id);
    if (!activePatientPro) return mySessions;
    return mySessions.filter((s) => s.professionalId === activePatientPro.id);
  }, [isProfessional, state.clinicalSessions, state.patient.id, activePatientPro]);

  const selectedSession = useMemo(
    () =>
      visibleSessions.find((s) => s.id === activeSessionId) ??
      visibleSessions[0] ??
      state.clinicalSessions[0],
    [visibleSessions, activeSessionId, state.clinicalSessions],
  );

  const account = useMemo(
    () => state.patientSessionAccounts.find((a) => a.patientId === selectedSession.patientId),
    [state.patientSessionAccounts, selectedSession.patientId],
  );

  const gatekeeper = useMemo(
    () =>
      evaluateFinancialGatekeeper({
        account,
        financials: state.financials,
        policy: state.sessionPolicy.financialGatePolicy,
      }),
    [account, state.financials, state.sessionPolicy.financialGatePolicy],
  );

  // Ref shared with isolated SessionTimer so 1-second ticks NEVER trigger re-renders here
  const elapsedSecondsRef = useRef<number>(
    (selectedSession.actualDurationMinutes ?? selectedSession.contractedMinutes) * 60,
  );
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);
  const [builderOpen, setBuilderOpen] = useState(false);

  useEffect(() => {
    setFeedbackBanner(null);
  }, [selectedSession.id]);

  const patientTasks = useMemo(
    () =>
      selectedSession.patientId === state.patient.id
        ? state.tasks
        : state.secondaryTasks.filter((t) => t.patientId === selectedSession.patientId),
    [selectedSession.patientId, state.patient.id, state.tasks, state.secondaryTasks],
  );

  const timelineEntry = useMemo(
    () => state.clinicalTimeline.find((e) => e.sessionId === selectedSession.id),
    [state.clinicalTimeline, selectedSession.id],
  );

  const financialStatusText = useMemo(
    () =>
      gatekeeper.overdueAmount > 0
        ? `Pendência R$ ${gatekeeper.overdueAmount.toFixed(2).replace('.', ',')}`
        : account?.billingMode === 'pacote'
          ? `Pacote · ${account.packageRemainingCredits}/${account.packageTotalCredits} créditos`
          : 'Avulsa · Regular',
    [gatekeeper.overdueAmount, account],
  );

  const handleOpenSessionFromAgenda = useCallback(
    (sessionId: string) => {
      setActiveSessionId(sessionId);
      setSessionViewMode('room');
    },
    [setActiveSessionId, setSessionViewMode],
  );

  const handleBackToAgenda = useCallback(() => {
    setSessionViewMode('agenda');
  }, [setSessionViewMode]);

  const handleStartSession = useCallback(
    (overrideReason?: string) => {
      const res = startClinicalSession(selectedSession.id, overrideReason);
      if (!res.ok && res.reason) {
        setFeedbackBanner(res.reason);
        return;
      }
      elapsedSecondsRef.current = selectedSession.contractedMinutes * 60;
      setFeedbackBanner(
        overrideReason
          ? 'Sessão iniciada com liberação manual registrada na auditoria.'
          : 'Sessão oficial iniciada · Cronômetro e registro de presença ativos.',
      );
    },
    [selectedSession.id, selectedSession.contractedMinutes, startClinicalSession],
  );

  const handleSelectDurationPreset = useCallback(
    (minutes: number) => {
      elapsedSecondsRef.current = minutes * 60;
      updateSessionDraftNotes(selectedSession.id, { actualDurationMinutes: minutes });
    },
    [selectedSession.id, updateSessionDraftNotes],
  );

  const handleFinishSession = useCallback(() => {
    const actualMins = Math.max(1, Math.round(elapsedSecondsRef.current / 60));
    const res = finishClinicalSession(selectedSession.id, {
      actualDurationMinutes: actualMins,
      compensateMinuteBank: selectedSession.compensateMinuteBank,
      professionalPrivateNotes: selectedSession.professionalPrivateNotes,
      patientSessionNotes: selectedSession.patientSessionNotes,
      sharedNotebookHighlights: selectedSession.sharedNotebookHighlights,
    });
    if (!res.applied) {
      setFeedbackBanner(res.reason ?? 'Não foi possível encerrar a sessão.');
      return;
    }
    const deltaLabel =
      typeof res.minuteDelta === 'number'
        ? `Banco de Minutos ${formatSignedMinutes(res.minuteBankBalance ?? 0)} (${formatSignedMinutes(res.minuteDelta)} nesta sessão)`
        : 'Banco de Minutos atualizado';
    setFeedbackBanner(
      `Sessão concluída (${actualMins} min) · ${deltaLabel} · ${res.billingSummary ?? 'Financeiro atualizado'} · Fila Fiscal e Carteira do Paciente sincronizadas.`,
    );
  }, [selectedSession, finishClinicalSession]);

  const handleMarkNoShow = useCallback(() => {
    const res = markSessionNoShow(selectedSession.id);
    if (res.applied) {
      setFeedbackBanner(
        `Falta registrada conforme Termo de Ciência · ${res.billingSummary ?? ''} · Prontuário, Fluxo de Caixa e KPI de Ocupação atualizados.`,
      );
    }
  }, [selectedSession.id, markSessionNoShow]);

  const openTaskAsPatient = useCallback(
    (taskId: string) => {
      setActiveTaskId(taskId);
      setPatientTab('atividades');
      setWorkspace('paciente');
    },
    [setActiveTaskId, setPatientTab, setWorkspace],
  );

  // LEVEL 1: Agenda estilo Google Calendar (Dia / Semana + Filtro B3-A)
  if (sessionViewMode === 'agenda') {
    return (
      <div className="space-y-4">
        {isProfessional && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 -mb-2">
            <button
              type="button"
              onClick={() => setWorkspace('profissional')}
              data-testid="back-to-pro-workspace-btn"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white border border-[#E6E8EF] hover:border-[#141519] text-xs font-semibold text-[#141519] transition-colors whitespace-nowrap"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Voltar ao Espaço Profissional</span>
            </button>
          </div>
        )}

        {!isProfessional && activeLinkedProfessionals.length > 1 && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 flex flex-wrap items-center justify-between gap-3">
            <div
              role="tablist"
              aria-label="Filtrar agenda por profissional vinculado"
              className="inline-flex flex-wrap items-center gap-1 p-1 bg-white border border-[#E6E8EF] rounded-full"
            >
              {activeLinkedProfessionals.map((pro) => {
                const isSelected = pro.id === activePatientPro?.id;
                return (
                  <button
                    key={pro.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setSelectedPatientProfessionalId(pro.id)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${
                      isSelected
                        ? 'bg-[#141519] text-white'
                        : 'text-[#646874] hover:text-[#141519]'
                    }`}
                  >
                    <span>{pro.name}</span>
                    <span
                      className={`text-[10px] font-medium ${
                        isSelected ? 'text-[#D6F9A7]' : 'text-[#646874]'
                      }`}
                    >
                      · {pro.role}
                    </span>
                  </button>
                );
              })}
            </div>
            <span className="text-[11px] text-[#646874]">
              Sessões separadas por profissional vinculado
            </span>
          </div>
        )}

        <SessionAgendaCalendarView
          isProfessional={isProfessional}
          sessions={visibleSessions}
          accounts={state.patientSessionAccounts}
          onOpenSession={handleOpenSessionFromAgenda}
          onOpenPatientRecord={isProfessional ? openPatientDetail : undefined}
        />
      </div>
    );
  }

  // LEVEL 2: Sala Polimórfica adaptada à modalidade (Vídeo / Áudio / Presencial)
  const remoteName = isProfessional
    ? selectedSession.patientName
    : selectedSession.professionalName;
  const remoteAvatar = isProfessional
    ? selectedSession.patientAvatarUrl
    : '/src/assets/images/avatar_psychologist_camila_1796389609708.jpg';

  const selfName = isProfessional
    ? `Você (${state.activeProfessionalName})`
    : `Você (${state.patient.name})`;
  const selfAvatar = isProfessional
    ? '/src/assets/images/avatar_psychologist_camila_1796389609708.jpg'
    : state.patient.avatarUrl;

  const ModalityIcon =
    selectedSession.modality === 'presencial'
      ? Building2
      : selectedSession.modality === 'online_audio'
        ? PhoneCall
        : Video;

  return (
    <div
      data-testid="session-engine-workspace"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 md:pb-10 space-y-5"
    >
      {/* Level 2 Back Navigation Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={handleBackToAgenda}
            data-testid="back-to-agenda-btn"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white border border-[#E6E8EF] hover:border-[#141519] text-xs font-semibold text-[#141519] transition-colors whitespace-nowrap shrink-0"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>Voltar para Agenda</span>
          </button>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display font-bold text-lg sm:text-xl text-[#141519] truncate">
                {isProfessional ? selectedSession.patientName : selectedSession.professionalName}
              </h1>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#5B3FD6]">
                <ModalityIcon className="w-3.5 h-3.5" />
                <span>{getSessionModalityLabel(selectedSession.modality)}</span>
              </span>
            </div>
            <p className="text-xs text-[#646874] truncate">
              {selectedSession.dateLabel} às {selectedSession.timeLabel} · {selectedSession.focus}
            </p>
          </div>
        </div>

        {isProfessional && (
          <button
            type="button"
            onClick={() => openPatientDetail(selectedSession.patientId)}
            className="px-4 py-2 rounded-full bg-white border border-[#E6E8EF] hover:border-[#141519] text-xs font-semibold text-[#141519] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap self-start sm:self-center shrink-0"
          >
            <FolderOpen className="w-3.5 h-3.5" />
            <span>Ficha 360° do Paciente</span>
          </button>
        )}
      </div>

      {feedbackBanner && (
        <div
          role="status"
          className="rounded-2xl bg-[#141519] text-white px-4 py-3 text-xs flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2">
            <CalendarClock className="w-4 h-4 text-[#C5F88E] shrink-0" />
            <span>{feedbackBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedbackBanner(null)}
            className="text-white/70 hover:text-white text-[11px] shrink-0"
          >
            Fechar
          </button>
        </div>
      )}

      {/* ZONE 1 (TOP): Isolated Official Timer, Minute Bank, State Machine & Modality */}
      <SessionTopStatusBar
        session={selectedSession}
        account={account}
        isProfessional={isProfessional}
        elapsedSecondsRef={elapsedSecondsRef}
        onSelectDurationPreset={handleSelectDurationPreset}
        onChangeModality={(mod) => setSessionModality(selectedSession.id, mod)}
        onToggleCompensateBank={() =>
          updateSessionDraftNotes(selectedSession.id, {
            compensateMinuteBank: !selectedSession.compensateMinuteBank,
          })
        }
        financialStatusText={financialStatusText}
        financialHasIssue={gatekeeper.overdueAmount > 0}
      />

      {/* PILLAR 1: Pre-Session Gatekeeper & No-Show Policy */}
      <FinancialGatekeeperBanner
        session={selectedSession}
        policy={state.sessionPolicy}
        gatekeeper={gatekeeper}
        isProfessional={isProfessional}
        onUpdatePolicy={(nextPolicy) =>
          updateSessionPolicy({ financialGatePolicy: nextPolicy })
        }
        onConfirmSlot={() => confirmSessionSlot(selectedSession.id)}
        onStartSession={handleStartSession}
        onMarkNoShow={handleMarkNoShow}
        onSettleOverdue={() => {
          settlePatientOverdueDebt(selectedSession.patientId);
          setFeedbackBanner(
            `Pendência financeira de ${selectedSession.patientName} regularizada. Sala liberada para iniciar!`,
          );
        }}
      />

      {/* PILLAR 3 & 4: Post-Session Domino Summary, Bilateral Check-out & Next Week Missions */}
      <BilateralCheckoutCard
        session={selectedSession}
        account={account}
        timelineEntry={timelineEntry}
        isProfessional={isProfessional}
        onConfirmPatientCheckout={() => {
          confirmPatientSessionCheckout(selectedSession.id);
          setFeedbackBanner(
            `Check-out bilateral confirmado para ${selectedSession.patientName} (${getSessionStatusLabel(selectedSession.status)}).`,
          );
        }}
        onOpenNextWeekBuilder={() => setBuilderOpen(true)}
        onViewClinicalTimeline={() => openPatientDetail(selectedSession.patientId)}
        onViewBilling={() => {
          setFinancialSubTab('fluxo');
          setProfessionalTab('financeiro');
          setWorkspace('profissional');
        }}
        onViewFiscalCentral={() => {
          setFinancialSubTab('fiscal');
          setProfessionalTab('financeiro');
          setWorkspace('profissional');
        }}
      />

      {/* POLYMORPHIC ROOM GRID: Physically adapts to Vídeo / Áudio / Presencial */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-7">
          <Suspense fallback={<ChunkLoadingFallback label="Preparando sala de atendimento..." compact />}>
            {selectedSession.modality === 'presencial' ? (
              <PresencialNotebookStage
                session={selectedSession}
                isProfessional={isProfessional}
                patientTasks={patientTasks}
                sharedHighlights={selectedSession.sharedNotebookHighlights ?? ''}
                patientNotes={selectedSession.patientSessionNotes}
                onChangeSharedHighlights={(val) =>
                  updateSessionDraftNotes(selectedSession.id, {
                    sharedNotebookHighlights: val,
                  })
                }
                onChangePatientNotes={(val) =>
                  updateSessionDraftNotes(selectedSession.id, {
                    patientSessionNotes: val,
                  })
                }
              />
            ) : (
              <OnlineSessionStage
                session={selectedSession}
                isProfessional={isProfessional}
                remoteName={remoteName}
                remoteAvatar={remoteAvatar}
                selfName={selfName}
                selfAvatar={selfAvatar}
              />
            )}
          </Suspense>
        </div>

        <div className="xl:col-span-5">
          <ClinicalSessionNotesPanel
            session={selectedSession}
            account={account}
            isProfessional={isProfessional}
            elapsedMinutes={selectedSession.actualDurationMinutes ?? selectedSession.contractedMinutes}
            professionalNotes={selectedSession.professionalPrivateNotes}
            patientNotes={selectedSession.patientSessionNotes}
            onChangeProfessionalNotes={(val) =>
              updateSessionDraftNotes(selectedSession.id, {
                professionalPrivateNotes: val,
              })
            }
            onChangePatientNotes={(val) =>
              updateSessionDraftNotes(selectedSession.id, {
                patientSessionNotes: val,
              })
            }
            onFinishSession={handleFinishSession}
            vaultItems={state.insightsVault}
            patientTasks={patientTasks}
            onOpenPatientTask={!isProfessional ? openTaskAsPatient : undefined}
          />
        </div>
      </div>

      {/* Lazy-loaded Next Week Therapeutic Missions Modal */}
      {builderOpen && (
        <Suspense fallback={null}>
          <ActivityBuilderModal
            open={builderOpen}
            patientName={selectedSession.patientName}
            onClose={() => setBuilderOpen(false)}
            onPrescribe={(payload) => {
              assignNewTask({
                patientId: selectedSession.patientId,
                ...payload,
              });
              setBuilderOpen(false);
              setFeedbackBanner(
                `Nova missão "${payload.title}" disparada para a trilha da próxima semana de ${selectedSession.patientName}!`,
              );
            }}
          />
        </Suspense>
      )}
    </div>
  );
}
