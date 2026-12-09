import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookMarked,
  Clock3,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import type {
  AudioCaptureData,
  ConfidentialDiaryNote,
  SmartChatAttachment,
  UserRole,
} from '@/src/entities';
import {
  evaluateQuietHoursStatus,
  extractDiaryTitleAndBody,
  filterThreadsForRole,
} from '@/packages/core/src/index';
import { usePersonappData } from '@/src/app/PersonappContext';
import { useNavigationActions } from '@/src/app/NavigationContext';
import { Avatar, MOOD_META } from '@/src/shared/ui';
import { useSmartChatMetrics } from '../hooks/useSmartChatMetrics';
import { PatientListSidebar } from './PatientListSidebar';
import { SmartChatMessageStream } from './SmartChatMessageStream';
import { SmartChatComposer } from './SmartChatComposer';
import { MessagesContextSidebar } from './MessagesContextSidebar';

interface MessagesHubViewProps {
  role: UserRole;
  onNotify?: (msg: string) => void;
  onOpenPrescribeActivity?: (patientId: string) => void;
}

export const MessagesHubView: React.FC<MessagesHubViewProps> = ({
  role,
  onNotify,
  onOpenPrescribeActivity,
}) => {
  const {
    state,
    sendSmartChatMessage,
    saveTextToNextSessionNotebook,
    interactWithSmartChatCard,
    toggleSmartChatOutOfOffice,
    addQuickReplyTemplate,
    removeQuickReplyTemplate,
    convertSmartChatMessageToTask,
    confirmSessionSlot,
    rescheduleClinicalSession,
    issueFiscalDocument,
  } = usePersonappData();

  const {
    openPatientDetail,
    setProfessionalTab,
    setFinancialSubTab,
    setPatientTab,
    setActiveTaskId,
  } = useNavigationActions();

  const isPro = role === 'profissional';

  const scopedThreads = useMemo(
    () =>
      filterThreadsForRole({
        threads: state.smartChatThreads,
        role,
        professionalId: 'pro-camila',
        patientId: state.patient.id,
      }),
    [state.smartChatThreads, role, state.patient.id],
  );

  const [activeThreadId, setActiveThreadId] = useState<string>(
    () => scopedThreads[0]?.id ?? 'thread-pat-ana',
  );
  const [mobileScreen, setMobileScreen] = useState<'list' | 'conversation'>('conversation');
  const [mobileContextOpen, setMobileContextOpen] = useState(false);

  // Desktop ergonomic collapsible sidebars:
  // - Left pane collapses to a 72px avatar rail on demand for deep focus
  // - Right context panel opens by default on wide screens (>= 1280px) and starts collapsed on narrower laptops
  const [leftCollapsed, setLeftCollapsed] = useState(false);
  const [rightPaneOpen, setRightPaneOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1280 : true,
  );

  useEffect(() => {
    if (scopedThreads.length === 0) return;
    if (!scopedThreads.some((t) => t.id === activeThreadId)) {
      setActiveThreadId(scopedThreads[0].id);
    }
  }, [scopedThreads, activeThreadId]);

  const {
    activeThread,
    notebookItems,
    visibleMessages,
    hiddenOlderCount,
    hasOlderMessages,
    loadOlderMessages,
  } = useSmartChatMetrics(activeThreadId, 20);

  const sharedNotePatientIds = useMemo(() => {
    const ids = new Set<string>();
    state.diaryNotes.forEach((n) => {
      if (n.sharedWithProfessionalIds.length > 0) ids.add(n.patientId);
    });
    return ids;
  }, [state.diaryNotes]);

  const quietStatus = useMemo(
    () =>
      evaluateQuietHoursStatus({
        config: state.availabilityConfig,
        manualOutOfOffice: state.smartChatOutOfOffice,
        professionalName: activeThread?.professionalName ?? state.activeProfessionalName,
      }),
    [
      state.availabilityConfig,
      state.smartChatOutOfOffice,
      activeThread?.professionalName,
      state.activeProfessionalName,
    ],
  );

  const isActiveThreadQuiet = useMemo(() => {
    if (!activeThread) return quietStatus.isQuietNow;
    if (activeThread.professionalId && activeThread.professionalId !== 'pro-camila') {
      return Boolean(activeThread.isQuietHoursNow);
    }
    return quietStatus.isQuietNow;
  }, [activeThread, quietStatus.isQuietNow]);

  const handleSelectThread = useCallback((threadId: string) => {
    setActiveThreadId(threadId);
    setMobileScreen('conversation');
    setMobileContextOpen(false);
  }, []);

  const handleSendText = useCallback(
    (text: string) => {
      if (!activeThread) return;
      const result = sendSmartChatMessage({
        threadId: activeThread.id,
        senderRole: role,
        text,
      });
      if (result.autoReplied) {
        onNotify?.('Mensagem recebida · Aviso automático de expediente exibido.');
      }
    },
    [activeThread, role, sendSmartChatMessage, onNotify],
  );

  const handleInstantReplyToThread = useCallback(
    (targetThreadId: string, text: string, targetPatientName: string) => {
      sendSmartChatMessage({
        threadId: targetThreadId,
        senderRole: 'profissional',
        text,
      });
      onNotify?.(`Resposta rápida enviada para ${targetPatientName}.`);
    },
    [sendSmartChatMessage, onNotify],
  );

  const handleSendAudio = useCallback(
    (audio: AudioCaptureData) => {
      if (!activeThread) return;
      sendSmartChatMessage({
        threadId: activeThread.id,
        senderRole: role,
        text: '',
        audio,
      });
      onNotify?.('Recado de voz enviado com segurança.');
    },
    [activeThread, role, sendSmartChatMessage, onNotify],
  );

  const handleSendAttachment = useCallback(
    (attachment: SmartChatAttachment, caption?: string) => {
      if (!activeThread) return;
      sendSmartChatMessage({
        threadId: activeThread.id,
        senderRole: role,
        text: caption ?? '',
        attachment,
      });
      onNotify?.(`Anexo "${attachment.name}" enviado na conversa.`);
    },
    [activeThread, role, sendSmartChatMessage, onNotify],
  );

  const handleShareDiaryNoteInChat = useCallback(
    (note: ConfidentialDiaryNote) => {
      if (!activeThread) return;
      const { title, body } = extractDiaryTitleAndBody(note.content);
      const moodLabel = note.mood ? MOOD_META[note.mood]?.label : undefined;
      sendSmartChatMessage({
        threadId: activeThread.id,
        senderRole: 'paciente',
        text: `Compartilhei uma nota pontual do meu Diário Confidencial com ${activeThread.professionalName}.`,
        sharedDiaryNote: {
          noteId: note.id,
          title,
          excerpt: body || title,
          moodLabel,
        },
      });
      onNotify?.(`Nota "${title}" compartilhada pontualmente (IF-06).`);
    },
    [activeThread, sendSmartChatMessage, onNotify],
  );

  const handleSaveToNotebook = useCallback(
    (text: string) => {
      if (!activeThread) return;
      saveTextToNextSessionNotebook({
        threadId: activeThread.id,
        text,
      });
      onNotify?.('Tópico salvo na Pauta da Próxima Sessão (IF-05).');
    },
    [activeThread, saveTextToNextSessionNotebook, onNotify],
  );

  const handleSaveMessageToNotebook = useCallback(
    (messageId: string, text: string) => {
      if (!activeThread) return;
      saveTextToNextSessionNotebook({
        threadId: activeThread.id,
        text,
        sourceMessageId: messageId,
      });
      onNotify?.('Mensagem levada para a Pauta da Próxima Sessão (IF-05).');
    },
    [activeThread, saveTextToNextSessionNotebook, onNotify],
  );

  const handleHeaderLeadToAgenda = useCallback(() => {
    if (!activeThread) return;
    const latestPatientMsg = [...activeThread.messages]
      .reverse()
      .find(
        (m) =>
          m.senderRole === 'paciente' &&
          !m.savedToSessionNotebook &&
          (m.text.trim() || m.sharedDiaryNote?.excerpt || m.audio?.transcript),
      );
    if (latestPatientMsg) {
      const excerpt =
        latestPatientMsg.text.trim() ||
        latestPatientMsg.sharedDiaryNote?.excerpt ||
        latestPatientMsg.audio?.transcript ||
        'Ponto trazido na conversa clínica';
      saveTextToNextSessionNotebook({
        threadId: activeThread.id,
        text: excerpt,
        sourceMessageId: latestPatientMsg.id,
      });
      onNotify?.('Último relato do paciente levado para a Pauta da Próxima Sessão (IF-05).');
      return;
    }
    saveTextToNextSessionNotebook({
      threadId: activeThread.id,
      text: `Revisar histórico recente de mensagens com ${activeThread.patientName}.`,
    });
    onNotify?.('Lembrete salvo na Pauta da Próxima Sessão (IF-05).');
  }, [activeThread, saveTextToNextSessionNotebook, onNotify]);

  const handleCardAction = useCallback(
    (messageId: string, cardKind?: string, cardTitle?: string) => {
      if (!activeThread) return;
      interactWithSmartChatCard({ threadId: activeThread.id, messageId });
      if (cardKind === 'consent_term') {
        onNotify?.('Termo de Ciência aceito e registrado na LGPD.');
      } else if (cardKind === 'scheduling_invite') {
        onNotify?.('Horário confirmado diretamente na conversa.');
      } else {
        onNotify?.(`Ação registrada: ${cardTitle ?? 'Cartão interativo'}.`);
      }
    },
    [activeThread, interactWithSmartChatCard, onNotify],
  );

  const handleConvertMessageToTask = useCallback(
    (messageId: string) => {
      if (!activeThread) return;
      const res = convertSmartChatMessageToTask({
        threadId: activeThread.id,
        messageId,
      });
      if (res) {
        onNotify?.(`Atividade "${res.createdTitle}" adicionada ao plano terapêutico (IF-05).`);
      }
    },
    [activeThread, convertSmartChatMessageToTask, onNotify],
  );

  const handleSendGamifiedActivity = useCallback(() => {
    if (!activeThread) return;
    sendSmartChatMessage({
      threadId: activeThread.id,
      senderRole: 'profissional',
      text: 'Deixei uma prática rápida para fortalecer seu cuidado entre sessões:',
      card: {
        kind: 'therapeutic_activity',
        title: 'Pausa de Respiração e Foco 4-7-8',
        subtitle: 'Atividade Terapêutica Enviada · 3 minutos guiados',
        status: 'pendente',
        actionLabel: 'Iniciar Atividade (+40 XP)',
        metaLabel: 'Missão guiada · +40 XP',
      },
    });
    onNotify?.('Atividade terapêutica enviada no chat.');
  }, [activeThread, sendSmartChatMessage, onNotify]);

  const handleSendSchedulingLink = useCallback(() => {
    if (!activeThread) return;
    sendSmartChatMessage({
      threadId: activeThread.id,
      senderRole: 'profissional',
      text: 'Enviei um convite rápido para confirmarmos o nosso próximo encontro:',
      card: {
        kind: 'scheduling_invite',
        title: 'Próxima Sessão · Sala Criptografada Personapp',
        subtitle: 'Quinta-feira, 10 Dez às 15:00 (50 min)',
        status: 'pendente',
        actionLabel: 'Confirmar Horário',
        metaLabel: '1 clique · Política de 24h',
      },
    });
    onNotify?.('Convite de agendamento enviado.');
  }, [activeThread, sendSmartChatMessage, onNotify]);

  const handleSendConsentReminder = useCallback(() => {
    if (!activeThread) return;
    sendSmartChatMessage({
      threadId: activeThread.id,
      senderRole: 'profissional',
      text: 'Reenvio o Termo de Ciência do nosso canal clínico seguro:',
      card: {
        kind: 'consent_term',
        title: 'Termo de Ciência · Canal Clínico Seguro',
        subtitle: 'Limites do chat assíncrono, proteção LGPD e contato de emergência CVV 188.',
        status: 'pendente',
        actionLabel: 'Li e aceito o Termo',
        metaLabel: 'LGPD · Registro com data/hora',
      },
    });
    onNotify?.('Termo de Ciência enviado.');
  }, [activeThread, sendSmartChatMessage, onNotify]);

  const handleConfirmSession = useCallback(
    (sessionId: string) => {
      confirmSessionSlot(sessionId);
      onNotify?.('Presença na próxima sessão confirmada.');
    },
    [confirmSessionSlot, onNotify],
  );

  const handleQuickReschedule = useCallback(
    (payload: {
      sessionId: string;
      newDateLabel: string;
      newTimeLabel: string;
      newHoursUntilSession: number;
    }) => {
      const res = rescheduleClinicalSession(payload);
      onNotify?.(res.summary);
    },
    [rescheduleClinicalSession, onNotify],
  );

  const handleTriggerBillingReceipt = useCallback(() => {
    if (!activeThread) return;
    const readyRecord = state.financials.find(
      (f) => f.patientId === activeThread.patientId && f.fiscalStatus === 'pronto_emitir',
    );
    if (readyRecord) {
      const res = issueFiscalDocument(readyRecord.id);
      if (res.created) {
        onNotify?.(`Recibo fiscal ${res.numberCode ?? ''} emitido (IF-04) para ${activeThread.patientName}.`);
        return;
      }
    }
    setFinancialSubTab('cobrancas');
    setProfessionalTab('financeiro');
    onNotify?.(`Abrindo Cobranças & Recibos (IF-04) de ${activeThread.patientName}.`);
  }, [
    activeThread,
    state.financials,
    issueFiscalDocument,
    setFinancialSubTab,
    setProfessionalTab,
    onNotify,
  ]);

  const activeSessionAccount = useMemo(
    () =>
      activeThread
        ? state.patientSessionAccounts.find((a) => a.patientId === activeThread.patientId)
        : undefined,
    [state.patientSessionAccounts, activeThread],
  );

  const completedSessionsCount = useMemo(() => {
    if (!activeThread) return 0;
    return state.clinicalSessions.filter(
      (s) => s.patientId === activeThread.patientId && s.status === 'concluida',
    ).length;
  }, [state.clinicalSessions, activeThread]);

  const patientPendingTasksForThread = useMemo(() => {
    if (isPro || !activeThread) return [];
    if (activeThread.professionalId && activeThread.professionalId !== 'pro-camila') {
      return state.partnerTasks.filter((t) => t.status !== 'concluida');
    }
    return state.tasks.filter((t) => t.status !== 'concluida');
  }, [isPro, activeThread, state.tasks, state.partnerTasks]);

  if (!activeThread) {
    return null;
  }

  return (
    <section
      aria-label="Central de Mensagens"
      data-testid={isPro ? 'pro-messages-hub' : 'patient-messages-hub'}
      className="bg-white rounded-3xl border border-[#E6E8EF] overflow-hidden"
    >
      <div
        className={`flex flex-col lg:flex-row lg:divide-x lg:divide-[#F0F1F6] ${
          isPro
            ? 'lg:h-[calc(100vh-124px)] lg:min-h-[600px]'
            : 'lg:h-[calc(100vh-204px)] lg:min-h-[560px]'
        }`}
      >
        {/* COLUMN 1: Collapsible Left Pane (288px Expanded <-> 72px Avatar Rail) */}
        <div
          data-testid="hub-left-pane"
          data-collapsed={leftCollapsed ? 'true' : 'false'}
          className={`min-h-0 h-full overflow-hidden shrink-0 transition-[width] duration-200 ${
            leftCollapsed ? 'lg:w-[72px]' : 'lg:w-[288px]'
          } ${mobileScreen === 'list' ? 'block' : 'hidden lg:block'}`}
        >
          {leftCollapsed ? (
            <div className="hidden lg:flex flex-col items-center py-4 gap-3 h-full bg-white overflow-y-auto">
              <span
                className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#646874]"
                title={`${scopedThreads.length} conversas`}
              >
                {scopedThreads.length}
              </span>
              <div className="w-8 h-px bg-[#F0F1F6]" />
              {scopedThreads.map((thread) => {
                const isSelected = thread.id === activeThread.id;
                const displayName = isPro ? thread.patientName : thread.professionalName;
                const avatarSrc = isPro ? thread.patientAvatarUrl : thread.professionalAvatarUrl;
                return (
                  <button
                    key={thread.id}
                    type="button"
                    title={displayName}
                    aria-label={`Abrir conversa com ${displayName}`}
                    onClick={() => handleSelectThread(thread.id)}
                    className={`relative p-1 rounded-full transition-all ${
                      isSelected ? 'ring-2 ring-[#141519] bg-[#F7F7FA]' : 'hover:bg-[#F7F7FA]'
                    }`}
                  >
                    <Avatar src={avatarSrc} name={displayName} sizeClass="w-10 h-10" />
                    {isPro && thread.unreadByProfessional > 0 && (
                      <span className="absolute -top-0.5 -right-0.5 font-mono text-[9px] font-bold min-w-[16px] h-[16px] px-1 rounded-full bg-[#141519] text-[#C5F88E] inline-flex items-center justify-center border border-white">
                        {thread.unreadByProfessional}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ) : isPro ? (
            <PatientListSidebar
              embedded
              threads={scopedThreads}
              activeThreadId={activeThread.id}
              sharedNotePatientIds={sharedNotePatientIds}
              onSelectThread={handleSelectThread}
            />
          ) : (
            <aside
              aria-label="Lista de especialistas vinculados"
              data-testid="patient-specialist-list"
              className="bg-white flex flex-col h-full"
            >
              <div className="px-4 py-3.5 border-b border-[#F0F1F6] space-y-1 shrink-0">
                <h2 className="font-display font-bold text-xs uppercase tracking-wide text-[#646874]">
                  Seus Especialistas ({scopedThreads.length})
                </h2>
                <p className="text-[11px] text-[#646874]">
                  Canal criptografado com limites de expediente
                </p>
              </div>

              <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-[#F0F1F6]">
                {scopedThreads.map((thread) => {
                  const isSelected = thread.id === activeThread.id;
                  const threadQuiet =
                    thread.professionalId && thread.professionalId !== 'pro-camila'
                      ? Boolean(thread.isQuietHoursNow)
                      : quietStatus.isQuietNow;
                  const lastMsg = thread.messages[thread.messages.length - 1];
                  const preview =
                    lastMsg?.text?.trim() ||
                    (lastMsg?.sharedDiaryNote
                      ? `Nota do Diário: ${lastMsg.sharedDiaryNote.title}`
                      : lastMsg?.attachment
                        ? `Anexo: ${lastMsg.attachment.name}`
                        : lastMsg?.audio
                          ? 'Mensagem de voz'
                          : 'Conversa clínica');

                  return (
                    <button
                      key={thread.id}
                      type="button"
                      data-testid={`patient-specialist-row-${thread.professionalId ?? thread.id}`}
                      onClick={() => handleSelectThread(thread.id)}
                      className={`w-full text-left px-4 py-3.5 transition-colors flex items-start gap-3 ${
                        isSelected ? 'bg-[#F7F7FA]' : 'bg-white hover:bg-[#F7F7FA]/75'
                      }`}
                    >
                      <Avatar
                        src={thread.professionalAvatarUrl}
                        name={thread.professionalName}
                        sizeClass="w-10 h-10 shrink-0"
                      />
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-display font-bold text-xs sm:text-sm text-[#141519] truncate">
                            {thread.professionalName}
                          </p>
                          {lastMsg?.timestamp && (
                            <span className="font-mono text-[10px] text-[#646874] shrink-0">
                              {lastMsg.timestamp.replace('Hoje · ', '')}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] font-medium text-[#5B3FD6] truncate">
                          {thread.professionalSpecialty ?? 'Psicologia'}
                        </p>
                        <p className="text-xs text-[#646874] truncate">{preview}</p>
                        <div className="pt-0.5">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                              threadQuiet
                                ? 'bg-[#FFF2E2] text-[#9A3412]'
                                : 'bg-[#EAFAD8] text-[#1E4610]'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                threadQuiet ? 'bg-[#D97706]' : 'bg-[#16A34A]'
                              }`}
                            />
                            <span>{threadQuiet ? 'Quiet Hours' : 'Disponível'}</span>
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </aside>
          )}
        </div>

        {/* COLUMN 2: Dominant Central Conversation Stream & WhatsApp-Style Composer */}
        <div
          className={`flex-1 min-w-0 flex flex-col min-h-[560px] lg:min-h-0 h-full overflow-hidden bg-white ${
            mobileScreen === 'conversation' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {/* Conversation Header with Clean Panel Collapse/Expand Controls */}
          <header className="px-4 py-3 border-b border-[#F0F1F6] bg-white flex items-center justify-between gap-2.5 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              {/* Mobile back to list */}
              <button
                type="button"
                onClick={() => setMobileScreen('list')}
                aria-label="Voltar para a lista de conversas"
                className="lg:hidden w-8 h-8 rounded-full bg-[#F7F7FA] text-[#141519] flex items-center justify-center shrink-0"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>

              {/* Desktop collapse/expand left list pane */}
              <button
                type="button"
                data-testid="hub-toggle-left-pane"
                onClick={() => setLeftCollapsed((prev) => !prev)}
                title={leftCollapsed ? 'Expandir lista de conversas' : 'Recolher lista de conversas'}
                aria-label={leftCollapsed ? 'Expandir lista de conversas' : 'Recolher lista de conversas'}
                className="hidden lg:flex w-8 h-8 rounded-full bg-[#F7F7FA] hover:bg-[#ECEEF4] text-[#4B4F5C] hover:text-[#141519] items-center justify-center shrink-0 transition-colors"
              >
                {leftCollapsed ? (
                  <PanelLeftOpen className="w-4 h-4" />
                ) : (
                  <PanelLeftClose className="w-4 h-4" />
                )}
              </button>

              <Avatar
                src={isPro ? activeThread.patientAvatarUrl : activeThread.professionalAvatarUrl}
                name={isPro ? activeThread.patientName : activeThread.professionalName}
                sizeClass="w-9 h-9 shrink-0"
              />
              <div className="min-w-0">
                <p className="font-display font-bold text-sm text-[#141519] truncate">
                  {isPro ? activeThread.patientName : activeThread.professionalName}
                </p>
                <p className="text-[11px] text-[#646874] truncate flex items-center gap-1.5">
                  <ShieldCheck className="w-3 h-3 text-[#16A34A] shrink-0" />
                  <span className="truncate">
                    {isPro
                      ? activeThread.packageStatusLabel
                      : `${activeThread.professionalSpecialty ?? 'Psicologia'} · ${activeThread.professionalRegistry}`}
                  </span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {isPro ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      toggleSmartChatOutOfOffice();
                      onNotify?.(
                        state.smartChatOutOfOffice
                          ? 'Modo Em Expediente ativado.'
                          : 'Modo Fora de Expediente ativado.',
                      );
                    }}
                    title={
                      state.smartChatOutOfOffice
                        ? 'Ativar atendimento normal'
                        : 'Ativar Fora de Expediente'
                    }
                    className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                      state.smartChatOutOfOffice
                        ? 'bg-[#FFF2E2] text-[#9A3412]'
                        : 'bg-[#F7F7FA] text-[#4B4F5C] hover:text-[#141519]'
                    }`}
                  >
                    {state.smartChatOutOfOffice ? (
                      <Moon className="w-3.5 h-3.5" />
                    ) : (
                      <Sun className="w-3.5 h-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    data-testid="hub-send-to-agenda-btn"
                    onClick={handleHeaderLeadToAgenda}
                    className="px-3 py-1.5 rounded-full bg-[#EFECFF] hover:bg-[#E1DAFF] text-[#5B3FD6] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    <BookMarked className="w-3.5 h-3.5 shrink-0" />
                    <span className="hidden sm:inline">Levar para Pauta (IF-05)</span>
                    <span className="sm:hidden">Pauta</span>
                  </button>
                </>
              ) : (
                <span
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 ${
                    isActiveThreadQuiet
                      ? 'bg-[#FFF2E2] text-[#9A3412]'
                      : 'bg-[#EAFAD8] text-[#1E4610]'
                  }`}
                >
                  <Clock3 className="w-3 h-3" />
                  <span>{isActiveThreadQuiet ? 'Quiet Hours' : 'Em expediente'}</span>
                </span>
              )}

              {/* Desktop collapse/expand right context panel */}
              <button
                type="button"
                data-testid="hub-toggle-right-pane"
                onClick={() => setRightPaneOpen((prev) => !prev)}
                title={rightPaneOpen ? 'Recolher painel de contexto' : 'Abrir painel de contexto'}
                aria-label={rightPaneOpen ? 'Recolher painel de contexto' : 'Abrir painel de contexto'}
                aria-expanded={rightPaneOpen}
                className={`hidden lg:flex w-8 h-8 rounded-full items-center justify-center transition-colors ${
                  rightPaneOpen
                    ? 'bg-[#141519] text-white'
                    : 'bg-[#F7F7FA] text-[#4B4F5C] hover:bg-[#ECEEF4] hover:text-[#141519]'
                }`}
              >
                {rightPaneOpen ? (
                  <PanelRightClose className="w-4 h-4" />
                ) : (
                  <PanelRightOpen className="w-4 h-4" />
                )}
              </button>

              {/* Mobile context toggle */}
              <button
                type="button"
                onClick={() => setMobileContextOpen((prev) => !prev)}
                aria-label="Alternar painel de contexto"
                className={`lg:hidden w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                  mobileContextOpen
                    ? 'bg-[#141519] text-white'
                    : 'bg-[#F7F7FA] text-[#141519]'
                }`}
              >
                {mobileContextOpen ? (
                  <PanelRightClose className="w-4 h-4" />
                ) : (
                  <PanelRightOpen className="w-4 h-4" />
                )}
              </button>
            </div>
          </header>

          {/* Welcoming Quiet Hours Banner for Patient View */}
          {!isPro && isActiveThreadQuiet && (
            <div
              data-testid="patient-hub-quiet-banner"
              className="px-4 py-2.5 bg-[#FFF7ED] border-b border-[#FDE2C4] flex items-start gap-2.5 shrink-0"
            >
              <Moon className="w-4 h-4 text-[#9A3412] shrink-0 mt-0.5" />
              <p className="text-xs text-[#9A3412] leading-relaxed">
                {activeThread.professionalId && activeThread.professionalId !== 'pro-camila'
                  ? activeThread.responseHoursNotice
                  : quietStatus.patientBannerText}
              </p>
            </div>
          )}

          {/* Message Stream */}
          <SmartChatMessageStream
            messages={visibleMessages}
            viewMode={role}
            hasOlderMessages={hasOlderMessages}
            hiddenOlderCount={hiddenOlderCount}
            compact
            onLoadOlderMessages={loadOlderMessages}
            onCardAction={handleCardAction}
            onConvertMessageToTask={handleConvertMessageToTask}
            onSaveMessageToNotebook={handleSaveMessageToNotebook}
          />

          {/* WhatsApp-Style Composer + On-Demand 1-Click Queue & Magnifying Glass Search */}
          <SmartChatComposer
            viewMode={role}
            threadId={activeThread.id}
            patientName={activeThread.patientName}
            professionalName={activeThread.professionalName}
            messages={activeThread.messages}
            templates={state.smartChatTemplates}
            hasSharedDiaryNote={sharedNotePatientIds.has(activeThread.patientId)}
            diaryNotes={!isPro ? state.diaryNotes : undefined}
            allProThreads={isPro ? scopedThreads : undefined}
            sharedNotePatientIds={sharedNotePatientIds}
            onSelectThread={isPro ? handleSelectThread : undefined}
            onInstantReplyToThread={isPro ? handleInstantReplyToThread : undefined}
            onSendText={handleSendText}
            onSendAudio={handleSendAudio}
            onSendAttachment={handleSendAttachment}
            onShareDiaryNoteInChat={!isPro ? handleShareDiaryNoteInChat : undefined}
            onSaveToNotebook={handleSaveToNotebook}
            onSendGamifiedActivity={handleSendGamifiedActivity}
            onSendSchedulingLink={handleSendSchedulingLink}
            onSendConsentReminder={handleSendConsentReminder}
            onAddTemplate={addQuickReplyTemplate}
            onRemoveTemplate={removeQuickReplyTemplate}
          />
        </div>

        {/* COLUMN 3: Collapsible Right Context & Quick Actions Panel (304px <-> 0px) */}
        <div
          data-testid="hub-right-pane"
          data-open={rightPaneOpen ? 'true' : 'false'}
          className={`min-h-0 h-full overflow-hidden shrink-0 border-t lg:border-t-0 border-[#F0F1F6] ${
            rightPaneOpen ? 'lg:block lg:w-[304px]' : 'lg:hidden'
          } ${mobileContextOpen && mobileScreen === 'conversation' ? 'block' : 'hidden'}`}
        >
          <MessagesContextSidebar
            role={role}
            thread={activeThread}
            sessions={state.clinicalSessions}
            sessionAccount={activeSessionAccount}
            completedSessionsCount={completedSessionsCount}
            financials={state.financials}
            notebookItems={notebookItems}
            pendingTasks={patientPendingTasksForThread}
            isQuietNow={isActiveThreadQuiet}
            onClosePanel={() => {
              setRightPaneOpen(false);
              setMobileContextOpen(false);
            }}
            onConfirmSession={handleConfirmSession}
            onQuickReschedule={handleQuickReschedule}
            onSaveQuickAgendaNote={handleSaveToNotebook}
            onTriggerBillingReceipt={handleTriggerBillingReceipt}
            onOpenPrescribeActivity={onOpenPrescribeActivity}
            onOpenPatientRecord={(patientId) => openPatientDetail(patientId)}
            onOpenFullSchedule={() => setProfessionalTab('dashboard')}
            onOpenPatientReceipts={() => {
              setPatientTab('carteira');
              onNotify?.('Abrindo seus Recibos e Declarações (IF-04).');
            }}
            onOpenPatientWallet={() => setPatientTab('carteira')}
            onOpenPatientTask={(taskId) => {
              setActiveTaskId(taskId);
              setPatientTab('atividades');
            }}
            onNotify={onNotify}
          />
        </div>
      </div>
    </section>
  );
};
