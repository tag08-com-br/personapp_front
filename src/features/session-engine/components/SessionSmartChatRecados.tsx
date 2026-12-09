import React, { useMemo, useState } from 'react';
import { ExternalLink, Lock, Send, Sparkles } from 'lucide-react';
import { usePersonapp } from '@/src/app/PersonappContext';

interface SessionSmartChatRecadosProps {
  patientId: string;
  patientName: string;
}

export const SessionSmartChatRecados = React.memo(function SessionSmartChatRecados({
  patientId,
  patientName,
}: SessionSmartChatRecadosProps) {
  const {
    state,
    activeRole,
    activeSessionId,
    sendSmartChatMessage,
    setSelectedClinicalPatientId,
  } = usePersonapp();
  const [draft, setDraft] = useState('');

  const isLiveSession = useMemo(
    () =>
      state.clinicalSessions.find((s) => s.id === activeSessionId)?.status ===
      'em_andamento',
    [state.clinicalSessions, activeSessionId],
  );

  const thread = useMemo(
    () => state.smartChatThreads.find((t) => t.patientId === patientId),
    [state.smartChatThreads, patientId],
  );

  const recentMessages = useMemo(() => {
    const msgs = thread?.messages ?? [];
    return msgs.slice(-6);
  }, [thread?.messages]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!thread || !draft.trim()) return;
    sendSmartChatMessage({
      threadId: thread.id,
      senderRole: activeRole,
      text: draft,
    });
    setDraft('');
  };

  const handleOpenFullChat = () => {
    if (activeRole === 'profissional') {
      setSelectedClinicalPatientId(patientId);
    }
    window.dispatchEvent(
      new CustomEvent('personapp:open-chat-widget', { detail: { patientId } }),
    );
  };

  if (!thread) {
    return (
      <div className="p-4 text-xs text-[#646874]">
        Nenhuma conversa vinculada para {patientName}.
      </div>
    );
  }

  return (
    <div
      data-testid="session-smart-chat-recados"
      className="flex flex-col bg-[#F7F7FA] rounded-2xl overflow-hidden"
    >
      <div className="px-3.5 py-2.5 bg-[#FAFAFC] border-b border-[#F0F1F6] flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#16A34A] min-w-0">
          <Lock className="w-3 h-3 shrink-0" />
          <span className="truncate">
            Chat Inteligente · {activeRole === 'profissional' ? thread.patientName : thread.professionalName}
          </span>
        </div>
        {!isLiveSession && (
          <button
            type="button"
            onClick={handleOpenFullChat}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#141519] hover:underline shrink-0"
          >
            <span>Abrir completo</span>
            <ExternalLink className="w-3 h-3" />
          </button>
        )}
      </div>

      <div className="p-3 space-y-2.5 max-h-[300px] overflow-y-auto">
        {recentMessages.map((msg) => {
          const isMine = msg.senderRole === activeRole;
          const isSystem = msg.senderRole === 'sistema';
          return (
            <div
              key={msg.id}
              className={`flex flex-col ${
                isSystem ? 'items-center' : isMine ? 'items-end' : 'items-start'
              }`}
            >
              <div
                className={`max-w-[90%] rounded-2xl px-3 py-2 text-xs leading-relaxed ${
                  isSystem
                    ? 'bg-[#FFF7ED] border border-[#FDBA74]/60 text-[#9A3412]'
                    : isMine
                      ? 'bg-[#141519] text-white'
                      : 'bg-white border border-[#E6E8EF] text-[#141519]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-0.5 text-[10px] opacity-70">
                  <span className="font-semibold">{msg.senderName}</span>
                  <span>{msg.timestamp}</span>
                </div>
                {msg.text && <p className="whitespace-pre-wrap">{msg.text}</p>}
                {msg.card && (
                  <div
                    className={`mt-1.5 px-2.5 py-1.5 rounded-xl text-[11px] flex items-center gap-1.5 ${
                      isMine
                        ? 'bg-white/10 text-white'
                        : 'bg-[#F7F7FA] border border-[#E6E8EF] text-[#141519]'
                    }`}
                  >
                    <Sparkles className="w-3 h-3 shrink-0" />
                    <span className="font-medium truncate">{msg.card.title}</span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <form
        onSubmit={handleSubmit}
        className="p-2.5 bg-white border-t border-[#E6E8EF] flex items-center gap-2"
      >
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Enviar recado rápido no Chat Inteligente..."
          aria-label="Enviar recado rápido no Chat Inteligente"
          className="flex-1 bg-[#F7F7FA] border border-[#E6E8EF] rounded-full px-3.5 py-2 text-xs text-[#141519] focus:outline-none focus:bg-white focus:border-[#141519]"
        />
        <button
          type="submit"
          disabled={!draft.trim()}
          aria-label="Enviar recado"
          className="w-8 h-8 rounded-full bg-[#141519] text-white flex items-center justify-center hover:bg-[#2a2c34] disabled:opacity-40 transition-colors shrink-0"
        >
          <Send className="w-3.5 h-3.5" />
        </button>
      </form>
    </div>
  );
});
