import React, { useEffect, useRef } from 'react';
import {
  BookMarked,
  CheckCheck,
  CheckCircle2,
  FileText,
  Image as ImageIcon,
  NotebookPen,
  Sparkles,
} from 'lucide-react';
import type { SmartChatMessage, UserRole } from '@/src/entities';
import { isLongPatientMessage } from '@/packages/core/src/index';
import { MinimalAudioPlayer } from '@/src/features/therapeutic-activities/components/MinimalAudioPlayer';
import { SmartChatInteractiveCardView } from './SmartChatInteractiveCardView';

interface SmartChatMessageItemProps {
  msg: SmartChatMessage;
  viewMode: UserRole;
  onCardAction: (messageId: string, cardKind?: string, cardTitle?: string) => void;
  onConvertMessageToTask: (messageId: string) => void;
  onSaveMessageToNotebook: (messageId: string, text: string) => void;
}

const SmartChatMessageItem = React.memo(function SmartChatMessageItem({
  msg,
  viewMode,
  onCardAction,
  onConvertMessageToTask,
  onSaveMessageToNotebook,
}: SmartChatMessageItemProps) {
  const isProView = viewMode === 'profissional';
  const isSystem = msg.senderRole === 'sistema' || msg.isAutoReply;
  const isOwn =
    !isSystem &&
    ((isProView && msg.senderRole === 'profissional') ||
      (!isProView && msg.senderRole === 'paciente'));
  const showLongPrompt = !isProView && isLongPatientMessage(msg);
  const canBridgeToPlan =
    isProView &&
    msg.senderRole === 'paciente' &&
    (msg.text.trim().length > 0 ||
      Boolean(msg.audio) ||
      Boolean(msg.sharedDiaryNote) ||
      Boolean(msg.attachment));
  const bridgeExcerpt =
    msg.text.trim() ||
    msg.sharedDiaryNote?.excerpt ||
    msg.audio?.transcript ||
    (msg.attachment ? `Anexo compartilhado: ${msg.attachment.name}` : '');

  if (isSystem) {
    return (
      <div
        data-testid="out-of-office-autoreply"
        className="mx-auto max-w-md rounded-2xl bg-[#FFF7ED] border border-[#FDBA74] px-4 py-3 text-center space-y-1"
      >
        <p className="text-[11px] font-semibold text-[#9A3412]">
          {msg.senderName} · {msg.timestamp}
        </p>
        <p className="text-xs text-[#4B4F5C] leading-relaxed">{msg.text}</p>
      </div>
    );
  }

  return (
    <div className={`flex flex-col ${isOwn ? 'items-end' : 'items-start'}`}>
      <div
        className={`max-w-[88%] sm:max-w-[82%] rounded-3xl px-4 py-3 text-sm leading-relaxed shadow-2xs ${
          isOwn
            ? 'bg-[#141519] text-white rounded-br-md'
            : 'bg-white text-[#141519] border border-[#E6E8EF] rounded-bl-md'
        }`}
      >
        <div className="flex items-center justify-between gap-3 mb-1">
          <span
            className={`text-[11px] font-semibold ${
              isOwn ? 'text-white/75' : 'text-[#646874]'
            }`}
          >
            {msg.senderName}
          </span>
          <span
            className={`inline-flex items-center gap-1 font-mono text-[10px] tabular-nums ${
              isOwn ? 'text-white/70' : 'text-[#646874]'
            }`}
          >
            <span>{msg.timestamp}</span>
            {isOwn && (
              <CheckCheck
                aria-label={
                  msg.deliveryStatus === 'entregue'
                    ? 'Mensagem entregue'
                    : 'Mensagem lida'
                }
                className={`w-3.5 h-3.5 shrink-0 ${
                  msg.deliveryStatus === 'entregue' ? 'text-white/55' : 'text-[#B8F57B]'
                }`}
              />
            )}
          </span>
        </div>

        {msg.text && <p className="whitespace-pre-line">{msg.text}</p>}

        {msg.sharedDiaryNote && (
          <div
            data-testid={`chat-shared-diary-${msg.id}`}
            className={`mt-2 rounded-2xl px-3 py-2.5 space-y-1 ${
              isOwn ? 'bg-white/10 text-white' : 'bg-[#EFECFF] text-[#141519]'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className={`inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide ${
                  isOwn ? 'text-[#D6F9A7]' : 'text-[#5B3FD6]'
                }`}
              >
                <NotebookPen className="w-3 h-3 shrink-0" />
                <span>Nota do Diário (IF-06)</span>
              </span>
              {msg.sharedDiaryNote.moodLabel && (
                <span
                  className={`text-[10px] font-medium ${
                    isOwn ? 'text-white/75' : 'text-[#4B4F5C]'
                  }`}
                >
                  {msg.sharedDiaryNote.moodLabel}
                </span>
              )}
            </div>
            <p className="text-xs font-semibold">{msg.sharedDiaryNote.title}</p>
            <p
              className={`text-xs leading-relaxed line-clamp-3 ${
                isOwn ? 'text-white/85' : 'text-[#4B4F5C]'
              }`}
            >
              {msg.sharedDiaryNote.excerpt}
            </p>
          </div>
        )}

        {msg.attachment && (
          <div
            data-testid={`chat-attachment-${msg.id}`}
            className={`mt-2 rounded-2xl px-3 py-2.5 space-y-2 ${
              isOwn ? 'bg-white/10 text-white' : 'bg-[#F7F7FA] text-[#141519]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <div
                className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                  isOwn ? 'bg-white/15 text-[#D6F9A7]' : 'bg-[#EFECFF] text-[#5B3FD6]'
                }`}
              >
                {msg.attachment.kind === 'imagem' ? (
                  <ImageIcon className="w-4 h-4" />
                ) : (
                  <FileText className="w-4 h-4" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold truncate">{msg.attachment.name}</p>
                <p
                  className={`font-mono text-[10px] tabular-nums ${
                    isOwn ? 'text-white/70' : 'text-[#646874]'
                  }`}
                >
                  {msg.attachment.kind.toUpperCase()} · {msg.attachment.sizeLabel}
                </p>
              </div>
            </div>
            {msg.attachment.kind === 'imagem' && msg.attachment.dataUrl && (
              <img
                src={msg.attachment.dataUrl}
                alt={msg.attachment.name}
                className="w-full max-h-44 object-cover rounded-xl"
              />
            )}
          </div>
        )}

        {msg.audio && (
          <div className={isOwn ? 'mt-2 rounded-2xl bg-white text-[#141519] p-1' : 'mt-2'}>
            <MinimalAudioPlayer audio={msg.audio} />
          </div>
        )}

        {msg.card && (
          <SmartChatInteractiveCardView
            card={msg.card}
            viewerRole={viewMode}
            onAction={() => onCardAction(msg.id, msg.card?.kind, msg.card?.title)}
          />
        )}
      </div>

      {/* IF-05: Chat -> Plan Bridge for Professional View */}
      {canBridgeToPlan && (
        <div className="mt-1.5 flex flex-wrap items-center gap-3 px-1">
          {msg.savedToSessionNotebook ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1E4610]">
              <CheckCircle2 className="w-3 h-3" />
              <span>Salvo na pauta da próxima sessão</span>
            </span>
          ) : (
            <button
              type="button"
              onClick={() => onSaveMessageToNotebook(msg.id, bridgeExcerpt)}
              data-testid={`chat-save-agenda-${msg.id}`}
              className="text-[11px] font-semibold text-[#141519] hover:text-[#5B3FD6] hover:underline inline-flex items-center gap-1 transition-colors"
            >
              <BookMarked className="w-3 h-3" />
              <span>Salvar como pauta da próxima sessão</span>
            </button>
          )}

          {msg.convertedToTaskId ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#5B3FD6]">
              <Sparkles className="w-3 h-3" />
              <span>Atividade criada no plano</span>
            </span>
          ) : (
            <button
              type="button"
              onClick={() => onConvertMessageToTask(msg.id)}
              data-testid={`chat-create-task-${msg.id}`}
              className="text-[11px] font-semibold text-[#5B3FD6] hover:underline inline-flex items-center gap-1 transition-colors"
            >
              <Sparkles className="w-3 h-3" />
              <span>Criar atividade a partir desta mensagem</span>
            </button>
          )}
        </div>
      )}

      {showLongPrompt && (
        <div
          data-testid="anti-session-message-card"
          className="mt-2 max-w-[88%] sm:max-w-[82%] rounded-2xl bg-[#F8FDF2] border border-[#CDEEA5] p-3.5 space-y-2.5"
        >
          <div className="flex items-start gap-2.5">
            <BookMarked className="w-4 h-4 text-[#1E4610] shrink-0 mt-0.5" />
            <p className="text-xs text-[#141519] leading-relaxed">
              Parece que você tem algo importante para aprofundar. Que tal salvar isso como uma nota para a próxima sessão?
            </p>
          </div>

          {msg.savedToSessionNotebook ? (
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#16A34A]">
              <CheckCircle2 className="w-4 h-4" />
              <span>Salvo no Caderno da Próxima Sessão</span>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onSaveMessageToNotebook(msg.id, msg.text)}
              className="px-4 py-2 rounded-full bg-[#141519] text-white text-xs font-semibold hover:bg-[#2a2c34] transition-colors"
            >
              Salvar no Caderno da Próxima Sessão
            </button>
          )}
        </div>
      )}
    </div>
  );
});

interface SmartChatMessageStreamProps {
  messages: SmartChatMessage[];
  viewMode: UserRole;
  hasOlderMessages: boolean;
  hiddenOlderCount: number;
  compact?: boolean;
  onLoadOlderMessages: () => void;
  onCardAction: (messageId: string, cardKind?: string, cardTitle?: string) => void;
  onConvertMessageToTask: (messageId: string) => void;
  onSaveMessageToNotebook: (messageId: string, text: string) => void;
}

export const SmartChatMessageStream = React.memo(function SmartChatMessageStream({
  messages,
  viewMode,
  hasOlderMessages,
  hiddenOlderCount,
  compact = false,
  onLoadOlderMessages,
  onCardAction,
  onConvertMessageToTask,
  onSaveMessageToNotebook,
}: SmartChatMessageStreamProps) {
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages.length]);

  return (
    <div
      className={`${
        compact
          ? 'flex-1 min-h-0 p-3.5 space-y-3 overflow-y-auto bg-[#F5F6FA]'
          : 'p-4 sm:p-5 space-y-3.5 max-h-[410px] overflow-y-auto bg-[#F5F6FA]'
      }`}
    >
      {hasOlderMessages && (
        <div className="flex justify-center pb-1">
          <button
            type="button"
            onClick={onLoadOlderMessages}
            className="px-3.5 py-1.5 rounded-full bg-white border border-[#E6E8EF] hover:border-[#141519] text-[11px] font-medium text-[#4B4F5C] transition-colors"
          >
            Carregar mais ({hiddenOlderCount} mensagens anteriores)
          </button>
        </div>
      )}

      {messages.map((msg) => (
        <SmartChatMessageItem
          key={msg.id}
          msg={msg}
          viewMode={viewMode}
          onCardAction={onCardAction}
          onConvertMessageToTask={onConvertMessageToTask}
          onSaveMessageToNotebook={onSaveMessageToNotebook}
        />
      ))}
      <div ref={messagesEndRef} />
    </div>
  );
});
