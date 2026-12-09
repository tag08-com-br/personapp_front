import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookMarked,
  FileText,
  Mic,
  NotebookPen,
  Paperclip,
  Plus,
  Send,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import type {
  AudioCaptureData,
  ConfidentialDiaryNote,
  SmartChatAttachment,
  SmartChatMessage,
  SmartChatQuickReplyTemplate,
  SmartChatThread,
  UserRole,
} from '@/src/entities';
import {
  buildChatAttachmentMeta,
  evaluateAntiTextSessionGuardrail,
  extractDiaryTitleAndBody,
  LONG_MESSAGE_CHAR_LIMIT,
} from '@/packages/core/src/index';
import { formatDurationClock } from '@/packages/utils/src/index';
import { buildAudioCapturePayload } from '@/src/features/therapeutic-activities/services/mediaCaptureService';

const QuickToolsPopover = lazy(() =>
  import('./QuickToolsPopover').then((m) => ({ default: m.QuickToolsPopover })),
);
const QuickReplyQueuePopover = lazy(() =>
  import('./QuickReplyQueuePopover').then((m) => ({ default: m.QuickReplyQueuePopover })),
);

interface SmartChatComposerProps {
  viewMode: UserRole;
  threadId: string;
  patientName: string;
  professionalName: string;
  messages: SmartChatMessage[];
  templates: SmartChatQuickReplyTemplate[];
  hasSharedDiaryNote?: boolean;
  compact?: boolean;
  showSendLabel?: boolean;
  diaryNotes?: ConfidentialDiaryNote[];
  allProThreads?: SmartChatThread[];
  sharedNotePatientIds?: ReadonlySet<string>;
  onSelectThread?: (threadId: string) => void;
  onInstantReplyToThread?: (threadId: string, text: string, patientName: string) => void;
  onSendText: (text: string) => void;
  onSendAudio: (audio: AudioCaptureData) => void;
  onSendAttachment?: (attachment: SmartChatAttachment, caption?: string) => void;
  onShareDiaryNoteInChat?: (note: ConfidentialDiaryNote) => void;
  onSaveToNotebook: (text: string) => void;
  onSendGamifiedActivity: () => void;
  onSendSchedulingLink: () => void;
  onSendConsentReminder: () => void;
  onAddTemplate: (payload: { title: string; body: string }) => void;
  onRemoveTemplate: (id: string) => void;
}

/**
 * WhatsApp-inspired Composer with generous auto-expanding textarea,
 * unified `+` attachment/tools menu, dynamic Mic <-> Send action button,
 * and on-demand 1-click Queue + Magnifying Glass Search popover for clinicians.
 */
export const SmartChatComposer = React.memo(function SmartChatComposer({
  viewMode,
  threadId,
  patientName,
  professionalName,
  messages,
  templates,
  hasSharedDiaryNote = false,
  diaryNotes,
  allProThreads,
  sharedNotePatientIds,
  onSelectThread,
  onInstantReplyToThread,
  onSendText,
  onSendAudio,
  onSendAttachment,
  onShareDiaryNoteInChat,
  onSaveToNotebook,
  onSendGamifiedActivity,
  onSendSchedulingLink,
  onSendConsentReminder,
  onAddTemplate,
  onRemoveTemplate,
}: SmartChatComposerProps) {
  const [draftText, setDraftText] = useState('');
  const [plusMenuOpen, setPlusMenuOpen] = useState(false);
  const [queuePopoverOpen, setQueuePopoverOpen] = useState(false);
  const [diaryPickerOpen, setDiaryPickerOpen] = useState(false);
  const [pendingAttachment, setPendingAttachment] = useState<SmartChatAttachment | null>(null);
  const [recordingVoice, setRecordingVoice] = useState(false);
  const [voiceSeconds, setVoiceSeconds] = useState(0);

  const timerRef = useRef<number | null>(null);
  const secondsRef = useRef(0);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const isProView = viewMode === 'profissional';

  useEffect(() => {
    secondsRef.current = voiceSeconds;
  }, [voiceSeconds]);

  // Smooth WhatsApp-style auto-expanding textarea (1 comfortable line up to ~5 lines)
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    const maxHeight = 136;
    const nextHeight = Math.min(Math.max(el.scrollHeight, 44), maxHeight);
    el.style.height = `${nextHeight}px`;
    el.style.overflowY = el.scrollHeight > maxHeight ? 'auto' : 'hidden';
  }, [draftText, threadId]);

  const cleanupVoiceHandles = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    recorderRef.current = null;
  };

  useEffect(() => {
    setPlusMenuOpen(false);
    setQueuePopoverOpen(false);
    setDiaryPickerOpen(false);
    setPendingAttachment(null);
    setRecordingVoice(false);
    cleanupVoiceHandles();
  }, [viewMode, threadId]);

  useEffect(() => {
    return () => cleanupVoiceHandles();
  }, []);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const finalizeFile = (dataUrl?: string) => {
      setPendingAttachment(
        buildChatAttachmentMeta({
          fileName: file.name,
          bytes: file.size || 64 * 1024,
          mimeType: file.type,
          dataUrl,
        }),
      );
    };

    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = () => finalizeFile(String(reader.result || ''));
      reader.onerror = () => finalizeFile();
      reader.readAsDataURL(file);
    } else {
      finalizeFile();
    }
  };

  const startVoiceRecording = async () => {
    setPlusMenuOpen(false);
    setQueuePopoverOpen(false);
    setDiaryPickerOpen(false);
    setVoiceSeconds(0);
    chunksRef.current = [];

    if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        streamRef.current = stream;
        if (typeof MediaRecorder !== 'undefined') {
          const recorder = new MediaRecorder(stream);
          recorderRef.current = recorder;
          recorder.ondataavailable = (ev) => {
            if (ev.data.size > 0) chunksRef.current.push(ev.data);
          };
          recorder.start();
        }
      } catch {
        // Safe local fallback when microphone permission is unavailable
      }
    }

    setRecordingVoice(true);
    timerRef.current = window.setInterval(() => {
      setVoiceSeconds((prev) => prev + 1);
    }, 1000);
  };

  const cancelVoiceRecording = () => {
    setRecordingVoice(false);
    setVoiceSeconds(0);
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
    cleanupVoiceHandles();
  };

  const finishAndSendVoice = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    const finalSeconds = Math.max(2, secondsRef.current);
    setRecordingVoice(false);
    setVoiceSeconds(0);

    const finalize = (audioUrl?: string) => {
      onSendAudio(
        buildAudioCapturePayload({
          durationSeconds: finalSeconds,
          blockTitle: isProView ? `Orientação em voz para ${patientName}` : 'Recado rápido em voz',
          audioUrl,
        }),
      );
    };

    const recorder = recorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.onload = () => finalize(String(reader.result || ''));
        reader.onerror = () => finalize();
        reader.readAsDataURL(blob);
      };
      recorder.stop();
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      recorderRef.current = null;
    } else {
      cleanupVoiceHandles();
      finalize();
    }
  };

  const guardrail = useMemo(
    () =>
      isProView
        ? {
            shouldShowGuardrail: false,
            draftExceedsLimit: false,
            draftCharCount: 0,
            consecutivePatientMessages: 0,
            suggestionCopy: '',
          }
        : evaluateAntiTextSessionGuardrail({
            draftText,
            messages,
          }),
    [isProView, draftText, messages],
  );

  const waitingQueueCount = useMemo(
    () => (allProThreads ?? []).filter((t) => t.unreadByProfessional > 0).length,
    [allProThreads],
  );

  const canSend = Boolean(draftText.trim() || pendingAttachment);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pendingAttachment && onSendAttachment) {
      onSendAttachment(pendingAttachment, draftText.trim() || undefined);
      setPendingAttachment(null);
      setDraftText('');
      return;
    }
    if (!draftText.trim()) return;
    onSendText(draftText);
    setDraftText('');
  };

  const handleSaveDraft = () => {
    const contentToSave =
      draftText.trim() ||
      [...messages].reverse().find((m) => m.senderRole === 'paciente')?.text ||
      '';
    if (!contentToSave) return;
    onSaveToNotebook(contentToSave);
    setDraftText('');
  };

  const triggerFilePicker = () => {
    fileInputRef.current?.click();
  };

  return (
    <>
      {!isProView && guardrail.shouldShowGuardrail && (
        <div
          data-testid="anti-session-composer-guardrail"
          className="mx-4 mt-3 rounded-2xl bg-[#EFECFF] border border-[#C7B8FF] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-2.5">
            <BookMarked className="w-4 h-4 text-[#5B3FD6] shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <p className="text-xs font-semibold text-[#141519]">
                {guardrail.suggestionCopy}
              </p>
              <p className="text-[11px] text-[#4B4F5C]">
                {guardrail.draftExceedsLimit
                  ? `Seu texto passou de ${LONG_MESSAGE_CHAR_LIMIT} caracteres (${guardrail.draftCharCount}).`
                  : `Você enviou ${guardrail.consecutivePatientMessages} mensagens seguidas sem resposta.`}{' '}
                Guardar no caderno garante que vocês conversem com calma na sessão.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleSaveDraft}
            className="px-4 py-2 rounded-full bg-[#5B3FD6] text-white text-xs font-semibold hover:bg-[#4c32bc] transition-colors whitespace-nowrap shrink-0"
          >
            Salvar no Caderno da Próxima Sessão
          </button>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="px-3.5 py-3 border-t border-[#F0F1F6] bg-white relative shrink-0"
      >
        <input
          ref={fileInputRef}
          type="file"
          data-testid="chat-file-input"
          accept=".pdf,.doc,.docx,.txt,image/*"
          onChange={handleFileChange}
          className="hidden"
        />

        {/* Professional Unified + Popover (Attach File + Clinical Tools + Templates) */}
        {isProView && plusMenuOpen && (
          <Suspense fallback={null}>
            <QuickToolsPopover
              open={plusMenuOpen}
              templates={templates}
              onClose={() => setPlusMenuOpen(false)}
              onPickFile={onSendAttachment ? triggerFilePicker : undefined}
              onSendGamifiedActivity={onSendGamifiedActivity}
              onSendSchedulingLink={onSendSchedulingLink}
              onSendConsentReminder={onSendConsentReminder}
              onSelectTemplate={(body) => setDraftText(body)}
              onAddTemplate={onAddTemplate}
              onRemoveTemplate={onRemoveTemplate}
            />
          </Suspense>
        )}

        {/* Professional 1-Click Unread Queue + Magnifying Glass Search Popover */}
        {isProView && queuePopoverOpen && allProThreads && onSelectThread && onInstantReplyToThread && (
          <Suspense fallback={null}>
            <QuickReplyQueuePopover
              open={queuePopoverOpen}
              threads={allProThreads}
              activeThreadId={threadId}
              activePatientName={patientName}
              hasSharedDiaryNote={hasSharedDiaryNote}
              sharedNotePatientIds={sharedNotePatientIds}
              onClose={() => setQueuePopoverOpen(false)}
              onSelectThread={onSelectThread}
              onInstantReplyToThread={onInstantReplyToThread}
              onInsertDraft={(text) => setDraftText(text)}
            />
          </Suspense>
        )}

        {/* Patient Unified + Menu Popover (Attach File + IF-06 Confidential Diary Note) */}
        {!isProView && plusMenuOpen && (
          <div
            role="dialog"
            aria-label="Opções de anexo e compartilhamento"
            data-testid="patient-plus-menu-popover"
            className="absolute bottom-full left-3 mb-2.5 w-72 bg-white rounded-3xl border border-[#E6E8EF] shadow-xl p-2 z-30 space-y-1"
          >
            {onSendAttachment && (
              <button
                type="button"
                data-testid="chat-attach-file-btn"
                onClick={() => {
                  setPlusMenuOpen(false);
                  triggerFilePicker();
                }}
                className="w-full p-2.5 rounded-2xl hover:bg-[#F7F7FA] flex items-center gap-3 text-left transition-colors"
              >
                <span className="w-9 h-9 rounded-xl bg-[#EAFAD8] text-[#1E4610] flex items-center justify-center shrink-0">
                  <Paperclip className="w-4 h-4" />
                </span>
                <div>
                  <p className="text-xs font-semibold text-[#141519]">Anexar arquivo</p>
                  <p className="text-[11px] text-[#646874]">PDF, exame ou imagem</p>
                </div>
              </button>
            )}

            {diaryNotes && onShareDiaryNoteInChat && (
              <button
                type="button"
                data-testid="chat-share-diary-btn"
                onClick={() => {
                  setPlusMenuOpen(false);
                  setDiaryPickerOpen(true);
                }}
                className="w-full p-2.5 rounded-2xl hover:bg-[#F7F7FA] flex items-center gap-3 text-left transition-colors"
              >
                <span className="w-9 h-9 rounded-xl bg-[#EFECFF] text-[#5B3FD6] flex items-center justify-center shrink-0">
                  <NotebookPen className="w-4 h-4" />
                </span>
                <div>
                  <p className="text-xs font-semibold text-[#141519]">Nota do Diário (IF-06)</p>
                  <p className="text-[11px] text-[#646874]">Compartilhamento pontual</p>
                </div>
              </button>
            )}
          </div>
        )}

        {/* Patient IF-06 Punctual Diary Sharing Picker */}
        {!isProView && diaryPickerOpen && diaryNotes && onShareDiaryNoteInChat && (
          <div
            data-testid="chat-diary-share-popover"
            className="absolute bottom-full left-3 right-3 mb-2.5 rounded-3xl bg-white border border-[#E6E8EF] shadow-xl overflow-hidden z-30"
          >
            <div className="px-4 py-2.5 bg-[#F7F7FA] border-b border-[#F0F1F6] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <NotebookPen className="w-3.5 h-3.5 text-[#5B3FD6] shrink-0" />
                <span className="text-xs font-bold text-[#141519] truncate">
                  Compartilhar nota do Diário (IF-06)
                </span>
              </div>
              <button
                type="button"
                onClick={() => setDiaryPickerOpen(false)}
                aria-label="Fechar seletor de notas do diário"
                className="w-6 h-6 rounded-full hover:bg-white flex items-center justify-center text-[#646874]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="max-h-56 overflow-y-auto divide-y divide-[#F0F1F6]">
              {diaryNotes.length === 0 ? (
                <p className="px-4 py-4 text-xs text-[#646874]">
                  Você ainda não tem notas salvas no Diário Confidencial.
                </p>
              ) : (
                diaryNotes.slice(0, 5).map((note) => {
                  const { title, body } = extractDiaryTitleAndBody(note.content);
                  return (
                    <div
                      key={note.id}
                      className="px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-[#F7F7FA] transition-colors"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-[#141519] truncate">{title}</p>
                        <p className="text-[11px] text-[#646874] truncate">
                          {body || note.updatedAtLabel}
                        </p>
                      </div>
                      <button
                        type="button"
                        data-testid={`chat-share-diary-item-${note.id}`}
                        onClick={() => {
                          onShareDiaryNoteInChat(note);
                          setDiaryPickerOpen(false);
                        }}
                        className="px-3 py-1.5 rounded-full bg-[#141519] text-white text-[11px] font-semibold hover:bg-[#2a2c34] whitespace-nowrap shrink-0"
                      >
                        Enviar nota
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {recordingVoice ? (
          <div
            data-testid="chat-voice-recording-bar"
            className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-2xl bg-[#FFFDF9] border border-[#FFD29D]"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-2.5 h-2.5 rounded-full bg-[#DC2626] animate-pulse shrink-0" />
              <span className="text-xs font-semibold text-[#141519] truncate">
                Gravando recado de voz
              </span>
              <span className="font-mono text-xs tabular-nums text-[#646874]">
                {formatDurationClock(voiceSeconds)}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={cancelVoiceRecording}
                aria-label="Cancelar áudio"
                className="w-9 h-9 rounded-full bg-white border border-[#E6E8EF] text-[#646874] hover:text-[#DC2626] flex items-center justify-center transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={finishAndSendVoice}
                data-testid="chat-voice-send-btn"
                className="px-4 py-2 rounded-full bg-[#141519] text-white text-xs font-semibold hover:bg-[#2a2c34] inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Enviar áudio</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            {/* Staged Attachment Preview */}
            {pendingAttachment && (
              <div
                data-testid="chat-staged-attachment"
                className="flex items-center justify-between gap-2 px-3 py-2 rounded-2xl bg-[#EFECFF] text-[#141519]"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <FileText className="w-4 h-4 text-[#5B3FD6] shrink-0" />
                  <span className="text-xs font-semibold truncate">{pendingAttachment.name}</span>
                  <span className="font-mono text-[10px] text-[#5B3FD6] shrink-0">
                    {pendingAttachment.sizeLabel}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setPendingAttachment(null)}
                  aria-label="Remover anexo"
                  className="w-6 h-6 rounded-full hover:bg-white/70 flex items-center justify-center text-[#5B3FD6] shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Clean WhatsApp Single-Row Input Bar */}
            <div className="flex items-end gap-2">
              {/* Single Unified + Button (Attachments + Tools / Diary Share) */}
              <button
                type="button"
                onClick={() => {
                  setQueuePopoverOpen(false);
                  setDiaryPickerOpen(false);
                  setPlusMenuOpen((prev) => !prev);
                }}
                aria-label={isProView ? 'Anexar ou abrir ferramentas rápidas' : 'Anexar arquivo ou nota do diário'}
                aria-expanded={plusMenuOpen}
                title={isProView ? 'Anexar arquivo e ferramentas rápidas' : 'Anexar arquivo ou Nota do Diário'}
                data-testid="pro-quick-tools-btn"
                className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                  plusMenuOpen
                    ? 'bg-[#141519] text-white'
                    : 'bg-[#F7F7FA] text-[#141519] hover:bg-[#ECEEF4]'
                }`}
              >
                <Plus className={`w-5 h-5 transition-transform duration-150 ${plusMenuOpen ? 'rotate-45' : ''}`} />
              </button>

              {/* Professional 1-Click Queue + Magnifying Glass Patient Search Trigger */}
              {isProView && allProThreads && onSelectThread && onInstantReplyToThread && (
                <button
                  type="button"
                  onClick={() => {
                    setPlusMenuOpen(false);
                    setQueuePopoverOpen((prev) => !prev);
                  }}
                  aria-label="Respostas rápidas da fila e busca direta de paciente"
                  aria-expanded={queuePopoverOpen}
                  title="Respostas rápidas em 1 clique e buscar paciente"
                  data-testid="chat-quick-queue-btn"
                  className={`relative h-11 px-3 rounded-full inline-flex items-center gap-1.5 text-xs font-semibold shrink-0 transition-colors ${
                    queuePopoverOpen
                      ? 'bg-[#5B3FD6] text-white'
                      : waitingQueueCount > 0
                        ? 'bg-[#EFECFF] text-[#5B3FD6] hover:bg-[#E1DAFF]'
                        : 'bg-[#F7F7FA] text-[#4B4F5C] hover:bg-[#ECEEF4] hover:text-[#141519]'
                  }`}
                >
                  <Zap className="w-4 h-4 shrink-0" />
                  {waitingQueueCount > 0 && (
                    <span
                      data-testid="chat-quick-queue-badge"
                      className={`font-mono text-[10px] font-bold min-w-[18px] h-[18px] px-1 rounded-full tabular-nums inline-flex items-center justify-center ${
                        queuePopoverOpen
                          ? 'bg-white text-[#5B3FD6]'
                          : 'bg-[#141519] text-[#C5F88E]'
                      }`}
                    >
                      {waitingQueueCount}
                    </span>
                  )}
                </button>
              )}

              {/* Generous Auto-Expanding WhatsApp Textarea */}
              <div className="flex-1 min-w-0">
                <textarea
                  ref={textareaRef}
                  rows={1}
                  value={draftText}
                  onChange={(e) => setDraftText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSubmit(e);
                    }
                  }}
                  placeholder={
                    isProView
                      ? `Digite uma mensagem para ${patientName}...`
                      : `Mensagem para ${professionalName}...`
                  }
                  aria-label="Campo de mensagem do chat clínico"
                  data-testid="chat-message-input"
                  className="w-full px-4 py-2.5 rounded-2xl bg-[#F7F7FA] border border-[#E6E8EF] text-sm leading-snug text-[#141519] placeholder:text-[#646874] focus:outline-none focus:bg-white focus:border-[#141519] resize-none transition-colors block min-h-[44px]"
                />
                {!isProView && draftText.trim().length > 300 && (
                  <div className="flex justify-end mt-1">
                    <span
                      className={`font-mono text-[11px] tabular-nums ${
                        draftText.trim().length > LONG_MESSAGE_CHAR_LIMIT
                          ? 'text-[#5B3FD6] font-semibold'
                          : 'text-[#646874]'
                      }`}
                    >
                      {draftText.trim().length}/{LONG_MESSAGE_CHAR_LIMIT} caracteres sugeridos
                    </span>
                  </div>
                )}
              </div>

              {/* WhatsApp Signature Dynamic Action Button: Mic when empty -> Send when typing/attached */}
              {canSend ? (
                <button
                  type="submit"
                  aria-label="Enviar mensagem"
                  title="Enviar mensagem (Enter)"
                  data-testid="chat-send-btn"
                  className="w-11 h-11 rounded-full bg-[#141519] text-white hover:bg-[#2a2c34] active:scale-95 flex items-center justify-center shrink-0 transition-all"
                >
                  <Send className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={startVoiceRecording}
                  aria-label="Gravar mensagem de voz rápida"
                  title="Gravar recado de voz"
                  data-testid="chat-voice-record-btn"
                  className="w-11 h-11 rounded-full bg-[#F7F7FA] text-[#141519] hover:bg-[#141519] hover:text-white active:scale-95 flex items-center justify-center shrink-0 transition-all"
                >
                  <Mic className="w-5 h-5" />
                </button>
              )}
            </div>
          </div>
        )}
      </form>
    </>
  );
});
