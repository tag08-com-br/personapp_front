import React, { Suspense, lazy, useCallback, useMemo, useState } from 'react';
import {
  HeartHandshake,
  Home,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Video,
  Wallet,
} from 'lucide-react';
import { useAnamnesis } from '@/src/features/anamnesis/hooks/useAnamnesis';
import { Avatar, ChunkLoadingFallback, FeedbackBanner } from '@/src/shared/ui';
import { usePersonapp } from '@/src/app/PersonappContext';
import { calculateNonPunitiveProgress } from '@/packages/core/src/index';
import { usePatientTrail } from '../hooks/usePatientTrail';
import { PatientNotificationBell } from './PatientNotificationBell';

// Lazy-loaded patient-only modules — zero Professional bundles imported here
const PatientGamificationView = lazy(() =>
  import('./PatientGamificationView').then((m) => ({
    default: m.PatientGamificationView,
  })),
);
const PatientActivitiesPanel = lazy(() =>
  import('./PatientActivitiesPanel').then((m) => ({
    default: m.PatientActivitiesPanel,
  })),
);
const PatientHealthWalletView = lazy(() =>
  import('@/src/features/financial-accounting/fiscal-vault/components/PatientHealthWalletView').then(
    (m) => ({ default: m.PatientHealthWalletView }),
  ),
);
const PatientPrivacyPanel = lazy(() =>
  import('./PatientPrivacyPanel').then((m) => ({
    default: m.PatientPrivacyPanel,
  })),
);
const ProfessionalDiscoveryView = lazy(() =>
  import('@/src/features/scheduling/components/ProfessionalDiscoveryView').then((m) => ({
    default: m.ProfessionalDiscoveryView,
  })),
);
const AnamnesisExecutionModal = lazy(() =>
  import('@/src/features/anamnesis/components/AnamnesisExecutionModal').then((m) => ({
    default: m.AnamnesisExecutionModal,
  })),
);
const EthicalSosModal = lazy(() =>
  import('./EthicalSosModal').then((m) => ({
    default: m.EthicalSosModal,
  })),
);
const MessagesHubView = lazy(() =>
  import('@/src/features/smart-chat/components/MessagesHubView').then((m) => ({
    default: m.MessagesHubView,
  })),
);

export function PatientWorkspace() {
  const {
    simulatedOffline,
    setSimulatedOffline,
    completeInteractiveActivity,
    syncOfflineQueue,
    confirmPatientSessionCheckout,
    activeAnamnesisModal,
    openPatientDiary,
    saveReflectionToDiaryNote,
  } = usePersonapp();

  const [sosModalOpen, setSosModalOpen] = useState(false);

  const {
    state,
    patientTab,
    setPatientTab,
    setActiveTaskId,
    setWorkspace,
    activeLinkedProfessionals,
    activeProfessional,
    selectPatientProfessional,
    visibleTasks,
    adherence,
    todayMood,
    selectedTask,
    nextRecommendedTask,
    selectedDayIndex,
    setSelectedDayIndex,
    feedbackNotice,
    setFeedbackNotice,
    showToast,
    openTaskExecution,
    handleLogMood,
    requestProfessionalLink,
    togglePrivacyPermission,
    revokeProfessionalLink,
  } = usePatientTrail();

  const patientVaultItems = useMemo(
    () => state.insightsVault.filter((v) => v.patientId === state.patient.id),
    [state.insightsVault, state.patient.id],
  );

  const nonPunitive = useMemo(
    () =>
      calculateNonPunitiveProgress({
        vaultItems: patientVaultItems,
        tasks: visibleTasks,
        weeklyGoalDays: 5,
      }),
    [patientVaultItems, visibleTasks],
  );

  const {
    pendingRequests,
    notifications,
    unreadNotificationsCount,
    openAnamnesisModal,
    markPatientNotificationRead,
  } = useAnamnesis();

  const pendingCheckoutSessions = useMemo(
    () =>
      state.clinicalSessions.filter(
        (s) =>
          s.patientId === state.patient.id &&
          s.status === 'concluida' &&
          !s.proof.patientCheckoutConfirmed,
      ),
    [state.clinicalSessions, state.patient.id],
  );

  const handleConfirmCheckout = useCallback(
    (sessionId: string) => {
      confirmPatientSessionCheckout(sessionId);
      showToast('Sessão confirmada! Comprovação digital salva com segurança.');
    },
    [confirmPatientSessionCheckout, showToast],
  );

  const handleOpenCustomAnamnesis = useCallback(
    (request: (typeof pendingRequests)[number]) => {
      openAnamnesisModal({ mode: 'custom', request });
    },
    [openAnamnesisModal],
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-24 md:pb-10">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
        <div className="flex items-center gap-3.5">
          <Avatar src={state.patient.avatarUrl} name={state.patient.name} sizeClass="w-12 h-12" />
          <div>
            <p className="text-xs text-[#646874]">
              Bem-vinda de volta · {state.patient.nextSessionLabel}
            </p>
            <h1 className="text-xl sm:text-2xl font-display font-bold text-[#141519] tracking-tight">
              Olá, {state.patient.name}! Como você está hoje?
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between md:justify-end gap-2.5 relative">
          <button
            type="button"
            onClick={() => setSosModalOpen(true)}
            data-testid="sos-support-trigger"
            className="px-3.5 py-2 rounded-full border border-[#C7B8FF] bg-[#EFECFF] text-[#2D205F] hover:bg-[#DCD2FF] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap min-h-[40px]"
          >
            <HeartHandshake className="w-4 h-4 shrink-0" />
            <span>Preciso de apoio agora</span>
          </button>

          <button
            type="button"
            onClick={() => setPatientTab('privacidade')}
            className={`px-3.5 py-2 rounded-full border text-xs font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap min-h-[40px] ${
              patientTab === 'privacidade' || patientTab === 'profissionais'
                ? 'bg-[#141519] text-white border-[#141519]'
                : 'bg-white border-[#E6E8EF] text-[#646874] hover:border-[#141519] hover:text-[#141519]'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Privacidade &amp; Vínculos</span>
          </button>

          <PatientNotificationBell
            notifications={notifications}
            unreadCount={unreadNotificationsCount}
            pendingRequests={pendingRequests}
            pendingCheckoutSessions={pendingCheckoutSessions}
            onMarkNotificationRead={markPatientNotificationRead}
            onOpenCustomAnamnesis={handleOpenCustomAnamnesis}
            onConfirmSessionCheckout={handleConfirmCheckout}
          />
        </div>
      </div>

      {/* Clean Multi-Link Specialist Switcher (when >1 active professional link) */}
      {activeLinkedProfessionals.length > 1 &&
        (patientTab === 'trilha' || patientTab === 'atividades') && (
          <div
            data-testid="patient-pro-switcher"
            className="mb-6 flex flex-wrap items-center justify-between gap-3"
          >
            <div
              role="tablist"
              aria-label="Alternar plano entre profissionais vinculados"
              className="inline-flex flex-wrap items-center gap-1 p-1 bg-white border border-[#E6E8EF] rounded-full"
            >
              {activeLinkedProfessionals.map((pro) => {
                const isSelected = pro.id === activeProfessional.id;
                return (
                  <button
                    key={pro.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    data-testid={`switch-pro-${pro.id}`}
                    onClick={() => {
                      selectPatientProfessional(pro.id);
                      showToast(`Plano alternado para ${pro.name} (${pro.role}).`);
                    }}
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
              Planos e atividades isolados por especialista
            </span>
          </div>
        )}

      <FeedbackBanner message={feedbackNotice} onClose={() => setFeedbackNotice(null)} />

      {/* Bilateral Check-out 1-Click Prompt for completed sessions */}
      {pendingCheckoutSessions.length > 0 && (
        <section
          aria-label="Confirmação bilateral de sessão concluída"
          className="mb-6 rounded-3xl bg-[#F8FDF2] border border-[#CDEEA5] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#1E4610]">
              Comprovação Bilateral · 1 Clique
            </p>
            <p className="font-display font-bold text-sm text-[#141519]">
              Sessão de{' '}
              {pendingCheckoutSessions[0].actualDurationMinutes ??
                pendingCheckoutSessions[0].contractedMinutes}{' '}
              min concluída com {pendingCheckoutSessions[0].professionalName}
            </p>
            <p className="text-xs text-[#4B4F5C]">
              Confirme o recebimento do atendimento para registrar sua assinatura digital na Linha do Tempo.
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleConfirmCheckout(pendingCheckoutSessions[0].id)}
            className="px-5 py-2.5 rounded-full bg-[#141519] text-white text-xs font-semibold hover:bg-[#2a2c34] transition-colors whitespace-nowrap shrink-0"
          >
            Confirmar Sessão (1 Clique)
          </button>
        </section>
      )}

      <Suspense fallback={<ChunkLoadingFallback label="Carregando módulo do paciente..." />}>
        {patientTab === 'trilha' && (
          <PatientGamificationView
            patient={state.patient}
            tasks={visibleTasks}
            moodHistory={state.moodHistory}
            links={state.links}
            chatCount={
              state.smartChatThreads.find((t) => t.patientId === state.patient.id)?.messages
                .length ?? state.chatMessages.length
            }
            adherence={adherence}
            todayMood={todayMood}
            activeTask={nextRecommendedTask}
            selectedDayIndex={selectedDayIndex}
            nonPunitiveEncouragement={nonPunitive.encouragementMessage}
            activeProfessionalName={activeProfessional.name}
            activeProfessionalRole={activeProfessional.role}
            onSelectDay={setSelectedDayIndex}
            onLogMood={handleLogMood}
            onOpenTask={openTaskExecution}
            onOpenAllActivities={() => {
              setActiveTaskId(null);
              setPatientTab('atividades');
            }}
            onOpenDiary={openPatientDiary}
            onOpenSession={() => setWorkspace('atendimento')}
            onOpenMessages={() => setPatientTab('mensagens')}
          />
        )}

        {patientTab === 'atividades' && (
          <PatientActivitiesPanel
            tasks={visibleTasks}
            selectedTask={selectedTask}
            patientStreakDays={state.patient.streakDays}
            patientTotalXp={state.patient.totalXp}
            activeProfessionalName={activeProfessional.name}
            activeProfessionalRole={activeProfessional.role}
            vaultItems={patientVaultItems}
            offlineQueue={state.offlineQueue}
            simulatedOffline={simulatedOffline}
            onToggleSimulatedOffline={setSimulatedOffline}
            onSelectTask={setActiveTaskId}
            onSubmitInteractiveActivity={(payload) => {
              const res = completeInteractiveActivity(payload);
              if (res.mode === 'queued') {
                showToast('Salvo no modo offline! Será sincronizado assim que houver rede.');
              } else {
                showToast('Atividade concluída e sincronizada com o prontuário!');
              }
              return res;
            }}
            onSaveReflectionToDiary={(payload) => {
              saveReflectionToDiaryNote(payload);
              showToast('Reflexão salva com privacidade no seu Diário Confidente!');
            }}
            onSyncOffline={() => {
              const synced = syncOfflineQueue();
              if (synced > 0) {
                showToast(`${synced} atividade(s) offline sincronizada(s) com sucesso!`);
              }
            }}
            onNotify={showToast}
          />
        )}

        {patientTab === 'mensagens' && (
          <MessagesHubView role="paciente" onNotify={showToast} />
        )}

        {patientTab === 'carteira' && <PatientHealthWalletView onNotify={showToast} />}

        {(patientTab === 'privacidade' || patientTab === 'profissionais') && (
          <div className="space-y-6">
            <div className="flex items-center gap-1 p-1 bg-white border border-[#E6E8EF] rounded-full w-fit">
              <button
                type="button"
                onClick={() => setPatientTab('privacidade')}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                  patientTab === 'privacidade'
                    ? 'bg-[#141519] text-white'
                    : 'text-[#646874] hover:text-[#141519]'
                }`}
              >
                Privacidade & Vínculos
              </button>
              <button
                type="button"
                onClick={() => setPatientTab('profissionais')}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                  patientTab === 'profissionais'
                    ? 'bg-[#141519] text-white'
                    : 'text-[#646874] hover:text-[#141519]'
                }`}
              >
                Encontrar Especialistas
              </button>
            </div>

            {patientTab === 'privacidade' ? (
              <PatientPrivacyPanel
                patient={state.patient}
                links={state.links}
                professionals={state.professionals}
                auditLogs={state.privacyAuditLog.filter((a) => a.patientId === state.patient.id)}
                onReactivateLink={(proId) => requestProfessionalLink(proId)}
                onRevokeLink={revokeProfessionalLink}
                onTogglePermission={togglePrivacyPermission}
                onNotify={showToast}
              />
            ) : (
              <ProfessionalDiscoveryView onNotify={showToast} />
            )}
          </div>
        )}
      </Suspense>

      <nav
        aria-label="Navegação inferior do paciente"
        className="md:hidden fixed bottom-3 left-4 right-4 z-40 bg-[#141519] text-white rounded-full px-2 py-1.5 shadow-xl grid grid-cols-5 items-center h-14"
      >
        {(
          [
            { id: 'trilha', label: 'Trilha', icon: Home },
            { id: 'atividades', label: 'Atividades', icon: Sparkles },
            { id: 'atendimento', label: 'Sessões', icon: Video },
            { id: 'mensagens', label: 'Mensagens', icon: MessageSquare },
            { id: 'carteira', label: 'Carteira', icon: Wallet },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = item.id !== 'atendimento' && patientTab === item.id;
          const showWalletDot =
            item.id === 'carteira' && !active && (state.walletUnreadUpdatesCount ?? 0) > 0;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                if (item.id === 'atendimento') {
                  setWorkspace('atendimento');
                } else {
                  setPatientTab(item.id);
                  setWorkspace('paciente');
                }
              }}
              aria-label={showWalletDot ? 'Carteira (novas atualizações)' : item.label}
              className={`relative h-11 rounded-full flex items-center justify-center gap-1.5 transition-colors ${
                active ? 'bg-white text-[#141519] font-medium' : 'text-white/75'
              }`}
            >
              <span className="relative inline-flex">
                <Icon className="w-4 h-4 shrink-0" />
                {showWalletDot && (
                  <span
                    aria-hidden="true"
                    className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-[#C5F88E] ring-2 ring-[#141519]"
                  />
                )}
              </span>
              {active && <span className="text-[11px] whitespace-nowrap">{item.label}</span>}
            </button>
          );
        })}
      </nav>

      {activeAnamnesisModal && (
        <Suspense fallback={null}>
          <AnamnesisExecutionModal onCompletedNotice={showToast} />
        </Suspense>
      )}

      {sosModalOpen && (
        <Suspense fallback={null}>
          <EthicalSosModal
            open={sosModalOpen}
            onClose={() => setSosModalOpen(false)}
            onNotify={showToast}
          />
        </Suspense>
      )}
    </div>
  );
}
