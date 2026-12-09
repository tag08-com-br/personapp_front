import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  CloudOff,
  ImagePlus,
  Play,
  Sparkles,
  Trash2,
  UserCheck,
  Wifi,
} from 'lucide-react';
import type {
  ActivityBlock,
  ActivityBlockResponse,
  ActivityInsightVaultItem,
  AudioCaptureData,
  PatientTask,
  PhotoAttachmentData,
} from '@/src/entities';
import {
  calculateNonPunitiveProgress,
  resolveTaskBlocks,
} from '@/packages/core/src/index';
import { getToneSurface, TherapeuticBuddy } from '@/src/shared/ui';
import {
  createQuickSnapshotPhotoData,
  readImageFileAsPhotoData,
  triggerSubtleHaptic,
} from '../services/mediaCaptureService';
import { ActivityCelebrationScreen } from './ActivityCelebrationScreen';
import { EmotionalSlider } from './EmotionalSlider';
import { FlippableActivityCard } from './FlippableActivityCard';
import { MinimalAudioRecorder } from './MinimalAudioRecorder';

interface StepDraft {
  textValue?: string;
  sliderValue?: number;
  selectedChoices?: string[];
  cardFlipped?: boolean;
  audio?: AudioCaptureData;
  photo?: PhotoAttachmentData;
}

export function InteractivePlayer({
  task,
  vaultItems,
  allTasks,
  simulatedOffline,
  onToggleSimulatedOffline,
  onSubmitActivity,
  onSaveReflectionToDiary,
  onExitToList,
}: {
  task: PatientTask;
  vaultItems: ActivityInsightVaultItem[];
  allTasks: PatientTask[];
  simulatedOffline: boolean;
  onToggleSimulatedOffline: (next: boolean) => void;
  onSubmitActivity: (payload: {
    taskId: string;
    responses: ActivityBlockResponse[];
    forceOffline?: boolean;
  }) => { mode: 'synced' | 'queued'; insight?: ActivityInsightVaultItem };
  onSaveReflectionToDiary?: (payload: { title: string; reflectionText: string }) => void;
  onExitToList?: () => void;
}) {
  const blocks: ActivityBlock[] = useMemo(() => resolveTaskBlocks(task), [task]);
  const [stepIndex, setStepIndex] = useState(0);
  const [drafts, setDrafts] = useState<Record<string, StepDraft>>({});
  const [completionResult, setCompletionResult] = useState<{
    mode: 'synced' | 'queued';
    insight?: ActivityInsightVaultItem;
    reflectionSummary?: string;
  } | null>(null);
  const [breathingRunning, setBreathingRunning] = useState(false);
  const [breathSeconds, setBreathSeconds] = useState(0);
  const [photoError, setPhotoError] = useState('');
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setStepIndex(0);
    setDrafts({});
    setCompletionResult(null);
    setBreathingRunning(false);
    setBreathSeconds(0);
    setPhotoError('');
  }, [task.id]);

  useEffect(() => {
    if (!breathingRunning) return;
    const id = window.setInterval(() => setBreathSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [breathingRunning]);

  const currentBlock = blocks[stepIndex] ?? blocks[0];
  const progressPct = Math.round(((stepIndex + 1) / blocks.length) * 100);
  const tone = getToneSurface(task.tone);

  const currentDraft: StepDraft = drafts[currentBlock.id] ?? {
    sliderValue: currentBlock.type === 'emotional_slider' ? 5 : undefined,
  };

  const updateDraft = (blockId: string, patch: Partial<StepDraft>) => {
    setDrafts((prev) => ({
      ...prev,
      [blockId]: { ...prev[blockId], ...patch },
    }));
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoError('');
    try {
      const photo = await readImageFileAsPhotoData(file);
      triggerSubtleHaptic('step');
      updateDraft(currentBlock.id, { photo });
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : 'Erro ao anexar foto.');
    }
  };

  const handleNextStep = () => {
    triggerSubtleHaptic('step');
    setBreathingRunning(false);
    if (stepIndex < blocks.length - 1) {
      setStepIndex((idx) => idx + 1);
      return;
    }

    const now = new Date();
    const nowIso = now.toISOString();
    const nowHour = now.getHours();

    const responses: ActivityBlockResponse[] = blocks.map((b) => {
      const d = drafts[b.id] ?? {};
      let modality: ActivityBlockResponse['modality'] = 'text';
      if (d.audio) modality = 'audio';
      else if (d.photo) modality = 'photo';
      else if (b.type === 'emotional_slider') modality = 'slider';
      else if (b.type === 'flippable_card') modality = 'card';
      else if (b.type === 'breathing_guide') modality = 'breathing';
      else if (b.type === 'quick_quiz' || b.type === 'checklist_step') modality = 'quiz';

      return {
        blockId: b.id,
        blockType: b.type,
        blockTitle: b.title,
        modality,
        textValue: d.textValue,
        sliderValue: b.type === 'emotional_slider' ? d.sliderValue ?? 5 : d.sliderValue,
        selectedChoices: d.selectedChoices,
        cardFlipped: d.cardFlipped,
        audio: d.audio,
        photo: d.photo,
        answeredAtIso: nowIso,
        answeredHour: nowHour,
      };
    });

    const reflectionPieces = responses
      .map((r) => r.textValue?.trim() || r.audio?.transcript?.trim() || r.selectedChoices?.join(', '))
      .filter((s): s is string => Boolean(s));
    const reflectionSummary =
      reflectionPieces.join(' · ') ||
      `Atividade "${task.title}" concluída na trilha terapêutica.`;

    triggerSubtleHaptic('celebrate');
    const result = onSubmitActivity({
      taskId: task.id,
      responses,
      forceOffline: simulatedOffline,
    });
    setCompletionResult({ ...result, reflectionSummary });
  };

  const weeklyProgress = calculateNonPunitiveProgress({
    vaultItems,
    tasks: allTasks,
    weeklyGoalDays: 5,
  });

  const breathCycle = breathSeconds % 19;
  const breathPhase =
    breathCycle < 4
      ? 'Inspire suavemente (4s)'
      : breathCycle < 11
        ? 'Segure o ar (7s)'
        : 'Expire devagar (8s)';

  return (
    <div className="bg-white rounded-3xl border border-[#E6E8EF] overflow-hidden">
      {/* Header Banner */}
      <div className={`${tone.cardBg} p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4`}>
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#141519]/75 mb-1">
            <span>Atividade {task.numberLabel}</span>
            <span aria-hidden="true">·</span>
            <span>{task.assignedByName}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">+{task.xpReward} XP</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-display font-bold text-[#141519]">{task.title}</h2>
        </div>

        {/* Offline / Online Mode Toggle for reliable offline testing */}
        <button
          type="button"
          onClick={() => onToggleSimulatedOffline(!simulatedOffline)}
          aria-pressed={simulatedOffline}
          className={`px-3.5 py-2 rounded-full text-xs font-medium inline-flex items-center gap-1.5 transition-colors self-start sm:self-center whitespace-nowrap ${
            simulatedOffline
              ? 'bg-[#141519] text-[#FCE27A]'
              : 'bg-white/85 text-[#141519] hover:bg-white'
          }`}
        >
          {simulatedOffline ? <CloudOff className="w-3.5 h-3.5" /> : <Wifi className="w-3.5 h-3.5" />}
          <span>{simulatedOffline ? 'Modo Offline Ativo' : 'Conexão Ativa'}</span>
        </button>
      </div>

      <div className="p-5 sm:p-7 space-y-6">
        {completionResult ? (() => {
          const syncedVaultMatch = vaultItems.find((v) => v.taskId === task.id);
          const effectiveMode =
            completionResult.mode === 'queued' && syncedVaultMatch
              ? 'synced'
              : completionResult.mode;
          const effectiveInsight =
            effectiveMode === 'synced'
              ? syncedVaultMatch ?? completionResult.insight
              : completionResult.insight;
          return (
            <ActivityCelebrationScreen
              mode={effectiveMode}
              taskTitle={task.title}
              xpReward={task.xpReward}
              insight={effectiveInsight}
              weeklyProgress={weeklyProgress}
              reflectionSummary={completionResult.reflectionSummary}
              onSaveReflectionToDiary={onSaveReflectionToDiary}
              onClose={() => {
                setCompletionResult(null);
                setStepIndex(0);
                onExitToList?.();
              }}
            />
          );
        })() : (
          <>
            {/* Top Step Progress Bar (1 Card Per Step) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#141519] tabular-nums">
                  Card {stepIndex + 1} de {blocks.length}
                </span>
                <span className="font-mono text-[#646874] tabular-nums">{progressPct}%</span>
              </div>
              <div
                className="h-2 rounded-full bg-[#E6E8EF] overflow-hidden"
                role="progressbar"
                aria-valuenow={progressPct}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className="h-full rounded-full bg-[#141519] transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            {/* Companion Encouraging Message */}
            {currentBlock.buddyHint && (
              <div className="rounded-2xl bg-[#F7F7FA] px-4 py-3 flex items-center gap-3">
                <TherapeuticBuddy size={42} className="shrink-0" />
                <p className="text-xs text-[#141519] leading-relaxed">
                  <span className="font-semibold">Seu companheiro digital: </span>
                  {currentBlock.buddyHint}
                </p>
              </div>
            )}

            {/* Single Card Body by Block Type */}
            <div className="min-h-[240px]">
              {currentBlock.type === 'flippable_card' && (
                <FlippableActivityCard
                  title={currentBlock.title}
                  prompt={currentBlock.prompt}
                  backTitle={currentBlock.backTitle}
                  backGuidance={currentBlock.backGuidance}
                  flipped={Boolean(currentDraft.cardFlipped)}
                  onFlip={(nextFlipped) =>
                    updateDraft(currentBlock.id, { cardFlipped: nextFlipped })
                  }
                  reflectionNote={currentDraft.textValue ?? ''}
                  onChangeReflection={(val) => updateDraft(currentBlock.id, { textValue: val })}
                />
              )}

              {currentBlock.type === 'emotional_slider' && (
                <EmotionalSlider
                  prompt={currentBlock.prompt}
                  value={currentDraft.sliderValue ?? 5}
                  onChange={(val) => updateDraft(currentBlock.id, { sliderValue: val })}
                  minLabel={currentBlock.minLabel}
                  maxLabel={currentBlock.maxLabel}
                />
              )}

              {currentBlock.type === 'quick_quiz' && (
                <div className="space-y-4">
                  <div>
                    <p className="text-xs font-medium text-[#646874]">{currentBlock.title}</p>
                    <h3 className="font-display font-bold text-xl text-[#141519] mt-1">
                      {currentBlock.prompt}
                    </h3>
                  </div>
                  <div className="space-y-2.5">
                    {(currentBlock.options ?? ['Sim', 'Não']).map((opt) => {
                      const active = currentDraft.selectedChoices?.includes(opt) ?? false;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => {
                            triggerSubtleHaptic('step');
                            updateDraft(currentBlock.id, { selectedChoices: [opt] });
                          }}
                          aria-pressed={active}
                          className={`w-full text-left px-5 py-4 rounded-2xl border text-sm font-medium transition-colors flex items-center justify-between min-h-[52px] ${
                            active
                              ? 'bg-[#141519] text-white border-[#141519]'
                              : 'bg-[#F7F7FA] text-[#141519] border-[#E6E8EF] hover:border-[#141519]/40'
                          }`}
                        >
                          <span>{opt}</span>
                          {active && <Check className="w-4 h-4 text-[#B8F57B]" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {currentBlock.type === 'checklist_step' && (
                <div className="space-y-4">
                  <div>
                    <p className="text-xs font-medium text-[#646874]">{currentBlock.title}</p>
                    <h3 className="font-display font-bold text-xl text-[#141519] mt-1">
                      {currentBlock.prompt}
                    </h3>
                  </div>
                  <div className="space-y-2.5">
                    {(currentBlock.options ?? []).map((opt) => {
                      const selectedList = currentDraft.selectedChoices ?? [];
                      const checked = selectedList.includes(opt);
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => {
                            triggerSubtleHaptic('step');
                            const next = checked
                              ? selectedList.filter((i) => i !== opt)
                              : [...selectedList, opt];
                            updateDraft(currentBlock.id, { selectedChoices: next });
                          }}
                          aria-pressed={checked}
                          className={`w-full text-left px-4 py-3.5 rounded-2xl border text-sm transition-colors flex items-center gap-3 min-h-[52px] ${
                            checked
                              ? 'bg-[#EAFAD8] border-[#B8F57B] text-[#141519] font-medium'
                              : 'bg-[#F7F7FA] border-[#E6E8EF] text-[#141519] hover:border-[#141519]/30'
                          }`}
                        >
                          <span
                            className={`w-6 h-6 rounded-full border flex items-center justify-center shrink-0 ${
                              checked
                                ? 'bg-[#141519] border-[#141519] text-white'
                                : 'bg-white border-[#CBD0DC]'
                            }`}
                          >
                            {checked && <Check className="w-3.5 h-3.5" />}
                          </span>
                          <span>{opt}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {currentBlock.type === 'breathing_guide' && (
                <div className="p-6 rounded-3xl bg-[#ECF6FF] flex flex-col items-center text-center gap-5">
                  <div
                    className={`w-36 h-36 rounded-full bg-[#B5DCFF] flex items-center justify-center transition-transform duration-1000 ${
                      breathingRunning && breathCycle < 11 ? 'scale-110' : 'scale-95'
                    }`}
                  >
                    <div className="w-24 h-24 rounded-full bg-white flex flex-col items-center justify-center shadow-sm">
                      <span className="font-mono font-bold text-lg tabular-nums text-[#141519]">
                        {String(Math.floor(breathSeconds / 60)).padStart(2, '0')}:
                        {String(breathSeconds % 60).padStart(2, '0')}
                      </span>
                      <span className="text-[10px] text-[#646874]">4-7-8</span>
                    </div>
                  </div>
                  <div>
                    <p className="font-display font-bold text-base text-[#141519]">
                      {breathingRunning ? breathPhase : currentBlock.title}
                    </p>
                    <p className="text-xs text-[#123D66] mt-1 max-w-md">{currentBlock.prompt}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      triggerSubtleHaptic('step');
                      setBreathingRunning((r) => !r);
                    }}
                    className="px-5 py-2.5 rounded-full bg-[#141519] text-white text-xs font-medium inline-flex items-center gap-2 min-h-[44px]"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>{breathingRunning ? 'Pausar guia' : 'Iniciar respiração'}</span>
                  </button>
                </div>
              )}

              {currentBlock.type === 'free_expression' && (
                <div className="space-y-4">
                  <div>
                    <p className="text-xs font-medium text-[#646874]">Liberdade de Expressão · Sem pressão</p>
                    <h3 className="font-display font-bold text-xl text-[#141519] mt-1">
                      {currentBlock.title}
                    </h3>
                    <p className="text-sm text-[#646874] mt-1">{currentBlock.prompt}</p>
                  </div>

                  {/* Audio Recorder */}
                  {currentBlock.allowAudio !== false && (
                    <MinimalAudioRecorder
                      blockTitle={currentBlock.title}
                      value={currentDraft.audio}
                      onChange={(audio) => updateDraft(currentBlock.id, { audio })}
                    />
                  )}

                  {/* Photo Attachment */}
                  {currentBlock.allowPhoto !== false && (
                    <div className="rounded-2xl bg-[#F7F7FA] p-4 space-y-3">
                      <input
                        ref={photoInputRef}
                        type="file"
                        accept="image/*"
                        aria-label="Selecionar foto da galeria ou câmera"
                        onChange={handlePhotoUpload}
                        className="hidden"
                      />

                      {currentDraft.photo ? (
                        <div className="space-y-2.5">
                          <img
                            src={currentDraft.photo.dataUrl}
                            alt={currentDraft.photo.caption || currentDraft.photo.name}
                            referrerPolicy="no-referrer"
                            className="w-full max-h-48 object-cover rounded-xl border border-[#E6E8EF] bg-white"
                          />
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-[#1E4610] font-medium truncate">
                              Foto anexada: {currentDraft.photo.name}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateDraft(currentBlock.id, { photo: undefined })}
                              className="text-[#DC2626] hover:underline inline-flex items-center gap-1 shrink-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Remover foto</span>
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div>
                            <p className="font-display font-semibold text-sm text-[#141519]">
                              Anexar foto ou registro visual
                            </p>
                            <p className="text-xs text-[#646874]">
                              Uma página do seu caderno, céu ou ambiente do momento
                            </p>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => photoInputRef.current?.click()}
                              className="px-3.5 py-2 rounded-full bg-white border border-[#E6E8EF] hover:border-[#141519] text-xs font-medium text-[#141519] inline-flex items-center gap-1.5 min-h-[40px]"
                            >
                              <ImagePlus className="w-3.5 h-3.5" />
                              <span>Escolher foto</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                triggerSubtleHaptic('step');
                                updateDraft(currentBlock.id, {
                                  photo: createQuickSnapshotPhotoData(
                                    'Foto rápida anexada no card de expressão livre',
                                  ),
                                });
                              }}
                              className="px-3.5 py-2 rounded-full bg-[#141519] text-white text-xs font-medium inline-flex items-center gap-1.5 min-h-[40px]"
                            >
                              <Camera className="w-3.5 h-3.5" />
                              <span>Captura rápida</span>
                            </button>
                          </div>
                        </div>
                      )}

                      {photoError && <p className="text-xs text-[#DC2626]">{photoError}</p>}
                    </div>
                  )}

                  {/* Optional short text */}
                  {currentBlock.allowText !== false && (
                    <div>
                      <label
                        htmlFor={`free-text-${currentBlock.id}`}
                        className="block text-xs font-medium text-[#141519] mb-1.5"
                      >
                        Ou escreva poucas palavras (opcional)
                      </label>
                      <textarea
                        id={`free-text-${currentBlock.id}`}
                        rows={3}
                        value={currentDraft.textValue ?? ''}
                        onChange={(e) =>
                          updateDraft(currentBlock.id, { textValue: e.target.value })
                        }
                        placeholder="Se preferir digitar em poucas linhas, escreva aqui..."
                        className="w-full p-4 rounded-2xl border border-[#E6E8EF] bg-[#F7F7FA] text-sm text-[#141519] focus:outline-none focus:bg-white focus:border-[#141519]"
                      />
                    </div>
                  )}

                  <p className="text-xs text-[#646874] flex items-center gap-1.5">
                    <UserCheck className="w-3.5 h-3.5 text-[#141519]" />
                    <span>
                      Organizado automaticamente para a sessão respeitando suas permissões de privacidade.
                    </span>
                  </p>
                </div>
              )}
            </div>

            {/* Step Navigation Footer */}
            <div className="flex items-center justify-between gap-3 pt-4 border-t border-[#E6E8EF]">
              <button
                type="button"
                disabled={stepIndex === 0}
                onClick={() => setStepIndex((idx) => Math.max(0, idx - 1))}
                className="px-4 py-2.5 rounded-full border border-[#E6E8EF] text-xs font-medium text-[#141519] disabled:opacity-40 hover:bg-[#F7F7FA] inline-flex items-center gap-1.5 min-h-[44px]"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Anterior</span>
              </button>

              <button
                type="button"
                data-testid="interactive-player-next-btn"
                onClick={handleNextStep}
                className="px-6 py-3 rounded-full bg-[#141519] text-white text-xs font-medium hover:bg-[#2a2c34] transition-colors inline-flex items-center gap-2 min-h-[44px]"
              >
                {stepIndex === blocks.length - 1 ? (
                  <>
                    <Sparkles className="w-3.5 h-3.5 text-[#B8F57B]" />
                    <span>
                      {simulatedOffline ? 'Salvar Offline e Concluir' : 'Finalizar Atividade'}
                    </span>
                  </>
                ) : (
                  <>
                    <span>Próximo card</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
