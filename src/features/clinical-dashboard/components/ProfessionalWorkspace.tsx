import React, { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  CreditCard,
  LayoutDashboard,
  MessageSquare,
  Plus,
  ShieldCheck,
  UserCheck,
  Video,
} from 'lucide-react';
import { usePersonappData } from '@/src/app/PersonappContext';
import {
  useNavigationActions,
  type FinancialSubTab,
} from '@/src/app/NavigationContext';
import {
  computeProfessionalEngagementInsights,
  computeProfessionalHorizonPulse,
  filterThreadsForRole,
  getProfessionalCredentialStatusInfo,
  getSharedDiaryNotesForProfessional,
} from '@/packages/core/src/index';
import { Avatar, ChunkLoadingFallback, FeedbackBanner } from '@/src/shared/ui';
import { useClinicalRecord } from '../hooks/useClinicalRecord';

// Strict on-demand lazy loading for Professional modules — never loaded in Patient view
const ProfessionalDashboardView = lazy(() =>
  import('./ProfessionalDashboardView').then((m) => ({
    default: m.ProfessionalDashboardView,
  })),
);
const ClinicalRecordView = lazy(() =>
  import('./ClinicalRecordView').then((m) => ({
    default: m.ClinicalRecordView,
  })),
);
const ProfessionalFinancialSuite = lazy(() =>
  import('@/src/features/financial-accounting/components/ProfessionalFinancialSuite').then(
    (m) => ({ default: m.ProfessionalFinancialSuite }),
  ),
);
const ActivityBuilderModal = lazy(() =>
  import('@/src/features/therapeutic-activities/components/ActivityBuilder').then((m) => ({
    default: m.ActivityBuilderModal,
  })),
);
const ProfessionalAnamnesisBuilderModal = lazy(() =>
  import('@/src/features/anamnesis/components/ProfessionalAnamnesisBuilderModal').then((m) => ({
    default: m.ProfessionalAnamnesisBuilderModal,
  })),
);
const MessagesHubView = lazy(() =>
  import('@/src/features/smart-chat/components/MessagesHubView').then((m) => ({
    default: m.MessagesHubView,
  })),
);

export function ProfessionalWorkspace() {
  const {
    assignNewTask,
    recordClinicalRecordAccess,
    convertSharedDiaryNoteToPlanTask,
    dispatchStandardizedScale,
    recordClinicalScaleEntry,
    generateClinicalDocument,
  } = usePersonappData();
  const {
    openSessionRoom,
    setSessionViewMode,
    setFinancialSubTab,
    openFloatingChat,
  } = useNavigationActions();
  const {
    state,
    professionalTab,
    setProfessionalTab,
    clinicalViewMode,
    setClinicalViewMode,
    setWorkspace,
    selectedClinicalPatientId,
    openPatientRecord,
    markAlertRead,
    bundle,
    prescribeOpen,
    setPrescribeOpen,
    handleSaveNote,
    notice,
    setNotice,
    flashNotice,
  } = useClinicalRecord();

  const [anamnesisBuilderOpen, setAnamnesisBuilderOpen] = useState(false);
  const [prescribeOverridePatientId, setPrescribeOverridePatientId] = useState<string | null>(null);
  const [sidebarManualOverride, setSidebarManualOverride] = useState<boolean | null>(null);

  const isMessagesTab = professionalTab === 'mensagens';
  const isSidebarCompact =
    sidebarManualOverride !== null ? sidebarManualOverride : isMessagesTab;

  useEffect(() => {
    setSidebarManualOverride(null);
  }, [professionalTab]);

  const totalProUnreadMessages = useMemo(() => {
    const proThreads = filterThreadsForRole({
      threads: state.smartChatThreads,
      role: 'profissional',
      professionalId: 'pro-camila',
    });
    return proThreads.reduce((sum, t) => sum + Math.max(0, t.unreadByProfessional), 0);
  }, [state.smartChatThreads]);

  const prescribeTargetPatient = useMemo(() => {
    if (!prescribeOverridePatientId) return bundle.patient;
    return (
      state.rosterPatients.find((p) => p.id === prescribeOverridePatientId) ?? bundle.patient
    );
  }, [prescribeOverridePatientId, state.rosterPatients, bundle.patient]);

  const primaryInsights = useMemo(
    () => computeProfessionalEngagementInsights(state.insightsVault, state.patient.id),
    [state.insightsVault, state.patient.id],
  );

  const horizonPulse = useMemo(() => {
    const unreadAlertsCount = state.alerts.filter((a) => !a.read).length;
    const pendingSosCount = state.sosSignals.filter((s) => s.status === 'enviado').length;
    const pendingReschedulesCount = state.clinicalSessions.filter(
      (s) => s.pendingReschedule?.status === 'aguardando_aceite',
    ).length;
    const overdueFinancialsCount = state.financials.filter((f) => f.status === 'pendente').length;
    return computeProfessionalHorizonPulse({
      sessions: state.clinicalSessions,
      unreadAlertsCount,
      pendingSosCount,
      pendingReschedulesCount,
      overdueFinancialsCount,
    });
  }, [state.clinicalSessions, state.alerts, state.sosSignals, state.financials]);

  const openSessionEngine = useCallback(
    (sessionId?: string) => {
      openSessionRoom(sessionId);
    },
    [openSessionRoom],
  );

  const patientTodaySession = useMemo(
    () => state.clinicalSessions.find((s) => s.patientId === bundle.patient.id && s.slotId),
    [state.clinicalSessions, bundle.patient.id],
  );

  const handleOpenFinance = useCallback(
    (subTab: FinancialSubTab = 'fluxo') => {
      setFinancialSubTab(subTab);
      setProfessionalTab('financeiro');
    },
    [setFinancialSubTab, setProfessionalTab],
  );
  const handleOpenSessions = useCallback(() => {
    setSessionViewMode('agenda');
    setWorkspace('atendimento');
  }, [setSessionViewMode, setWorkspace]);
  const handleOpenPatientChat = useCallback(
    (patientId: string) => {
      openFloatingChat({ patientId, view: 'conversation' });
    },
    [openFloatingChat],
  );
  const handleOpenPrescribe = useCallback(() => {
    setPrescribeOverridePatientId(null);
    setPrescribeOpen(true);
  }, [setPrescribeOpen]);
  const handleOpenPrescribeForPatient = useCallback(
    (patientId: string) => {
      setPrescribeOverridePatientId(patientId);
      setPrescribeOpen(true);
    },
    [setPrescribeOpen],
  );
  const handleOpenAnamnesisBuilder = useCallback(() => setAnamnesisBuilderOpen(true), []);
  const handleOpenPatientLiveRoom = useCallback(
    () => openSessionEngine(patientTodaySession?.id),
    [openSessionEngine, patientTodaySession?.id],
  );

  const camilaLink = useMemo(
    () => state.links.find((l) => l.professionalId === 'pro-camila'),
    [state.links],
  );

  const sharedDiaryNotesForPatient = useMemo(
    () =>
      getSharedDiaryNotesForProfessional({
        notes: state.diaryNotes,
        patientId: bundle.patient.id,
        professionalId: 'pro-camila',
        link: camilaLink,
      }),
    [state.diaryNotes, bundle.patient.id, camilaLink],
  );

  const handleConvertDiaryNote = useCallback(
    (noteId: string) => {
      const res = convertSharedDiaryNoteToPlanTask(noteId);
      if (res) {
        flashNotice(
          `Nota compartilhada transformada na atividade "${res.createdTitle}" na trilha de ${bundle.patient.name}.`,
        );
      }
    },
    [convertSharedDiaryNoteToPlanTask, flashNotice, bundle.patient.name],
  );

  const patientClinicalScales = useMemo(
    () => state.clinicalScales.filter((sc) => sc.patientId === bundle.patient.id),
    [state.clinicalScales, bundle.patient.id],
  );

  const handleDispatchScale = useCallback(
    (scaleKey: 'gad_checkin' | 'mood_energy_checkin') => {
      dispatchStandardizedScale({ patientId: bundle.patient.id, scaleKey });
      const label =
        scaleKey === 'mood_energy_checkin'
          ? 'Check-in Semanal de Humor & Energia'
          : 'Check-in Semanal de Ansiedade';
      flashNotice(
        `Escala "${label}" enviada para ${bundle.patient.name} (disponível no fluxo 1 pergunta por tela).`,
      );
    },
    [dispatchStandardizedScale, bundle.patient.id, bundle.patient.name, flashNotice],
  );

  const handleRecordScale = useCallback(
    (payload: { scaleKey: 'gad_checkin' | 'mood_energy_checkin'; score: number; note?: string }) => {
      const entry = recordClinicalScaleEntry({
        patientId: bundle.patient.id,
        ...payload,
      });
      flashNotice(
        `Escala registrada (${entry.score}/${entry.maxScore} · ${entry.severityLabel}) na linha evolutiva de ${bundle.patient.name}.`,
      );
    },
    [recordClinicalScaleEntry, bundle.patient.id, bundle.patient.name, flashNotice],
  );

  const handleGenerateClinicalDocument = useCallback(
    (kind: 'declaracao' | 'transferencia') => {
      const doc = generateClinicalDocument({
        patientId: bundle.patient.id,
        kind,
        clinicalData: bundle.clinicalSnapshot,
      });
      if (doc) {
        flashNotice(
          kind === 'declaracao'
            ? `Declaração de Acompanhamento gerada para ${bundle.patient.name} (separada de recibos fiscais IF-04).`
            : `Resumo Clínico de Transferência de Cuidado gerado respeitando os escopos LGPD de ${bundle.patient.name}.`,
        );
      }
      return doc;
    },
    [generateClinicalDocument, bundle.patient.id, bundle.patient.name, bundle.clinicalSnapshot, flashNotice],
  );

  return (
    <div
      className={`${
        isMessagesTab ? 'max-w-[1440px]' : 'max-w-7xl'
      } mx-auto px-3 sm:px-6 lg:px-6 py-5 transition-[max-width] duration-200`}
    >
      <div className="flex flex-col lg:flex-row gap-4 lg:gap-5 items-start">
        <aside
          data-testid="pro-main-sidebar"
          data-compact={isSidebarCompact ? 'true' : 'false'}
          className={`w-full shrink-0 bg-white rounded-3xl border border-[#E6E8EF] transition-all duration-200 ${
            isSidebarCompact
              ? 'p-3 lg:w-[68px] lg:px-2 lg:py-3 space-y-3'
              : 'p-4 lg:w-60 space-y-5'
          }`}
        >
          {/* Identity & Collapse Toggle */}
          <div
            className={`flex items-start gap-2.5 ${
              isSidebarCompact ? 'lg:flex-col lg:items-center lg:px-0 px-1' : 'px-1.5'
            }`}
          >
            <Avatar
              src="/src/assets/images/avatar_psychologist_camila_1796389609708.jpg"
              name={state.activeProfessionalName}
              sizeClass={isSidebarCompact ? 'w-10 h-10 shrink-0' : 'w-11 h-11 shrink-0'}
            />
            <div className={`min-w-0 flex-1 ${isSidebarCompact ? 'lg:hidden' : ''}`}>
              <p className="font-display font-bold text-sm text-[#141519] truncate">
                {state.activeProfessionalName}
              </p>
              <p className="text-[11px] font-mono text-[#646874] truncate">
                {state.activeProfessionalRegistry}
              </p>
              {(() => {
                const credInfo = getProfessionalCredentialStatusInfo({
                  credentialStatus: state.activeProfessionalCredentialStatus,
                  credentialVerifiedAt: state.activeProfessionalCredentialVerifiedAt,
                });
                return (
                  <p
                    data-testid="pro-sidebar-credential-status"
                    className={`mt-1 inline-flex items-start gap-1 text-[10px] leading-snug font-medium ${
                      credInfo.tone === 'verified'
                        ? 'text-[#1E4610]'
                        : credInfo.tone === 'under_review'
                          ? 'text-[#5A320A]'
                          : 'text-[#646874]'
                    }`}
                  >
                    {credInfo.tone === 'verified' ? (
                      <ShieldCheck className="w-3 h-3 shrink-0 mt-0.5" />
                    ) : (
                      <Clock className="w-3 h-3 shrink-0 mt-0.5" />
                    )}
                    <span>{credInfo.label}</span>
                  </p>
                );
              })()}
            </div>

            <button
              type="button"
              data-testid="pro-sidebar-collapse-toggle"
              onClick={() => setSidebarManualOverride(!isSidebarCompact)}
              title={isSidebarCompact ? 'Expandir barra lateral' : 'Recolher barra lateral'}
              aria-label={isSidebarCompact ? 'Expandir barra lateral' : 'Recolher barra lateral'}
              className="hidden lg:flex w-7 h-7 rounded-full bg-[#F7F7FA] hover:bg-[#ECEEF4] text-[#646874] hover:text-[#141519] items-center justify-center shrink-0 transition-colors"
            >
              {isSidebarCompact ? (
                <ChevronRight className="w-3.5 h-3.5" />
              ) : (
                <ChevronLeft className="w-3.5 h-3.5" />
              )}
            </button>
          </div>

          <nav
            aria-label="Espaço do Profissional"
            className={`grid gap-1.5 ${
              isSidebarCompact
                ? 'grid-cols-2 sm:grid-cols-4 lg:grid-cols-1'
                : 'grid-cols-2 sm:grid-cols-4 lg:grid-cols-1'
            }`}
          >
            {(
              [
                { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
                { id: 'prontuario', label: 'Prontuário', icon: UserCheck },
                { id: 'financeiro', label: 'Financeiro', icon: CreditCard },
                { id: 'mensagens', label: 'Mensagens', icon: MessageSquare },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = professionalTab === tab.id;
              const showUnreadBadge = tab.id === 'mensagens' && totalProUnreadMessages > 0;
              return (
                <button
                  key={tab.id}
                  type="button"
                  title={tab.label}
                  aria-label={tab.label}
                  data-testid={`pro-sidebar-nav-${tab.id}`}
                  onClick={() => {
                    if (tab.id === 'prontuario') {
                      setClinicalViewMode('grid');
                    }
                    setProfessionalTab(tab.id);
                  }}
                  className={`relative flex items-center justify-center gap-2 rounded-2xl text-xs font-medium transition-colors whitespace-nowrap ${
                    isSidebarCompact
                      ? 'px-3 py-2.5 lg:w-12 lg:h-11 lg:mx-auto lg:px-0'
                      : 'lg:justify-between px-3.5 py-2.5'
                  } ${
                    active
                      ? 'bg-[#141519] text-white'
                      : 'text-[#646874] hover:bg-[#F7F7FA] hover:text-[#141519]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className={isSidebarCompact ? 'lg:hidden' : ''}>{tab.label}</span>
                  </span>
                  {showUnreadBadge && (
                    <span
                      data-testid="pro-sidebar-mensagens-badge"
                      className={`font-mono text-[10px] font-bold min-w-[18px] h-[18px] px-1 rounded-full tabular-nums inline-flex items-center justify-center ${
                        isSidebarCompact ? 'lg:absolute lg:-top-1 lg:-right-1' : ''
                      } ${
                        active
                          ? 'bg-[#C5F88E] text-[#141519]'
                          : 'bg-[#141519] text-[#C5F88E]'
                      }`}
                    >
                      {totalProUnreadMessages}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div
            className={`pt-3 border-t border-[#F0F1F6] space-y-2 ${
              isSidebarCompact ? 'lg:flex lg:flex-col lg:items-center' : ''
            }`}
          >
            <button
              type="button"
              title="Prescrever Atividade"
              aria-label="Prescrever Atividade"
              onClick={handleOpenPrescribe}
              className={`rounded-full bg-[#D6F9A7] text-[#141519] text-xs font-semibold hover:bg-[#B8F57B] transition-colors flex items-center justify-center gap-1.5 ${
                isSidebarCompact ? 'w-full py-2.5 px-4 lg:w-11 lg:h-11 lg:p-0' : 'w-full py-2.5 px-4'
              }`}
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span className={isSidebarCompact ? 'lg:hidden' : ''}>Prescrever Atividade</span>
            </button>
            <button
              type="button"
              title="Agenda de Sessões"
              aria-label="Agenda de Sessões"
              onClick={handleOpenSessions}
              className={`rounded-full bg-[#F7F7FA] text-[#141519] text-xs font-medium hover:bg-[#ECEEF4] transition-colors flex items-center justify-center gap-1.5 ${
                isSidebarCompact ? 'w-full py-2.5 px-4 lg:w-11 lg:h-11 lg:p-0' : 'w-full py-2.5 px-4'
              }`}
            >
              <Video className="w-3.5 h-3.5 shrink-0" />
              <span className={isSidebarCompact ? 'lg:hidden' : ''}>Agenda de Sessões</span>
            </button>
          </div>

          {/* Cartão de Horizonte Temporal (Borderless Single-Surface, hidden in slim rail on lg+) */}
          <div
            data-testid="pro-sidebar-horizon-card"
            className={`rounded-2xl bg-[#F7F7FA] p-3.5 space-y-2 ${
              isSidebarCompact ? 'lg:hidden' : ''
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-[#5B3FD6]">
                <CalendarDays className="w-3 h-3" />
                <span>Horizonte · 04 Dez</span>
              </span>
              {horizonPulse.b3aPendingCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-[#FFF2E2] text-[#9A3412] font-mono text-[10px] font-bold tabular-nums">
                  {horizonPulse.b3aPendingCount}
                </span>
              )}
            </div>
            <div className="space-y-0.5">
              <p className="font-display font-bold text-xs text-[#141519] leading-snug">
                {horizonPulse.headline}
              </p>
              <p className="text-[11px] text-[#646874] leading-snug">
                {horizonPulse.detailLine}
              </p>
            </div>
            <div className="pt-1 flex items-center gap-3 text-[11px] font-semibold">
              <button
                type="button"
                onClick={handleOpenSessions}
                className="text-[#141519] hover:underline"
              >
                Ver agenda
              </button>
              <span className="text-[#D4D7E2]">·</span>
              <button
                type="button"
                onClick={() => setProfessionalTab('dashboard')}
                className="text-[#5B3FD6] hover:underline"
              >
                Revisar B3-A
              </button>
            </div>
          </div>
        </aside>

        <div className="flex-1 min-w-0 space-y-6 w-full">
          <FeedbackBanner message={notice} onClose={() => setNotice(null)} />

          <Suspense fallback={<ChunkLoadingFallback label="Carregando módulo clínico..." />}>
            {professionalTab === 'dashboard' && (
              <ProfessionalDashboardView
                primaryPatientName={state.patient.name}
                selectedPatientId={selectedClinicalPatientId}
                alerts={state.alerts}
                sessions={state.clinicalSessions}
                accounts={state.patientSessionAccounts}
                peakPeriodLabel={primaryInsights.peakPeriodLabel}
                preferredFormatLabel={primaryInsights.preferredFormatLabel}
                onMarkAlertRead={markAlertRead}
                onOpenPatientRecord={openPatientRecord}
                onOpenLiveRoom={openSessionEngine}
                onOpenSessions={handleOpenSessions}
                onOpenFinance={handleOpenFinance}
                onOpenPatientChat={handleOpenPatientChat}
                onNotify={flashNotice}
              />
            )}

            {professionalTab === 'prontuario' && (
              <ClinicalRecordView
                viewMode={clinicalViewMode}
                onOpenPatientDetail={openPatientRecord}
                onBackToPatientsGrid={() => setClinicalViewMode('grid')}
                rosterPatients={state.rosterPatients}
                selectedPatientId={selectedClinicalPatientId}
                patient={bundle.patient}
                tasks={bundle.tasks}
                notes={bundle.notes}
                documents={bundle.documents}
                clinicalScales={patientClinicalScales}
                vaultItems={state.insightsVault}
                clinicalData={bundle.clinicalSnapshot}
                sessions={state.clinicalSessions}
                accounts={state.patientSessionAccounts}
                financials={state.financials}
                fiscalDocuments={state.fiscalDocuments}
                sharedDiaryNotes={sharedDiaryNotesForPatient}
                diaryRestricted={
                  bundle.patient.id === state.patient.id &&
                  (!camilaLink ||
                    camilaLink.status !== 'ativo' ||
                    !camilaLink.permissions.shareSharedDiaryEntries)
                }
                onConvertDiaryNoteToTask={handleConvertDiaryNote}
                onSaveNote={handleSaveNote}
                onOpenPrescribe={handleOpenPrescribe}
                onOpenAnamnesisBuilder={handleOpenAnamnesisBuilder}
                onDispatchScale={handleDispatchScale}
                onRecordScale={handleRecordScale}
                onGenerateClinicalDocument={handleGenerateClinicalDocument}
                onOpenLiveRoom={handleOpenPatientLiveRoom}
                onOpenSessionById={openSessionEngine}
                onOpenPatientChat={handleOpenPatientChat}
                onRecordViewed={recordClinicalRecordAccess}
                onNotify={flashNotice}
              />
            )}

            {professionalTab === 'financeiro' && (
              <ProfessionalFinancialSuite onNotify={flashNotice} />
            )}

            {professionalTab === 'mensagens' && (
              <MessagesHubView
                role="profissional"
                onNotify={flashNotice}
                onOpenPrescribeActivity={handleOpenPrescribeForPatient}
              />
            )}
          </Suspense>
        </div>
      </div>

      {prescribeOpen && (
        <Suspense fallback={null}>
          <ActivityBuilderModal
            open={prescribeOpen}
            patientName={prescribeTargetPatient.name}
            onClose={() => {
              setPrescribeOpen(false);
              setPrescribeOverridePatientId(null);
            }}
            onPrescribe={(payload) => {
              assignNewTask({
                patientId: prescribeTargetPatient.id,
                ...payload,
              });
              flashNotice(
                `Atividade em cards "${payload.title}" enviada para a trilha de ${prescribeTargetPatient.name}!`,
              );
              setPrescribeOverridePatientId(null);
            }}
          />
        </Suspense>
      )}

      {anamnesisBuilderOpen && (
        <Suspense fallback={null}>
          <ProfessionalAnamnesisBuilderModal
            open={anamnesisBuilderOpen}
            patientId={bundle.patient.id}
            patientName={bundle.patient.name}
            onClose={() => setAnamnesisBuilderOpen(false)}
            onDispatched={(title) =>
              flashNotice(
                `Anamnese "${title}" enviada para ${bundle.patient.name} (Missão Prioritária + Sineta/Chat).`,
              )
            }
          />
        </Suspense>
      )}
    </div>
  );
}
