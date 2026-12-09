import React, { useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import type { AnamnesisQuestion, AnamnesisQuestionType } from '@/src/entities';
import { useAnamnesis } from '../hooks/useAnamnesis';

export function ProfessionalAnamnesisBuilderModal({
  open,
  patientId,
  patientName,
  onClose,
  onDispatched,
}: {
  open: boolean;
  patientId: string;
  patientName: string;
  onClose: () => void;
  onDispatched: (title: string) => void;
}) {
  const { templates, dispatchCustomAnamnesis } = useAnamnesis();

  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(templates[0]?.id ?? 'custom');
  const [title, setTitle] = useState<string>(templates[0]?.title ?? '');
  const [subtitle, setSubtitle] = useState<string>(templates[0]?.subtitle ?? '');
  const [questions, setQuestions] = useState<AnamnesisQuestion[]>(
    templates[0]?.questions ?? [],
  );
  const [newPrompt, setNewPrompt] = useState('');
  const [newType, setNewType] = useState<AnamnesisQuestionType>('text');
  const [errorMsg, setErrorMsg] = useState('');

  if (!open) return null;

  const applyTemplate = (tplId: string) => {
    setSelectedTemplateId(tplId);
    setErrorMsg('');
    if (tplId === 'custom') {
      setTitle('');
      setSubtitle('Questionário clínico personalizado');
      setQuestions([]);
      return;
    }
    const found = templates.find((t) => t.id === tplId);
    if (found) {
      setTitle(found.title);
      setSubtitle(found.subtitle);
      setQuestions(found.questions.map((q) => ({ ...q })));
    }
  };

  const handleAddQuestion = () => {
    if (!newPrompt.trim()) {
      setErrorMsg('Digite o enunciado da pergunta antes de adicionar.');
      return;
    }
    const qId = `cq-${Date.now()}-${questions.length + 1}`;
    const built: AnamnesisQuestion = {
      id: qId,
      prompt: newPrompt.trim(),
      type: newType,
      required: true,
      options:
        newType === 'single_choice' || newType === 'multi_choice'
          ? ['Frequentemente', 'Às vezes', 'Raramente']
          : undefined,
      minLabel: newType === 'scale' ? '1 · Mínimo' : undefined,
      maxLabel: newType === 'scale' ? '10 · Máximo' : undefined,
    };
    setQuestions((prev) => [...prev, built]);
    setNewPrompt('');
    setErrorMsg('');
  };

  const removeQuestion = (qId: string) => {
    setQuestions((prev) => prev.filter((q) => q.id !== qId));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMsg('Informe um título para esta etapa de anamnese.');
      return;
    }
    if (questions.length === 0) {
      setErrorMsg('Adicione pelo menos uma pergunta antes de enviar ao paciente.');
      return;
    }

    dispatchCustomAnamnesis({
      patientId,
      title,
      subtitle,
      questions,
    });
    onDispatched(title.trim());
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Solicitar anamnese para ${patientName}`}
      className="fixed inset-0 z-50 bg-[#141519]/45 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-7 space-y-5 shadow-2xl border border-[#E6E8EF]">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display font-bold text-xl text-[#141519]">
              Solicitar Anamnese Personalizada
            </h2>
            <p className="text-xs text-[#646874]">
              Paciente: {patientName} · Aparece como Missão Prioritária na trilha sem bloquear o login
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar construtor de anamnese"
            className="w-9 h-9 rounded-full bg-[#F7F7FA] flex items-center justify-center text-[#141519]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <p className="text-xs font-medium text-[#141519] mb-2">
              Escolha um modelo clínico ou monte do zero
            </p>
            <div className="flex flex-wrap gap-2">
              {templates.map((tpl) => {
                const active = selectedTemplateId === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => applyTemplate(tpl.id)}
                    className={`px-3.5 py-2 rounded-full text-xs font-medium transition-colors ${
                      active
                        ? 'bg-[#141519] text-white'
                        : 'bg-[#F7F7FA] text-[#141519] border border-[#E6E8EF] hover:border-[#141519]'
                    }`}
                  >
                    {tpl.title}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => applyTemplate('custom')}
                className={`px-3.5 py-2 rounded-full text-xs font-medium transition-colors ${
                  selectedTemplateId === 'custom'
                    ? 'bg-[#141519] text-white'
                    : 'bg-[#F7F7FA] text-[#141519] border border-[#E6E8EF] hover:border-[#141519]'
                }`}
              >
                + Criar do zero
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="anam-builder-title"
                className="block text-xs font-medium text-[#141519] mb-1"
              >
                Título da etapa
              </label>
              <input
                id="anam-builder-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex: Rastreio de Sono e Estresse"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6E8EF] bg-[#F7F7FA] text-sm text-[#141519] focus:outline-none focus:bg-white focus:border-[#141519]"
              />
            </div>
            <div>
              <label
                htmlFor="anam-builder-sub"
                className="block text-xs font-medium text-[#141519] mb-1"
              >
                Orientação breve ao paciente
              </label>
              <input
                id="anam-builder-sub"
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="Ex: Para alinharmos na próxima consulta"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6E8EF] bg-[#F7F7FA] text-sm text-[#141519] focus:outline-none focus:bg-white focus:border-[#141519]"
              />
            </div>
          </div>

          <div className="space-y-2.5">
            <p className="text-xs font-medium text-[#141519]">
              Perguntas incluídas ({questions.length})
            </p>
            {questions.length === 0 ? (
              <p className="text-xs text-[#646874] p-3.5 rounded-2xl bg-[#F7F7FA] border border-[#E6E8EF]">
                Nenhuma pergunta selecionada. Adicione perguntas abaixo.
              </p>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {questions.map((q, idx) => (
                  <div
                    key={q.id}
                    className="p-3 rounded-2xl bg-[#F7F7FA] border border-[#E6E8EF] flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[#141519] truncate">
                        {idx + 1}. {q.prompt}
                      </p>
                      <p className="text-[11px] text-[#646874]">
                        Tipo:{' '}
                        {q.type === 'text'
                          ? 'Texto livre'
                          : q.type === 'scale'
                            ? 'Escala 1–10'
                            : q.type === 'boolean'
                              ? 'Sim / Não'
                              : q.type === 'single_choice'
                                ? 'Escolha única'
                                : 'Múltipla escolha'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeQuestion(q.id)}
                      aria-label={`Remover pergunta ${idx + 1}`}
                      className="p-1.5 rounded-lg text-[#646874] hover:text-[#DC2626] hover:bg-white shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="p-4 rounded-2xl bg-[#F7F7FA] border border-[#E6E8EF] space-y-2.5">
            <p className="text-xs font-medium text-[#141519]">Adicionar pergunta personalizada</p>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                aria-label="Enunciado da nova pergunta"
                value={newPrompt}
                onChange={(e) => setNewPrompt(e.target.value)}
                placeholder="Ex: Quantas vezes acordou durante a noite?"
                className="flex-1 px-3.5 py-2 rounded-xl border border-[#E6E8EF] bg-white text-xs text-[#141519]"
              />
              <select
                aria-label="Tipo de resposta"
                value={newType}
                onChange={(e) => setNewType(e.target.value as AnamnesisQuestionType)}
                className="px-3 py-2 rounded-xl border border-[#E6E8EF] bg-white text-xs text-[#141519]"
              >
                <option value="text">Texto livre</option>
                <option value="scale">Escala 1–10</option>
                <option value="boolean">Sim / Não</option>
                <option value="single_choice">Escolha única</option>
              </select>
              <button
                type="button"
                onClick={handleAddQuestion}
                className="px-4 py-2 rounded-xl bg-[#141519] text-white text-xs font-medium inline-flex items-center justify-center gap-1 whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Adicionar</span>
              </button>
            </div>
          </div>

          {errorMsg && (
            <p role="alert" className="text-xs font-medium text-[#DC2626]">
              {errorMsg}
            </p>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-full border border-[#E6E8EF] text-xs font-medium text-[#141519]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-full bg-[#141519] text-white text-xs font-medium hover:bg-[#2a2c34]"
            >
              Enviar Anamnese para {patientName}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
