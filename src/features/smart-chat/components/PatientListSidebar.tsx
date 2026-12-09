import React, { useMemo, useState } from 'react';
import { NotebookPen, Search } from 'lucide-react';
import type { SmartChatThread } from '@/src/entities';
import {
  classifyChatConsumption,
  filterSmartChatThreadsByTriage,
  formatConsumedMinutesLabel,
  type ChatTriageFilter,
} from '@/packages/core/src/index';
import { paginateItems } from '@/src/shared/api/memoryQueryCache';
import { Avatar } from '@/src/shared/ui';

interface PatientListRowProps {
  thread: SmartChatThread;
  active: boolean;
  hasSharedNote: boolean;
  onSelect: (threadId: string) => void;
}

const PatientListRow = React.memo(function PatientListRow({
  thread,
  active,
  hasSharedNote,
  onSelect,
}: PatientListRowProps) {
  const consumption = useMemo(
    () => classifyChatConsumption(thread.monthlyConsumedMinutes),
    [thread.monthlyConsumedMinutes],
  );
  const tierColor =
    consumption.tier === 'alto'
      ? 'text-[#DC2626]'
      : consumption.tier === 'moderado'
        ? 'text-[#D97706]'
        : 'text-[#16A34A]';

  const lastMessage = thread.messages[thread.messages.length - 1];
  const lastPreview =
    lastMessage?.text?.trim() ||
    (lastMessage?.sharedDiaryNote
      ? `Nota do Diário: ${lastMessage.sharedDiaryNote.title}`
      : lastMessage?.attachment
        ? `Anexo: ${lastMessage.attachment.name}`
        : lastMessage?.audio
          ? 'Mensagem de voz'
          : lastMessage?.card?.title ?? thread.packageStatusLabel);

  const shortTimestamp = lastMessage?.timestamp
    ? lastMessage.timestamp.replace('Hoje · ', '').replace('Ontem · ', 'Ontem ')
    : '';

  return (
    <button
      type="button"
      onClick={() => onSelect(thread.id)}
      data-testid={`chat-thread-row-${thread.patientId}`}
      className={`w-full text-left px-3 py-3 transition-colors flex items-start gap-2.5 ${
        active ? 'bg-[#F7F7FA]' : 'bg-white hover:bg-[#F7F7FA]/80'
      }`}
    >
      <Avatar
        src={thread.patientAvatarUrl}
        name={thread.patientName}
        sizeClass="w-9 h-9 shrink-0 mt-0.5"
      />

      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex items-center justify-between gap-1.5">
          <p className="font-display font-bold text-xs text-[#141519] truncate">
            {thread.patientName}
          </p>
          <div className="flex items-center gap-1 shrink-0">
            {shortTimestamp && (
              <span className="font-mono text-[10px] text-[#646874] tabular-nums">
                {shortTimestamp}
              </span>
            )}
            {thread.unreadByProfessional > 0 && (
              <span className="font-mono text-[10px] font-bold min-w-[17px] h-[17px] px-1 rounded-full bg-[#141519] text-[#C5F88E] tabular-nums inline-flex items-center justify-center">
                {thread.unreadByProfessional}
              </span>
            )}
          </div>
        </div>

        <p className="text-[11px] text-[#646874] truncate">{lastPreview}</p>

        <div className="flex items-center justify-between gap-1.5 text-[10px]">
          <div className="flex items-center gap-1 min-w-0 overflow-hidden">
            <span className={`font-semibold truncate ${tierColor}`}>{consumption.label}</span>
            {hasSharedNote && (
              <span
                title="Possui nota compartilhada do Diário"
                className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#EFECFF] text-[#5B3FD6] font-semibold shrink-0"
              >
                <NotebookPen className="w-2.5 h-2.5" />
                <span>IF-06</span>
              </span>
            )}
          </div>
          <span className="font-mono tabular-nums text-[#646874] shrink-0">
            {formatConsumedMinutesLabel(thread.monthlyConsumedMinutes)}/mês
          </span>
        </div>
      </div>
    </button>
  );
});

interface PatientListSidebarProps {
  threads: SmartChatThread[];
  activeThreadId: string;
  sharedNotePatientIds?: ReadonlySet<string>;
  onSelectThread: (threadId: string) => void;
  embedded?: boolean;
}

const PAGE_SIZE = 6;
const EMPTY_SET: ReadonlySet<string> = new Set();

export const PatientListSidebar = React.memo(function PatientListSidebar({
  threads,
  activeThreadId,
  sharedNotePatientIds = EMPTY_SET,
  onSelectThread,
  embedded = false,
}: PatientListSidebarProps) {
  const [query, setQuery] = useState('');
  const [triageFilter, setTriageFilter] = useState<ChatTriageFilter>('todas');
  const [visibleLimit, setVisibleLimit] = useState(PAGE_SIZE);

  const counts = useMemo(
    () => ({
      todas: threads.length,
      nao_lidas: threads.filter((t) => t.unreadByProfessional > 0).length,
      notas_compartilhadas: threads.filter((t) => sharedNotePatientIds.has(t.patientId)).length,
    }),
    [threads, sharedNotePatientIds],
  );

  const filteredThreads = useMemo(
    () =>
      filterSmartChatThreadsByTriage({
        threads,
        filter: triageFilter,
        sharedNotePatientIds,
        query,
      }),
    [threads, triageFilter, sharedNotePatientIds, query],
  );

  const page = useMemo(
    () => paginateItems(filteredThreads, visibleLimit),
    [filteredThreads, visibleLimit],
  );

  const FILTERS: Array<{ id: ChatTriageFilter; label: string; count: number }> = [
    { id: 'todas', label: 'Todos', count: counts.todas },
    { id: 'nao_lidas', label: 'Não lidas', count: counts.nao_lidas },
    {
      id: 'notas_compartilhadas',
      label: 'Notas Compartilhadas',
      count: counts.notas_compartilhadas,
    },
  ];

  return (
    <aside
      aria-label="Lista de pacientes no chat clínico"
      data-testid="pro-patient-list"
      className={
        embedded
          ? 'bg-white flex flex-col h-full'
          : 'bg-white rounded-3xl border border-[#E6E8EF] overflow-hidden flex flex-col h-full'
      }
    >
      <div className="px-3.5 pt-3 pb-2.5 border-b border-[#F0F1F6] space-y-2.5 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display font-bold text-[11px] uppercase tracking-wide text-[#646874]">
            Conversas ({threads.length})
          </h2>
          <span className="text-[10px] text-[#646874]">Monitor oculto ativo</span>
        </div>

        {/* Triage Filter Pills */}
        <div
          role="tablist"
          aria-label="Filtros de triagem de conversas"
          data-testid="chat-triage-filters"
          className="flex flex-wrap items-center gap-1"
        >
          {FILTERS.map((f) => {
            const active = triageFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={active}
                data-testid={`chat-filter-${f.id}`}
                onClick={() => {
                  setTriageFilter(f.id);
                  setVisibleLimit(PAGE_SIZE);
                }}
                className={`px-2.5 py-1 rounded-full text-[10px] font-semibold transition-colors inline-flex items-center gap-1 whitespace-nowrap ${
                  active
                    ? 'bg-[#141519] text-white'
                    : 'bg-[#F7F7FA] text-[#4B4F5C] hover:bg-[#ECEEF4] hover:text-[#141519]'
                }`}
              >
                <span>{f.label}</span>
                <span
                  className={`font-mono text-[9px] tabular-nums ${
                    active ? 'text-[#D6F9A7]' : 'text-[#646874]'
                  }`}
                >
                  {f.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#646874] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setVisibleLimit(PAGE_SIZE);
            }}
            placeholder="Buscar paciente..."
            aria-label="Buscar paciente na lista de conversas"
            className="w-full pl-8 pr-3 py-1.5 rounded-2xl bg-[#F7F7FA] text-xs text-[#141519] placeholder:text-[#646874] focus:outline-none focus:ring-1 focus:ring-[#141519]"
          />
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-[#F0F1F6]">
        {page.visibleItems.map((thread) => (
          <PatientListRow
            key={thread.id}
            thread={thread}
            active={thread.id === activeThreadId}
            hasSharedNote={sharedNotePatientIds.has(thread.patientId)}
            onSelect={onSelectThread}
          />
        ))}
        {page.visibleItems.length === 0 && (
          <div className="px-4 py-8 text-center text-xs text-[#646874]">
            Nenhuma conversa corresponde a este filtro.
          </div>
        )}
        {page.hasMore && (
          <div className="p-3">
            <button
              type="button"
              onClick={() => setVisibleLimit((prev) => prev + PAGE_SIZE)}
              className="w-full py-2 rounded-full bg-[#F7F7FA] hover:bg-[#ECEEF4] text-xs font-medium text-[#141519] transition-colors"
            >
              Carregar mais ({page.remainingCount})
            </button>
          </div>
        )}
      </div>
    </aside>
  );
});
