import React, { useState } from 'react';
import {
  CalendarCheck,
  ChevronLeft,
  FileSignature,
  MessageSquareText,
  Paperclip,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { SmartChatQuickReplyTemplate } from '@/src/entities';

interface QuickToolsPopoverProps {
  open: boolean;
  templates: SmartChatQuickReplyTemplate[];
  onClose: () => void;
  onPickFile?: () => void;
  onSendGamifiedActivity: () => void;
  onSendSchedulingLink: () => void;
  onSendConsentReminder: () => void;
  onSelectTemplate: (body: string) => void;
  onAddTemplate: (payload: { title: string; body: string }) => void;
  onRemoveTemplate: (templateId: string) => void;
}

export function QuickToolsPopover({
  open,
  templates,
  onClose,
  onPickFile,
  onSendGamifiedActivity,
  onSendSchedulingLink,
  onSendConsentReminder,
  onSelectTemplate,
  onAddTemplate,
  onRemoveTemplate,
}: QuickToolsPopoverProps) {
  const [mode, setMode] = useState<'menu' | 'templates'>('menu');
  const [newTitle, setNewTitle] = useState('');
  const [newBody, setNewBody] = useState('');

  if (!open) return null;

  const handleSaveTemplate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newBody.trim()) return;
    onAddTemplate({ title: newTitle, body: newBody });
    setNewTitle('');
    setNewBody('');
  };

  return (
    <div
      role="dialog"
      aria-label="Ferramentas rápidas do profissional"
      data-testid="pro-quick-tools-popover"
      className="absolute bottom-full left-0 mb-2 w-full sm:w-96 bg-white rounded-3xl border border-[#E6E8EF] shadow-xl p-4 z-30 space-y-3"
    >
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E6E8EF]">
        {mode === 'templates' ? (
          <button
            type="button"
            onClick={() => setMode('menu')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#141519] hover:text-[#5B3FD6]"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Templates de Resposta Rápida</span>
          </button>
        ) : (
          <p className="font-display font-bold text-xs text-[#141519]">
            Ferramentas Clínicas Rápidas
          </p>
        )}
        <button
          type="button"
          onClick={() => {
            setMode('menu');
            onClose();
          }}
          aria-label="Fechar ferramentas rápidas"
          className="text-[#646874] hover:text-[#141519]"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {mode === 'menu' ? (
        <div className="space-y-1.5">
          {onPickFile && (
            <button
              type="button"
              data-testid="chat-attach-file-btn"
              onClick={() => {
                onClose();
                onPickFile();
              }}
              className="w-full p-2.5 rounded-2xl hover:bg-[#F7F7FA] flex items-center gap-3 text-left transition-colors"
            >
              <div className="w-8 h-8 rounded-xl bg-[#EAFAD8] flex items-center justify-center text-[#1E4610] shrink-0">
                <Paperclip className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-semibold text-[#141519]">Anexar arquivo</p>
                <p className="text-[11px] text-[#646874]">
                  Enviar PDF, guia clínico, imagem ou documento
                </p>
              </div>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              onSendGamifiedActivity();
              onClose();
            }}
            className="w-full p-2.5 rounded-2xl hover:bg-[#F7F7FA] flex items-center gap-3 text-left transition-colors"
          >
            <div className="w-8 h-8 rounded-xl bg-[#EFECFF] flex items-center justify-center text-[#5B3FD6] shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-semibold text-[#141519]">1. Atividade Gamificada</p>
              <p className="text-[11px] text-[#646874]">
                Envia card interativo direto na trilha do paciente
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              onSendSchedulingLink();
              onClose();
            }}
            className="w-full p-2.5 rounded-2xl hover:bg-[#F7F7FA] flex items-center gap-3 text-left transition-colors"
          >
            <div className="w-8 h-8 rounded-xl bg-[#F8FDF2] border border-[#CDEEA5] flex items-center justify-center text-[#16A34A] shrink-0">
              <CalendarCheck className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-semibold text-[#141519]">2. Link de Agendamento</p>
              <p className="text-[11px] text-[#646874]">
                Convite com confirmação de horário em 1 clique
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              onSendConsentReminder();
              onClose();
            }}
            className="w-full p-2.5 rounded-2xl hover:bg-[#F7F7FA] flex items-center gap-3 text-left transition-colors"
          >
            <div className="w-8 h-8 rounded-xl bg-[#F7F7FA] border border-[#E6E8EF] flex items-center justify-center text-[#141519] shrink-0">
              <FileSignature className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-semibold text-[#141519]">
                3. Lembrete de Termo de Ciência
              </p>
              <p className="text-[11px] text-[#646874]">
                Regras do canal clínico, sigilo e aceite LGPD
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setMode('templates')}
            className="w-full p-2.5 rounded-2xl hover:bg-[#F7F7FA] flex items-center gap-3 text-left transition-colors"
          >
            <div className="w-8 h-8 rounded-xl bg-[#F7F7FA] border border-[#E6E8EF] flex items-center justify-center text-[#5B3FD6] shrink-0">
              <MessageSquareText className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-semibold text-[#141519]">
                4. Resposta Rápida (Templates configuráveis)
              </p>
              <p className="text-[11px] text-[#646874]">
                {templates.length} modelos prontos · clique para inserir ou editar
              </p>
            </div>
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="space-y-2 max-h-48 overflow-y-auto pr-0.5">
            {templates.map((tpl) => (
              <div
                key={tpl.id}
                className="p-2.5 rounded-2xl bg-[#F7F7FA] border border-[#E6E8EF] space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onSelectTemplate(tpl.body);
                      setMode('menu');
                      onClose();
                    }}
                    className="text-xs font-semibold text-[#141519] hover:text-[#5B3FD6] text-left truncate"
                  >
                    {tpl.title}
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveTemplate(tpl.id)}
                    aria-label={`Remover template ${tpl.title}`}
                    className="text-[#646874] hover:text-[#DC2626] shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <p className="text-[11px] text-[#4B4F5C] line-clamp-2">{tpl.body}</p>
              </div>
            ))}
          </div>

          <form onSubmit={handleSaveTemplate} className="pt-2 border-t border-[#E6E8EF] space-y-2">
            <p className="text-[11px] font-semibold text-[#141519]">Novo template rápido</p>
            <input
              type="text"
              placeholder="Título do modelo"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              className="w-full px-3 py-1.5 rounded-xl bg-[#F7F7FA] border border-[#E6E8EF] text-xs text-[#141519] focus:outline-none focus:border-[#141519]"
            />
            <textarea
              rows={2}
              placeholder="Texto da resposta clínica..."
              value={newBody}
              onChange={(e) => setNewBody(e.target.value)}
              className="w-full px-3 py-1.5 rounded-xl bg-[#F7F7FA] border border-[#E6E8EF] text-xs text-[#141519] focus:outline-none focus:border-[#141519] resize-none"
            />
            <button
              type="submit"
              className="w-full py-1.5 px-3 rounded-full bg-[#141519] text-white text-xs font-semibold hover:bg-[#2a2c34] inline-flex items-center justify-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Salvar Template</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
