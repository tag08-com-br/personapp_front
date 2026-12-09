import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Code2,
  GripVertical,
  Plus,
  Send,
  Sparkles,
  Target,
  Trash2,
} from 'lucide-react';
import type { ActivityBlock, ActivityQuickTemplate, PastelTone, TaskKind } from '@/src/entities';
import {
  ACTIVITY_BUILDER_BLOCK_CATALOG,
  ACTIVITY_QUICK_TEMPLATES,
  CLINICAL_GOALS_CATALOG,
  reorderActivityBlocks,
} from '@/packages/core/src/index';

export function ActivityBuilderModal({
  open,
  patientName,
  onClose,
  onPrescribe,
}: {
  open: boolean;
  patientName: string;
  onClose: () => void;
  onPrescribe: (payload: {
    title: string;
    subtitle: string;
    description: string;
    kind: TaskKind;
    tone: PastelTone;
    dueLabel: string;
    alsoSendInChat: boolean;
    blocks: ActivityBlock[];
    xpReward: number;
    clinicalGoal?: string;
  }) => void;
}) {
  const [title, setTitle] = useState('Mapa de Gatilhos e Desabafo Guiado');
  const [clinicalGoal, setClinicalGoal] = useState<string>(CLINICAL_GOALS_CATALOG[0]);
  const [activeTemplateId, setActiveTemplateId] = useState<string | null>(null);
  const [description, setDescription] = useState(
    'Responda um card por vez no seu tempo — você pode usar áudio, foto ou texto.',
  );
  const [tone, setTone] = useState<PastelTone>('lavender');
  const [xpReward, setXpReward] = useState(55);
  const [sendInChat, setSendInChat] = useState(true);
  const [showJson, setShowJson] = useState(false);
  const [formError, setFormError] = useState('');
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [blocks, setBlocks] = useState<ActivityBlock[]>(() => [
    {
      ...ACTIVITY_BUILDER_BLOCK_CATALOG[2].defaultBlock,
      id: `blk-${Date.now()}-1`,
    },
    {
      ...ACTIVITY_BUILDER_BLOCK_CATALOG[0].defaultBlock,
      id: `blk-${Date.now()}-2`,
    },
    {
      ...ACTIVITY_BUILDER_BLOCK_CATALOG[1].defaultBlock,
      id: `blk-${Date.now()}-3`,
    },
  ]);

  if (!open) return null;

  const applyQuickTemplate = (tpl: ActivityQuickTemplate) => {
    setActiveTemplateId(tpl.id);
    setTitle(tpl.title);
    setClinicalGoal(tpl.clinicalGoal);
    setDescription(tpl.description);
    setTone(tpl.tone);
    setXpReward(tpl.xpReward);
    setBlocks(
      tpl.blocks.map((b, idx) => ({
        ...b,
        id: `blk-${tpl.id}-${Date.now()}-${idx + 1}`,
      })),
    );
    setFormError('');
  };

  const addBlockFromCatalog = (catalogItem: (typeof ACTIVITY_BUILDER_BLOCK_CATALOG)[number]) => {
    setBlocks((prev) => [
      ...prev,
      {
        ...catalogItem.defaultBlock,
        id: `blk-${Date.now()}-${prev.length + 1}`,
      },
    ]);
  };

  const updateBlock = (index: number, patch: Partial<ActivityBlock>) => {
    setBlocks((prev) => prev.map((b, i) => (i === index ? { ...b, ...patch } : b)));
  };

  const removeBlock = (index: number) => {
    setBlocks((prev) => prev.filter((_, i) => i !== index));
  };

  const moveBlock = (fromIndex: number, toIndex: number) => {
    setBlocks((prev) => reorderActivityBlocks(prev, fromIndex, toIndex));
  };

  const handleDropOnCard = (targetIndex: number, e: React.DragEvent) => {
    e.preventDefault();
    const catalogType = e.dataTransfer.getData('application/x-personapp-block-type');
    if (catalogType) {
      const matched = ACTIVITY_BUILDER_BLOCK_CATALOG.find((c) => c.type === catalogType);
      if (matched) {
        const created: ActivityBlock = {
          ...matched.defaultBlock,
          id: `blk-${Date.now()}-${blocks.length + 1}`,
        };
        setBlocks((prev) => {
          const next = [...prev];
          next.splice(targetIndex, 0, created);
          return next;
        });
      }
      setDraggedIndex(null);
      return;
    }

    if (draggedIndex !== null && draggedIndex !== targetIndex) {
      moveBlock(draggedIndex, targetIndex);
    }
    setDraggedIndex(null);
  };

  const handleDropOnCanvasEnd = (e: React.DragEvent) => {
    e.preventDefault();
    const catalogType = e.dataTransfer.getData('application/x-personapp-block-type');
    if (catalogType) {
      const matched = ACTIVITY_BUILDER_BLOCK_CATALOG.find((c) => c.type === catalogType);
      if (matched) addBlockFromCatalog(matched);
    }
    setDraggedIndex(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setFormError('Informe um título para a atividade interativa.');
      return;
    }
    if (blocks.length === 0) {
      setFormError('Adicione pelo menos 1 card interativo antes de enviar.');
      return;
    }

    const derivedKind: TaskKind = blocks.some((b) => b.type === 'breathing_guide')
      ? 'breathing'
      : blocks.some((b) => b.type === 'free_expression')
        ? 'journal'
        : blocks.some((b) => b.type === 'quick_quiz')
          ? 'quiz'
          : 'checklist';

    onPrescribe({
      title: title.trim(),
      subtitle: `${clinicalGoal} · ${blocks.length} passos interativos`,
      description: description.trim() || 'Atividade em cards criada para seu momento.',
      kind: derivedKind,
      tone,
      dueLabel: 'Para esta semana',
      alsoSendInChat: sendInChat,
      blocks,
      xpReward,
      clinicalGoal,
    });
    setFormError('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#141519]/50 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="activity-builder-heading"
    >
      <div className="bg-white rounded-3xl max-w-4xl w-full border border-[#E6E8EF] shadow-2xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-6 py-5 border-b border-[#E6E8EF] flex items-center justify-between gap-4">
          <div>
            <p className="text-xs text-[#646874]">
              Construtor Modular (Drag & Drop) · Paciente: {patientName}
            </p>
            <h2 id="activity-builder-heading" className="font-display font-bold text-lg text-[#141519]">
              ActivityBuilder · Montar Cards Interativos
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowJson((v) => !v)}
              className="px-3 py-1.5 rounded-full border border-[#E6E8EF] text-xs font-medium text-[#141519] hover:bg-[#F7F7FA] inline-flex items-center gap-1.5"
            >
              <Code2 className="w-3.5 h-3.5" />
              <span>{showJson ? 'Ocultar JSON' : 'Ver JSON'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-full text-xs font-medium text-[#646874] hover:text-[#141519]"
            >
              Fechar
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 min-h-0 flex flex-col">
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* 1-Click Reusable Templates Strip */}
          <div className="rounded-2xl bg-[#F7F7FA] p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="font-display font-bold text-xs text-[#141519] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#5B3FD6]" />
                <span>Templates Rápidos (prescrição em 1 clique)</span>
              </p>
              <span className="text-[11px] text-[#646874]">
                Preenche meta clínica e sequência automaticamente
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {ACTIVITY_QUICK_TEMPLATES.map((tpl) => {
                const selected = activeTemplateId === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    data-testid={`quick-template-${tpl.id}`}
                    onClick={() => applyQuickTemplate(tpl)}
                    className={`px-3.5 py-2 rounded-full text-xs font-semibold transition-colors inline-flex items-center gap-1.5 ${
                      selected
                        ? 'bg-[#141519] text-white'
                        : 'bg-white text-[#141519] hover:bg-[#EFECFF]'
                    }`}
                  >
                    <span>{tpl.label}</span>
                    <span
                      className={`text-[10px] font-medium ${
                        selected ? 'text-[#D6F9A7]' : 'text-[#646874]'
                      }`}
                    >
                      · {tpl.shortTag}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Metadata Row */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-5">
              <label htmlFor="ab-title" className="block text-xs font-medium text-[#141519] mb-1">
                Título da atividade
              </label>
              <input
                id="ab-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F7FA] text-sm text-[#141519] focus:bg-[#EFEFF5] focus:outline-none"
              />
            </div>

            <div className="md:col-span-3">
              <label
                htmlFor="ab-goal"
                className="block text-xs font-medium text-[#141519] mb-1 flex items-center gap-1"
              >
                <Target className="w-3 h-3 text-[#5B3FD6]" />
                <span>Meta Clínica</span>
              </label>
              <select
                id="ab-goal"
                data-testid="activity-clinical-goal-select"
                value={clinicalGoal}
                onChange={(e) => setClinicalGoal(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-[#F7F7FA] text-xs font-semibold text-[#141519] focus:outline-none"
              >
                {CLINICAL_GOALS_CATALOG.map((goal) => (
                  <option key={goal} value={goal}>
                    {goal}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label htmlFor="ab-tone" className="block text-xs font-medium text-[#141519] mb-1">
                Cor na trilha
              </label>
              <select
                id="ab-tone"
                value={tone}
                onChange={(e) => setTone(e.target.value as PastelTone)}
                className="w-full px-3 py-2.5 rounded-xl bg-[#F7F7FA] text-xs text-[#141519] focus:outline-none"
              >
                <option value="lavender">Lavanda</option>
                <option value="lime">Lima</option>
                <option value="peach">Pêssego</option>
                <option value="sky">Azul Céu</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <label htmlFor="ab-xp" className="block text-xs font-medium text-[#141519] mb-1">
                Pontos
              </label>
              <input
                id="ab-xp"
                type="number"
                min={10}
                max={150}
                step={5}
                value={xpReward}
                onChange={(e) => setXpReward(Number(e.target.value) || 45)}
                className="w-full px-3 py-2.5 rounded-xl bg-[#F7F7FA] text-sm font-mono tabular-nums text-[#141519] focus:outline-none"
              />
            </div>

            <div className="md:col-span-12">
              <label htmlFor="ab-desc" className="block text-xs font-medium text-[#141519] mb-1">
                Orientação acolhedora inicial
              </label>
              <input
                id="ab-desc"
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F7FA] text-sm text-[#141519] focus:bg-[#EFEFF5] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Block Catalog (Draggable / Clickable Palette) */}
            <div className="lg:col-span-4 space-y-2.5">
              <p className="font-display font-bold text-xs text-[#141519]">
                Blocos Disponíveis (arraste ou toque)
              </p>
              <div className="space-y-2">
                {ACTIVITY_BUILDER_BLOCK_CATALOG.map((item) => (
                  <div
                    key={item.type}
                    draggable
                    onDragStart={(e) =>
                      e.dataTransfer.setData('application/x-personapp-block-type', item.type)
                    }
                    className="p-3 rounded-2xl bg-[#F7F7FA] hover:bg-[#ECEEF5] transition-colors cursor-grab active:cursor-grabbing flex items-start justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#141519]">{item.label}</p>
                      <p className="text-[11px] text-[#646874] mt-0.5 leading-snug">
                        {item.description}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => addBlockFromCatalog(item)}
                      aria-label={`Adicionar bloco ${item.label}`}
                      className="w-8 h-8 rounded-full bg-white hover:bg-[#141519] hover:text-white flex items-center justify-center shrink-0 transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Drag-and-Drop Sequence Canvas */}
            <div
              className="lg:col-span-8 space-y-3"
              onDragOver={(e) => e.preventDefault()}
              onDrop={handleDropOnCanvasEnd}
            >
              <div className="flex items-center justify-between">
                <p className="font-display font-bold text-xs text-[#141519] tabular-nums">
                  Sequência de Cards para o Paciente ({blocks.length} passos)
                </p>
                <span className="text-[11px] text-[#646874]">
                  Arraste para reordenar ou use as setas
                </span>
              </div>

              {blocks.length === 0 ? (
                <div className="p-8 rounded-2xl border border-dashed border-[#CBD0DC] text-center text-xs text-[#646874]">
                  Solte blocos aqui ou clique no ícone "+" à esquerda para montar os cards.
                </div>
              ) : (
                <div className="space-y-3">
                  {blocks.map((block, index) => (
                    <div
                      key={block.id}
                      draggable
                      onDragStart={() => setDraggedIndex(index)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        e.stopPropagation();
                        handleDropOnCard(index, e);
                      }}
                      className={`p-4 rounded-2xl space-y-2.5 transition-colors ${
                        draggedIndex === index ? 'bg-[#EFECFF]' : 'bg-[#F7F7FA]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs text-[#646874]">
                          <GripVertical className="w-4 h-4 text-[#646874] cursor-grab" />
                          <span className="font-mono font-bold text-[#141519] tabular-nums">
                            Card {index + 1}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {ACTIVITY_BUILDER_BLOCK_CATALOG.find((c) => c.type === block.type)?.label}
                          </span>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={index === 0}
                            onClick={() => moveBlock(index, index - 1)}
                            aria-label={`Mover card ${index + 1} para cima`}
                            className="p-1.5 rounded-lg hover:bg-[#F7F7FA] disabled:opacity-30 text-[#141519]"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={index === blocks.length - 1}
                            onClick={() => moveBlock(index, index + 1)}
                            aria-label={`Mover card ${index + 1} para baixo`}
                            className="p-1.5 rounded-lg hover:bg-[#F7F7FA] disabled:opacity-30 text-[#141519]"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeBlock(index)}
                            aria-label={`Remover card ${index + 1}`}
                            className="p-1.5 rounded-lg hover:bg-[#FDEBF2] text-[#DC2626]"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <input
                          type="text"
                          aria-label={`Título do card ${index + 1}`}
                          value={block.title}
                          onChange={(e) => updateBlock(index, { title: e.target.value })}
                          placeholder="Título do card"
                          className="px-3 py-2 rounded-xl bg-white text-xs font-medium text-[#141519] focus:outline-none"
                        />
                        <input
                          type="text"
                          aria-label={`Dica do companheiro no card ${index + 1}`}
                          value={block.buddyHint ?? ''}
                          onChange={(e) => updateBlock(index, { buddyHint: e.target.value })}
                          placeholder="Mensagem do companheiro digital"
                          className="px-3 py-2 rounded-xl bg-white text-xs text-[#646874] focus:text-[#141519] focus:outline-none"
                        />
                      </div>

                      <textarea
                        rows={2}
                        aria-label={`Pergunta ou instrução do card ${index + 1}`}
                        value={block.prompt}
                        onChange={(e) => updateBlock(index, { prompt: e.target.value })}
                        placeholder="Pergunta ou orientação exibida ao paciente..."
                        className="w-full px-3 py-2 rounded-xl bg-white text-xs text-[#141519] focus:outline-none"
                      />

                      {block.type === 'flippable_card' && (
                        <input
                          type="text"
                          aria-label={`Verso da carta ${index + 1}`}
                          value={block.backGuidance ?? ''}
                          onChange={(e) => updateBlock(index, { backGuidance: e.target.value })}
                          placeholder="Mensagem revelada ao virar a carta..."
                          className="w-full px-3 py-2 rounded-xl bg-[#EFECFF] text-xs text-[#141519] focus:bg-white focus:outline-none"
                        />
                      )}
                    </div>
                  ))}
                </div>
              )}

              {showJson && (
                <div className="rounded-2xl bg-[#141519] text-[#B8F57B] p-4 font-mono text-[11px] overflow-x-auto max-h-48">
                  <pre>{JSON.stringify(blocks, null, 2)}</pre>
                </div>
              )}
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-[#141519] cursor-pointer">
            <input
              type="checkbox"
              checked={sendInChat}
              onChange={(e) => setSendInChat(e.target.checked)}
              className="accent-[#141519]"
            />
            <span>Notificar automaticamente no Chat Seguro do paciente</span>
          </label>

          {formError && (
            <p role="alert" className="text-xs font-medium text-[#DC2626]">
              {formError}
            </p>
          )}
          </div>

          <div className="px-6 py-4 border-t border-[#E6E8EF] bg-white flex items-center justify-end gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-full border border-[#E6E8EF] text-xs font-medium text-[#141519]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-full bg-[#141519] text-white text-xs font-medium hover:bg-[#2a2c34] inline-flex items-center gap-1.5"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Enviar Cards para {patientName}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
