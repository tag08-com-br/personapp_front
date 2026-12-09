import React, { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronLeft, Clock, Lock, Maximize2, Minimize2, Moon, ShieldCheck, X } from 'lucide-react';
import type { AudioCaptureData } from '@/src/entities';
import { evaluateQuietHoursStatus, filterThreadsForRole } from '@/packages/core/src/index';
import { usePersonapp } from '@/src/app/PersonappContext';
import { Avatar, ChunkLoadingFallback, FeedbackBanner } from '@/src/shared/ui';
import { useSmartChatMetrics } from '../hooks/useSmartChatMetrics';
import { SmartChatHeader } from './SmartChatHeader';
import { SmartChatMessageStream } from './SmartChatMessageStream';
import { SmartChatComposer } from './SmartChatComposer';

// Professional-only chat modules load strictly on demand — NEVER in Patient view
const PatientListSidebar = lazy(() =>
  import('./PatientListSidebar').then((m) => ({ default: m.PatientListSidebar })),
);
const HiddenTimeMonitorPanel = lazy(() =>
  import('./HiddenTimeMonitorPanel').then((m) => ({
    default: m.HiddenTimeMonitorPanel,
  })),
);

export interface SmartChatWorkspaceProps {
  mode?: 'full' | 'floating';
  initialFloatingView?: 'list' | 'conversation';
  openSignal?: number;
  desktopExpanded?: boolean;
  onToggleDesktopExpanded?: () => void;
  onMinimize?: () => void;
}

export function SmartChatWorkspace({
  mode = 'full',
  initialFloatingView = 'conversation',
  openSignal = 0,
  desktopExpanded = false,
  onToggleDesktopExpanded,
  onMinimize,
}: SmartChatWorkspaceProps) {
  const {
    state,
    activeRole,
    selectedClinicalPatientId,
    setSelectedClinicalPatientId,
    sendSmartChatMessage,
    saveTextToNextSessionNotebook,
    interactWithSmartChatCard,
    toggleSmartChatOutOfOffice,
    logHiddenChatMinutes,
    addQuickReplyTemplate,
    removeQuickReplyTemplate,
    suggestExtendedSupportUpgrade,
    convertSmartChatMessageToTask,
  } = usePersonapp();

  const isProView = activeRole === 'profissional';
  const isFloating = mode === 'floating';

  const proThreads = useMemo(
    () =>
      filterThreadsForRole({
        threads: state.smartChatThreads,
        role: 'profissional',
        professionalId: 'pro-camila',
      }),
    [state.smartChatThreads],
  );

  const patientOwnThreadId = useMemo(
    () =>
      state.smartChatThreads.find(
        (t) =>
          t.patientId === state.patient.id &&
          (!t.professionalId || t.professionalId === 'pro-camila'),
      )?.id ??
      state.smartChatThreads[0]?.id ??
      'thread-pat-ana',
    [state.smartChatThreads, state.patient.id],
  );

  const [selectedProThreadId, setSelectedProThreadId] = useState<string>(() => {
    const matching = proThreads.find((t) => t.patientId === selectedClinicalPatientId);
    return matching?.id ?? proThreads[0]?.id ?? 'thread-pat-lucas';
  });

  const [floatingView, setFloatingView] = useState<'list' | 'conversation'>(
    isProView ? initialFloatingView : 'conversation',
  );
  const [showFloatingMonitor, setShowFloatingMonitor] = useState(false);

  useEffect(() => {
    if (!isProView) {
      setFloatingView('conversation');
      setShowFloatingMonitor(false);
      return;
    }
    const matching = state.smartChatThreads.find(
      (t) => t.patientId === selectedClinicalPatientId,
    );
    if (matching) {
      setSelectedProThreadId(matching.id);
    }
  }, [isProView, selectedClinicalPatientId, state.smartChatThreads]);

  // Contextual sync whenever the floating widget is opened
  useEffect(() => {
    if (!isFloating) return;
    if (!isProView) {
      setFloatingView('conversation');
      setShowFloatingMonitor(false);
      return;
    }
    setFloatingView(initialFloatingView);
    setShowFloatingMonitor(false);
    if (initialFloatingView === 'conversation') {
      const matching = state.smartChatThreads.find(
        (t) => t.patientId === selectedClinicalPatientId,
      );
      if (matching) {
        setSelectedProThreadId(matching.id);
      }
    }
  }, [
    isFloating,
    isProView,
    initialFloatingView,
    openSignal,
    selectedClinicalPatientId,
    state.smartChatThreads,
  ]);

  const effectiveThreadId = isProView ? selectedProThreadId : patientOwnThreadId;
  const [notice, setNotice] = useState<string | null>(null);

  const {
    activeThread,
    notebookItems,
    visibleMessages,
    hiddenOlderCount,
    hasOlderMessages,
    loadOlderMessages,
  } = useSmartChatMetrics(effectiveThreadId, 12);

  const quietStatus = useMemo(
    () =>
      evaluateQuietHoursStatus({
        config: state.availabilityConfig,
        manualOutOfOffice: state.smartChatOutOfOffice,
        professionalName:
          activeThread?.professionalName ?? state.activeProfessionalName,
      }),
    [
      state.availabilityConfig,
      state.smartChatOutOfOffice,
      activeThread?.professionalName,
      state.activeProfessionalName,
    ],
  );

  const sharedNotePatientIds = useMemo(() => {
    const ids = new Set<string>();
    for (const note of state.diaryNotes) {
      if (note.sharedWithProfessionalIds.includes('pro-camila')) {
        ids.add(note.patientId);
      }
    }
    const threadToPatient = new Map(state.smartChatThreads.map((t) => [t.id, t.patientId]));
    for (const item of state.nextSessionNotebook) {
      const pid = threadToPatient.get(item.threadId);
      if (pid) ids.add(pid);
    }
    return ids;
  }, [state.diaryNotes, state.nextSessionNotebook, state.smartChatThreads]);

  const handleSelectThread = useCallback(
    (threadId: string) => {
      setSelectedProThreadId(threadId);
      const target = state.smartChatThreads.find((t) => t.id === threadId);
      if (target) {
        setSelectedClinicalPatientId(target.patientId);
      }
      if (isFloating) {
        setFloatingView('conversation');
        setShowFloatingMonitor(false);
      }
      setNotice(null);
    },
    [isFloating, setSelectedClinicalPatientId, state.smartChatThreads],
  );

  const handleToggleOutOfOffice = useCallback(() => {
    toggleSmartChatOutOfOffice();
    setNotice(
      !state.smartChatOutOfOffice
        ? 'Modo Fora de Expediente ativado: notificações silenciadas e resposta automática acolhedora ligada.'
        : 'Modo Fora de Expediente desativado: canal de mensagens aberto no horário normal.',
    );
  }, [state.smartChatOutOfOffice, toggleSmartChatOutOfOffice]);

  const handleSendText = useCallback(
    (text: string) => {
      if (!activeThread) return;
      const res = sendSmartChatMessage({
        threadId: activeThread.id,
        senderRole: activeRole,
        text,
      });
      if (res.autoReplied) {
        setNotice(
          'Modo Fora de Expediente ativo: resposta automática acolhedora enviada sem notificar o profissional.',
        );
      }
    },
    [activeThread, sendSmartChatMessage, activeRole],
  );

  const handleInstantReplyToThread = useCallback(
    (targetThreadId: string, text: string, targetPatientName: string) => {
      sendSmartChatMessage({
        threadId: targetThreadId,
        senderRole: 'profissional',
        text,
      });
      setNotice(`Resposta rápida enviada para ${targetPatientName}.`);
    },
    [sendSmartChatMessage],
  );

  const handleSendAudio = useCallback(
    (audio: AudioCaptureData) => {
      if (!activeThread) return;
      const res = sendSmartChatMessage({
        threadId: activeThread.id,
        senderRole: activeRole,
        text: '',
        audio,
      });
      if (res.autoReplied) {
        setNotice(
          'Recado de voz registrado. Modo Fora de Expediente ativo: resposta automática enviada.',
        );
      }
    },
    [activeThread, sendSmartChatMessage, activeRole],
  );

  const handleSaveDraftToNotebook = useCallback(
    (text: string) => {
      if (!activeThread) return;
      saveTextToNextSessionNotebook({
        threadId: activeThread.id,
        text,
      });
      setNotice(
        'Nota salva no Caderno da Próxima Sessão! Sua psicóloga verá esse ponto organizado antes da consulta.',
      );
    },
    [activeThread, saveTextToNextSessionNotebook],
  );

  const handleSaveMessageToNotebook = useCallback(
    (messageId: string, text: string) => {
      if (!activeThread) return;
      saveTextToNextSessionNotebook({
        threadId: activeThread.id,
        text,
        sourceMessageId: messageId,
      });
      setNotice('Mensagem salva no Caderno da Próxima Sessão com 1 clique!');
    },
    [activeThread, saveTextToNextSessionNotebook],
  );

  const handleCardAction = useCallback(
    (messageId: string, cardKind?: string, cardTitle?: string) => {
      if (!activeThread) return;
      interactWithSmartChatCard({
        threadId: activeThread.id,
        messageId,
      });
      setNotice(
        cardKind === 'therapeutic_activity'
          ? `Atividade "${cardTitle ?? ''}" concluída direto no chat!`
          : cardKind === 'scheduling_invite'
            ? 'Horário da sessão confirmado na agenda!'
            : 'Confirmação registrada com sucesso no canal seguro!',
      );
    },
    [activeThread, interactWithSmartChatCard],
  );

  const handleConvertMessageToTask = useCallback(
    (messageId?: string) => {
      if (!activeThread) return;
      const res = convertSmartChatMessageToTask({
        threadId: activeThread.id,
        messageId,
      });
      if (res) {
        setNotice(
          messageId
            ? `Mensagem transformada na tarefa terapêutica "${res.createdTitle}".`
            : `Mensagem de ${activeThread.patientName} transformada na tarefa "${res.createdTitle}" e enviada no chat.`,
        );
      }
    },
    [activeThread, convertSmartChatMessageToTask],
  );

  const handleSendGamifiedActivity = useCallback(() => {
    if (!activeThread) return;
    sendSmartChatMessage({
      threadId: activeThread.id,
      senderRole: 'profissional',
      text: 'Preparei uma atividade breve e gamificada para te apoiar até nossa próxima sessão:',
      card: {
        kind: 'therapeutic_activity',
        title: 'Pausa de Desaceleração Noturna (4-7-8)',
        subtitle:
          'Atividade Terapêutica Gamificada · 3 min guiados + registro rápido de como o corpo respondeu.',
        status: 'pendente',
        actionLabel: 'Concluir Atividade',
        metaLabel: '3 min · +35 XP',
      },
    });
    setNotice('Card de Atividade Gamificada enviado no chat!');
  }, [activeThread, sendSmartChatMessage]);

  const handleSendSchedulingLink = useCallback(() => {
    if (!activeThread) return;
    sendSmartChatMessage({
      threadId: activeThread.id,
      senderRole: 'profissional',
      text: 'Segue o convite com o horário disponível para nossa próxima sessão:',
      card: {
        kind: 'scheduling_invite',
        title: 'Sessão de Psicoterapia · Videochamada E2E',
        subtitle: 'Quinta-feira, 10 Dez às 15:00 · Duração 50 min',
        status: 'pendente',
        actionLabel: 'Confirmar Horário',
        metaLabel: 'Pacote Mensal · 1 crédito',
      },
    });
    setNotice('Link de Agendamento enviado no chat!');
  }, [activeThread, sendSmartChatMessage]);

  const handleSendConsentReminder = useCallback(() => {
    if (!activeThread) return;
    sendSmartChatMessage({
      threadId: activeThread.id,
      senderRole: 'profissional',
      text: 'Para manter nosso canal sempre transparente e seguro, confirme por favor o Termo de Ciência abaixo:',
      card: {
        kind: 'consent_term',
        title: 'Termo de Ciência · Limites do Chat Clínico',
        subtitle:
          'Mensagens são lidas em horário comercial (seg a sex, 09h–18h), não substituem sessão terapêutica e emergências devem acionar o 188 (CVV).',
        status: 'pendente',
        actionLabel: 'Li e aceito o Termo',
        metaLabel: 'LGPD · Registro em prontuário',
      },
    });
    setNotice('Lembrete de Termo de Ciência enviado no chat!');
  }, [activeThread, sendSmartChatMessage]);

  const handleAddTemplate = useCallback(
    (payload: { title: string; body: string }) => {
      addQuickReplyTemplate(payload);
      setNotice(`Template "${payload.title}" salvo nas respostas rápidas.`);
    },
    [addQuickReplyTemplate],
  );

  const handleLogExtraMinutes = useCallback(
    (mins: number) => {
      if (!activeThread) return;
      logHiddenChatMinutes(activeThread.id, mins);
      setNotice(
        `+${mins} min registrados no monitoramento oculto de ${activeThread.patientName}.`,
      );
    },
    [activeThread, logHiddenChatMinutes],
  );

  const handleSuggestUpgrade = useCallback(() => {
    if (!activeThread) return;
    suggestExtendedSupportUpgrade(activeThread.id);
    setNotice(
      `Sugestão de Upgrade com Suporte Estendido enviada com acolhimento para ${activeThread.patientName}.`,
    );
  }, [activeThread, suggestExtendedSupportUpgrade]);

  if (!activeThread) {
    return null;
  }

  // Floating Drawer / Popover Mode
  if (isFloating) {
    const showingList = isProView && floatingView === 'list';
    const isDesktopSplit = isProView && desktopExpanded;
    const activeHasSharedNote = sharedNotePatientIds.has(activeThread.patientId);

    const renderConversationPane = () => (
      <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
        {!isProView && (
          <div
            data-testid="patient-hours-banner"
            className={`px-3.5 py-2 border-b border-[#F0F1F6] flex items-start gap-2 text-[11px] shrink-0 ${
              quietStatus.isQuietNow
                ? 'bg-[#FFF7ED] text-[#9A3412]'
                : 'bg-[#F7F7FA] text-[#4B4F5C]'
            }`}
          >
            {quietStatus.isQuietNow ? (
              <Moon className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#C2410C]" />
            ) : (
              <Clock className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#5B3FD6]" />
            )}
            <p className="leading-snug">{quietStatus.patientBannerText}</p>
          </div>
        )}

        {isProView && quietStatus.isQuietNow && (
          <div className="px-3.5 py-2 bg-[#FFF7ED] border-b border-[#FDBA74]/40 text-[11px] text-[#9A3412] flex items-center gap-1.5 shrink-0">
            <Moon className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">
              Quiet Hours ativo ({quietStatus.officeHoursLabel}) · retorno {quietStatus.nextReturnLabel}.
            </span>
          </div>
        )}

        {/* Expandable Hidden Time Monitor Panel inside Floating Drawer */}
        {isProView && showFloatingMonitor && (
          <div className="max-h-[260px] overflow-y-auto border-b border-[#F0F1F6] bg-white shrink-0">
            <Suspense fallback={<ChunkLoadingFallback label="Carregando monitor..." compact />}>
              <HiddenTimeMonitorPanel
                thread={activeThread}
                notebookItems={notebookItems}
                onLogExtraMinutes={handleLogExtraMinutes}
                onSuggestUpgrade={handleSuggestUpgrade}
                onConvertMessageToTask={() => handleConvertMessageToTask()}
                embedded
              />
            </Suspense>
          </div>
        )}

        <SmartChatMessageStream
          messages={visibleMessages}
          viewMode={activeRole}
          hasOlderMessages={hasOlderMessages}
          hiddenOlderCount={hiddenOlderCount}
          compact
          onLoadOlderMessages={loadOlderMessages}
          onCardAction={handleCardAction}
          onConvertMessageToTask={handleConvertMessageToTask}
          onSaveMessageToNotebook={handleSaveMessageToNotebook}
        />

        <SmartChatComposer
          viewMode={activeRole}
          threadId={activeThread.id}
          patientName={activeThread.patientName}
          professionalName={activeThread.professionalName}
          messages={activeThread.messages}
          templates={state.smartChatTemplates}
          hasSharedDiaryNote={activeHasSharedNote}
          allProThreads={isProView ? proThreads : undefined}
          sharedNotePatientIds={sharedNotePatientIds}
          onSelectThread={isProView ? handleSelectThread : undefined}
          onInstantReplyToThread={isProView ? handleInstantReplyToThread : undefined}
          compact
          onSendText={handleSendText}
          onSendAudio={handleSendAudio}
          onSaveToNotebook={handleSaveDraftToNotebook}
          onSendGamifiedActivity={handleSendGamifiedActivity}
          onSendSchedulingLink={handleSendSchedulingLink}
          onSendConsentReminder={handleSendConsentReminder}
          onAddTemplate={handleAddTemplate}
          onRemoveTemplate={removeQuickReplyTemplate}
        />
      </div>
    );

    return (
      <div className="flex flex-col h-full bg-white rounded-3xl border border-[#E6E8EF] shadow-2xl overflow-hidden">
        {/* Compact Floating Header */}
        <div className="px-3.5 py-3 border-b border-[#F0F1F6] bg-white flex items-center justify-between gap-2 shrink-0">
          {showingList && !isDesktopSplit ? (
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2 className="font-display font-bold text-sm text-[#141519] truncate">
                  Chat Inteligente
                </h2>
                <Lock className="w-3.5 h-3.5 text-[#16A34A] shrink-0" />
              </div>
              <p className="text-[11px] text-[#646874] truncate">
                Conversas seguras · E2E
              </p>
            </div>
          ) : (
            <div className="flex items-center gap-2 min-w-0">
              {isProView && (
                <button
                  type="button"
                  onClick={() => {
                    setFloatingView('list');
                    setShowFloatingMonitor(false);
                  }}
                  aria-label="Voltar para lista de pacientes"
                  data-testid="floating-chat-back-btn"
                  className={`inline-flex items-center gap-0.5 px-2 py-1.5 rounded-full bg-[#F7F7FA] text-[11px] font-semibold text-[#141519] hover:bg-[#ECEEF4] transition-colors shrink-0 ${
                    isDesktopSplit ? 'lg:hidden' : ''
                  }`}
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Voltar</span>
                </button>
              )}
              <div className="relative shrink-0">
                <Avatar
                  src={
                    isProView
                      ? activeThread.patientAvatarUrl
                      : activeThread.professionalAvatarUrl
                  }
                  name={isProView ? activeThread.patientName : activeThread.professionalName}
                  sizeClass="w-9 h-9"
                />
                <span
                  aria-hidden="true"
                  className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full ring-2 ring-white ${
                    quietStatus.isQuietNow ? 'bg-[#F59E0B]' : 'bg-[#16A34A]'
                  }`}
                />
              </div>
              <div className="min-w-0">
                <p className="font-display font-bold text-xs text-[#141519] truncate">
                  {isProView ? activeThread.patientName : activeThread.professionalName}
                </p>
                <p className="text-[10px] text-[#646874] truncate flex items-center gap-1">
                  <Lock className="w-2.5 h-2.5 text-[#16A34A] shrink-0" />
                  <span>
                    {isProView
                      ? `${activeThread.packageStatusLabel} · Sigilo E2E`
                      : `${quietStatus.compactStatusLabel} · Sigilo E2E`}
                  </span>
                </p>
              </div>
            </div>
          )}

          <div className="flex items-center gap-1 shrink-0">
            {isProView && (isDesktopSplit || !showingList) && (
              <button
                type="button"
                onClick={() => setShowFloatingMonitor((prev) => !prev)}
                aria-label="Monitor oculto de tempo"
                aria-expanded={showFloatingMonitor}
                data-testid="floating-time-monitor-toggle"
                title="Monitor Oculto de Tempo"
                className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                  showFloatingMonitor
                    ? 'bg-[#EFECFF] text-[#5B3FD6]'
                    : 'bg-[#F7F7FA] text-[#4B4F5C] hover:bg-[#ECEEF4] hover:text-[#141519]'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
              </button>
            )}

            {isProView && (
              <button
                type="button"
                role="switch"
                aria-checked={state.smartChatOutOfOffice}
                aria-label="Alternar modo Fora de Expediente"
                data-testid="out-of-office-toggle"
                title={
                  state.smartChatOutOfOffice
                    ? 'Fora de Expediente: Ativo'
                    : 'Fora de Expediente: Desligado'
                }
                onClick={handleToggleOutOfOffice}
                className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                  state.smartChatOutOfOffice
                    ? 'bg-[#FFF7ED] text-[#9A3412]'
                    : 'bg-[#F7F7FA] text-[#4B4F5C] hover:bg-[#ECEEF4] hover:text-[#141519]'
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
              </button>
            )}

            {isProView && onToggleDesktopExpanded && (
              <button
                type="button"
                onClick={onToggleDesktopExpanded}
                aria-label={desktopExpanded ? 'Modo compacto' : 'Expandir triagem desktop'}
                data-testid="smart-chat-expand-toggle"
                title={desktopExpanded ? 'Modo compacto' : 'Modo ampliado com triagem'}
                className="hidden lg:flex w-8 h-8 rounded-full bg-[#F7F7FA] text-[#4B4F5C] hover:bg-[#ECEEF4] hover:text-[#141519] items-center justify-center transition-colors"
              >
                {desktopExpanded ? (
                  <Minimize2 className="w-3.5 h-3.5" />
                ) : (
                  <Maximize2 className="w-3.5 h-3.5" />
                )}
              </button>
            )}

            {onMinimize && (
              <button
                type="button"
                onClick={onMinimize}
                aria-label="Minimizar chat"
                data-testid="smart-chat-minimize-btn"
                className="w-8 h-8 rounded-full bg-[#F7F7FA] text-[#4B4F5C] hover:bg-[#ECEEF4] hover:text-[#141519] flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {notice && (
          <div className="px-3 pt-2 shrink-0">
            <FeedbackBanner message={notice} onClose={() => setNotice(null)} />
          </div>
        )}

        {isDesktopSplit ? (
          <div
            data-testid="smart-chat-desktop-split"
            className="flex flex-1 min-h-0 overflow-hidden"
          >
            <div
              className={
                showingList
                  ? 'flex-1 lg:flex-none lg:w-[280px] lg:border-r lg:border-[#F0F1F6] shrink-0 flex flex-col min-h-0 overflow-hidden'
                  : 'hidden lg:flex lg:w-[280px] lg:border-r lg:border-[#F0F1F6] shrink-0 flex-col min-h-0 overflow-hidden'
              }
            >
              <Suspense fallback={<ChunkLoadingFallback label="Carregando pacientes..." compact />}>
                <PatientListSidebar
                  threads={proThreads}
                  activeThreadId={activeThread.id}
                  sharedNotePatientIds={sharedNotePatientIds}
                  onSelectThread={handleSelectThread}
                  embedded
                />
              </Suspense>
            </div>
            <div
              className={
                showingList
                  ? 'hidden lg:flex flex-1 min-w-0 flex-col overflow-hidden'
                  : 'flex flex-1 min-w-0 flex-col overflow-hidden'
              }
            >
              {renderConversationPane()}
            </div>
          </div>
        ) : showingList ? (
          <div className="flex-1 min-h-0 flex flex-col bg-white overflow-hidden">
            <Suspense fallback={<ChunkLoadingFallback label="Carregando pacientes..." compact />}>
              <PatientListSidebar
                threads={proThreads}
                activeThreadId={activeThread.id}
                sharedNotePatientIds={sharedNotePatientIds}
                onSelectThread={handleSelectThread}
                embedded
              />
            </Suspense>
          </div>
        ) : (
          renderConversationPane()
        )}
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 space-y-5">
      <SmartChatHeader
        activeRole={activeRole}
        outOfOffice={state.smartChatOutOfOffice}
        onToggleOutOfOffice={handleToggleOutOfOffice}
      />

      <FeedbackBanner message={notice} onClose={() => setNotice(null)} />

      <div
        className={
          isProView
            ? 'grid grid-cols-1 lg:grid-cols-12 gap-5 items-start'
            : 'max-w-3xl mx-auto space-y-4'
        }
      >
        {isProView && (
          <div className="lg:col-span-3">
            <Suspense fallback={<ChunkLoadingFallback label="Carregando pacientes..." compact />}>
              <PatientListSidebar
                threads={proThreads}
                activeThreadId={activeThread.id}
                sharedNotePatientIds={sharedNotePatientIds}
                onSelectThread={handleSelectThread}
              />
            </Suspense>
          </div>
        )}

        <section
          aria-label="Conversa clínica criptografada"
          className={`${
            isProView ? 'lg:col-span-6' : 'w-full'
          } bg-white rounded-3xl border border-[#E6E8EF] flex flex-col overflow-hidden`}
        >
          {/* Cabeçalho da Conversa */}
          <div className="px-5 py-4 border-b border-[#E6E8EF] flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <Avatar
                src={
                  isProView
                    ? activeThread.patientAvatarUrl
                    : activeThread.professionalAvatarUrl
                }
                name={isProView ? activeThread.patientName : activeThread.professionalName}
                sizeClass="w-10 h-10"
              />
              <div className="min-w-0">
                <p className="font-display font-bold text-sm text-[#141519] truncate">
                  {isProView ? activeThread.patientName : activeThread.professionalName}
                </p>
                <p className="text-xs text-[#646874] truncate">
                  {isProView
                    ? `${activeThread.packageStatusLabel} · Chat vinculado ao prontuário`
                    : `${activeThread.professionalRegistry} · Psicologia Clínica`}
                </p>
              </div>
            </div>

            <div className="hidden sm:flex items-center gap-1.5 text-[11px] font-medium text-[#646874] shrink-0">
              <ShieldCheck className="w-3.5 h-3.5 text-[#16A34A]" />
              <span>Sigilo LGPD</span>
            </div>
          </div>

          {!isProView && (
            <div
              data-testid="patient-hours-banner"
              className={`px-5 py-3 border-b border-[#E6E8EF] flex items-start gap-2.5 text-xs ${
                quietStatus.isQuietNow
                  ? 'bg-[#FFF7ED] text-[#9A3412]'
                  : 'bg-[#F7F7FA] text-[#4B4F5C]'
              }`}
            >
              {quietStatus.isQuietNow ? (
                <Moon className="w-4 h-4 shrink-0 mt-0.5 text-[#C2410C]" />
              ) : (
                <Clock className="w-4 h-4 shrink-0 mt-0.5 text-[#5B3FD6]" />
              )}
              <p className="leading-relaxed">{quietStatus.patientBannerText}</p>
            </div>
          )}

          {isProView && quietStatus.isQuietNow && (
            <div className="px-5 py-2.5 bg-[#FFF7ED] border-b border-[#FDBA74]/60 text-xs text-[#9A3412] flex items-center gap-2">
              <Moon className="w-3.5 h-3.5 shrink-0" />
              <span>
                Quiet Hours ativo ({quietStatus.officeHoursLabel}) — pacientes recebem aviso acolhedor com retorno previsto para {quietStatus.nextReturnLabel}, sem bloquear o envio.
              </span>
            </div>
          )}

          <SmartChatMessageStream
            messages={visibleMessages}
            viewMode={activeRole}
            hasOlderMessages={hasOlderMessages}
            hiddenOlderCount={hiddenOlderCount}
            onLoadOlderMessages={loadOlderMessages}
            onCardAction={handleCardAction}
            onConvertMessageToTask={handleConvertMessageToTask}
            onSaveMessageToNotebook={handleSaveMessageToNotebook}
          />

          <SmartChatComposer
            viewMode={activeRole}
            threadId={activeThread.id}
            patientName={activeThread.patientName}
            professionalName={activeThread.professionalName}
            messages={activeThread.messages}
            templates={state.smartChatTemplates}
            hasSharedDiaryNote={sharedNotePatientIds.has(activeThread.patientId)}
            allProThreads={isProView ? proThreads : undefined}
            sharedNotePatientIds={sharedNotePatientIds}
            onSelectThread={isProView ? handleSelectThread : undefined}
            onInstantReplyToThread={isProView ? handleInstantReplyToThread : undefined}
            onSendText={handleSendText}
            onSendAudio={handleSendAudio}
            onSaveToNotebook={handleSaveDraftToNotebook}
            onSendGamifiedActivity={handleSendGamifiedActivity}
            onSendSchedulingLink={handleSendSchedulingLink}
            onSendConsentReminder={handleSendConsentReminder}
            onAddTemplate={handleAddTemplate}
            onRemoveTemplate={removeQuickReplyTemplate}
          />
        </section>

        {isProView && (
          <div className="lg:col-span-3">
            <Suspense fallback={<ChunkLoadingFallback label="Carregando monitor..." compact />}>
              <HiddenTimeMonitorPanel
                thread={activeThread}
                notebookItems={notebookItems}
                onLogExtraMinutes={handleLogExtraMinutes}
                onSuggestUpgrade={handleSuggestUpgrade}
                onConvertMessageToTask={() => handleConvertMessageToTask()}
              />
            </Suspense>
          </div>
        )}
      </div>
    </div>
  );
}
