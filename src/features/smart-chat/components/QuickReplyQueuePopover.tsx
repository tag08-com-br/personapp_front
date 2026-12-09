import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Search,
  Send,
  X,
  Zap,
} from 'lucide-react';
import type { SmartChatThread } from '@/src/entities';
import {
  buildContextualQuickReplies,
  buildUnreadReplyQueue,
} from '@/packages/core/src/index';
import { Avatar } from '@/src/shared/ui';

interface QuickReplyQueuePopoverProps {
  open: boolean;
  threads: SmartChatThread[];
  activeThreadId: string;
  activePatientName: string;
  hasSharedDiaryNote: boolean;
  sharedNotePatientIds?: ReadonlySet<string>;
  onClose: () => void;
  onSelectThread: (threadId: string) => void;
  onInstantReplyToThread: (threadId: string, text: string, patientName: string) => void;
  onInsertDraft: (text: string) => void;
}

const EMPTY_SET: ReadonlySet<string> = new Set();

export function QuickReplyQueuePopover({
  open,
  threads,
  activeThreadId,
  activePatientName,
  hasSharedDiaryNote,
  sharedNotePatientIds = EMPTY_SET,
  onClose,
  onSelectThread,
  onInstantReplyToThread,
  onInsertDraft,
}: QuickReplyQueuePopoverProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [recentSentBanner, setRecentSentBanner] = useState<string | null>(null);

  const queue = useMemo(
    () => buildUnreadReplyQueue({ threads, query: searchQuery }),
    [threads, searchQuery],
  );

  const activePatientReplies = useMemo(
    () =>
      buildContextualQuickReplies({
        hasSharedDiaryNote,
        patientName: activePatientName,
      }),
    [hasSharedDiaryNote, activePatientName],
  );

  if (!open) return null;

  const isSearching = searchQuery.trim().length > 0;

  const handleOneClickReply = (thread: SmartChatThread, fullText: string) => {
    onInstantReplyToThread(thread.id, fullText, thread.patientName);
    setRecentSentBanner(`Respondido para ${thread.patientName}`);
  };

  return (
    <div
      role="dialog"
      aria-label="Fila de respostas rápidas e busca direta de pacientes"
      data-testid="quick-reply-queue-popover"
      className="absolute bottom-full left-0 mb-2.5 w-full sm:w-[440px] max-w-[calc(100vw-2rem)] bg-white rounded-3xl border border-[#E6E8EF] shadow-2xl overflow-hidden z-30"
    >
      {/* Top Header + Direct Magnifying Glass Patient Search */}
      <div className="px-4 pt-3.5 pb-3 bg-[#F7F7FA] border-b border-[#F0F1F6] space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-6 h-6 rounded-full bg-[#141519] text-[#C5F88E] inline-flex items-center justify-center shrink-0">
              <Zap className="w-3.5 h-3.5" />
            </span>
            <div className="min-w-0">
              <p className="font-display font-bold text-xs text-[#141519] truncate">
                Respostas Rápidas &amp; Fila ({queue.totalWaitingCount})
              </p>
              <p className="text-[11px] text-[#646874] truncate">
                Responda quem falou em 1 clique ou busque um paciente
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar fila de respostas rápidas"
            className="w-7 h-7 rounded-full hover:bg-white text-[#646874] hover:text-[#141519] flex items-center justify-center shrink-0 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Direct Magnifying Glass Search Input inside the Bubble */}
        <div className="relative">
          <Search
            aria-hidden="true"
            className="w-4 h-4 text-[#5B3FD6] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            data-testid="quick-queue-search-input"
            placeholder="Buscar paciente para falar direto..."
            aria-label="Buscar paciente para falar direto"
            className="w-full pl-9 pr-8 py-2 rounded-2xl bg-white border border-[#E6E8EF] text-xs text-[#141519] placeholder:text-[#646874] focus:outline-none focus:border-[#141519]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Limpar busca"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#646874] hover:text-[#141519]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Inline Instant Feedback Banner */}
      {recentSentBanner && (
        <div
          data-testid="quick-queue-sent-feedback"
          className="px-4 py-2 bg-[#EAFAD8] text-[#1E4610] text-[11px] font-semibold flex items-center gap-1.5"
        >
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span>{recentSentBanner} · removido da fila</span>
        </div>
      )}

      {/* Body: Either Direct Patient Search Results OR Unread 1-Click Queue */}
      <div className="max-h-[340px] overflow-y-auto divide-y divide-[#F0F1F6]">
        {isSearching ? (
          queue.matchingThreads.length > 0 ? (
            queue.matchingThreads.map((thread) => {
              const isCurrent = thread.id === activeThreadId;
              return (
                <button
                  key={thread.id}
                  type="button"
                  data-testid={`quick-queue-jump-${thread.patientId}`}
                  onClick={() => {
                    onSelectThread(thread.id);
                    setSearchQuery('');
                    onClose();
                  }}
                  className="w-full px-4 py-3 hover:bg-[#F7F7FA] flex items-center justify-between gap-3 text-left transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Avatar
                      src={thread.patientAvatarUrl}
                      name={thread.patientName}
                      sizeClass="w-9 h-9 shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#141519] truncate">
                        {thread.patientName}
                        {isCurrent && (
                          <span className="ml-1.5 text-[10px] font-medium text-[#5B3FD6]">
                            (aberto)
                          </span>
                        )}
                      </p>
                      <p className="text-[11px] text-[#646874] truncate">
                        {thread.packageStatusLabel}
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#141519] text-white text-[11px] font-semibold shrink-0">
                    <span>Falar</span>
                    <ArrowRight className="w-3 h-3" />
                  </span>
                </button>
              );
            })
          ) : (
            <div className="px-4 py-6 text-center text-xs text-[#646874]">
              Nenhum paciente encontrado para &ldquo;{searchQuery}&rdquo;.
            </div>
          )
        ) : (
          <>
            {queue.waitingThreads.length > 0 ? (
              queue.waitingThreads.map((thread) => {
                const lastPatientMsg = [...thread.messages]
                  .reverse()
                  .find((m) => m.senderRole === 'paciente');
                const snippet =
                  lastPatientMsg?.text?.trim() ||
                  (lastPatientMsg?.audio ? 'Mensagem de voz enviada' : 'Aguardando seu retorno');
                const quickOptions = buildContextualQuickReplies({
                  hasSharedDiaryNote: sharedNotePatientIds.has(thread.patientId),
                  patientName: thread.patientName,
                });

                return (
                  <div
                    key={thread.id}
                    data-testid={`quick-queue-item-${thread.patientId}`}
                    className="p-3.5 space-y-2.5 hover:bg-[#FAFBFD] transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <Avatar
                          src={thread.patientAvatarUrl}
                          name={thread.patientName}
                          sizeClass="w-9 h-9 shrink-0 mt-0.5"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="font-display font-bold text-xs text-[#141519] truncate">
                              {thread.patientName}
                            </p>
                            <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-[#141519] text-[#C5F88E] tabular-nums">
                              {thread.unreadByProfessional}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#4B4F5C] line-clamp-2 leading-relaxed mt-0.5">
                            &ldquo;{snippet}&rdquo;
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          onSelectThread(thread.id);
                          onClose();
                        }}
                        className="text-[11px] font-semibold text-[#5B3FD6] hover:underline shrink-0 whitespace-nowrap"
                      >
                        Abrir
                      </button>
                    </div>

                    {/* 1-Click Instant Replies for this waiting patient */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      {quickOptions.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          data-testid={`quick-queue-send-${thread.patientId}-${opt.id}`}
                          onClick={() => handleOneClickReply(thread, opt.fullText)}
                          className="px-2.5 py-1.5 rounded-full bg-[#F7F7FA] hover:bg-[#141519] text-[#141519] hover:text-white text-[11px] font-medium inline-flex items-center gap-1 transition-colors"
                        >
                          <Send className="w-2.5 h-2.5 shrink-0 opacity-75" />
                          <span>{opt.shortLabel}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="p-4 space-y-3">
                <div className="rounded-2xl bg-[#EAFAD8]/60 px-3.5 py-2.5 flex items-center gap-2 text-xs text-[#1E4610] font-medium">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Fila zerada! Todos os pacientes foram respondidos.</span>
                </div>

                <div className="space-y-1.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#646874]">
                    Atalhos para {activePatientName}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {activePatientReplies.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        data-testid={`chat-quick-reply-${opt.id}`}
                        onClick={() => {
                          onInsertDraft(opt.fullText);
                          onClose();
                        }}
                        className="px-3 py-1.5 rounded-full bg-[#F7F7FA] hover:bg-[#EFECFF] hover:text-[#5B3FD6] text-[11px] font-medium text-[#141519] transition-colors"
                      >
                        {opt.shortLabel}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
