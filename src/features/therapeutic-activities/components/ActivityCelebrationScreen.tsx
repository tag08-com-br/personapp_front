import React, { useState } from 'react';
import { Award, Check, CheckCircle2, CloudOff, Lock, NotebookPen, Sparkles, Wifi } from 'lucide-react';
import type { ActivityInsightVaultItem } from '@/src/entities';
import type { NonPunitiveProgress } from '@/packages/core/src/index';
import { TherapeuticBuddy } from '@/src/shared/ui';

export function ActivityCelebrationScreen({
  mode,
  taskTitle,
  xpReward,
  insight,
  weeklyProgress,
  reflectionSummary,
  onSaveReflectionToDiary,
  onClose,
}: {
  mode: 'synced' | 'queued';
  taskTitle: string;
  xpReward: number;
  insight?: ActivityInsightVaultItem;
  weeklyProgress: NonPunitiveProgress;
  reflectionSummary?: string;
  onSaveReflectionToDiary?: (payload: { title: string; reflectionText: string }) => void;
  onClose: () => void;
}) {
  const [savedToDiary, setSavedToDiary] = useState(false);

  const handleSaveToDiary = () => {
    if (savedToDiary || !onSaveReflectionToDiary) return;
    const text = [
      reflectionSummary,
      ...(insight?.highlights ?? []),
    ]
      .filter(Boolean)
      .join('\n');
    onSaveReflectionToDiary({
      title: `Reflexão · ${taskTitle}`,
      reflectionText: text,
    });
    setSavedToDiary(true);
  };

  return (
    <div data-testid="activity-celebration-screen" className="space-y-5 py-2">
      <div className="rounded-3xl bg-[#D6F9A7] p-6 sm:p-7 flex flex-col sm:flex-row items-center justify-between gap-5">
        <div className="space-y-2.5 text-center sm:text-left">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#1E4610]">
            {mode === 'queued' ? (
              <>
                <CloudOff className="w-4 h-4" />
                <span>Salvo no modo offline · Sincronização automática pendente</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" />
                <span>Atividade concluída · Enviada para o prontuário</span>
              </>
            )}
          </div>
          <h3 className="font-display font-bold text-2xl text-[#141519]">
            {mode === 'queued'
              ? 'Tudo salvo no seu dispositivo!'
              : `Parabéns por cuidar de você em "${taskTitle}"`}
          </h3>
          <p className="text-sm text-[#141519]/80">
            {mode === 'queued'
              ? 'Assim que sua conexão voltar, enviamos automaticamente seu registro e suas conquistas para sua especialista.'
              : weeklyProgress.encouragementMessage}
          </p>
        </div>

        <div className="shrink-0 flex flex-col items-center gap-2">
          <TherapeuticBuddy size={90} />
          <span className="text-xs font-mono font-bold text-[#141519] tabular-nums">
            +{xpReward} XP preservados
          </span>
        </div>
      </div>

      {/* Optional Bridge to Confidential Diary */}
      {onSaveReflectionToDiary && (
        <div className="rounded-2xl bg-[#F7F7FA] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-2xl bg-white text-[#141519] flex items-center justify-center shrink-0">
              <NotebookPen className="w-4 h-4" />
            </div>
            <div>
              <p className="font-display font-bold text-sm text-[#141519]">
                Guardar esta reflexão para você?
              </p>
              <p className="text-xs text-[#646874] flex items-center gap-1 mt-0.5">
                <Lock className="w-3 h-3 shrink-0" />
                <span>Salva uma cópia privada no seu Diário Confidente (só você lê).</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            data-testid="save-reflection-to-diary-btn"
            disabled={savedToDiary}
            onClick={handleSaveToDiary}
            className={`px-4 py-2.5 rounded-full text-xs font-semibold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              savedToDiary
                ? 'bg-[#EAFAD8] text-[#1E4610]'
                : 'bg-[#141519] text-white hover:bg-[#2a2c34]'
            }`}
          >
            {savedToDiary ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Salvo no Meu Diário Confidente</span>
              </>
            ) : (
              <>
                <NotebookPen className="w-3.5 h-3.5" />
                <span>Salvar reflexão também no Meu Diário Confidente</span>
              </>
            )}
          </button>
        </div>
      )}

      {/* Cofre de Conquistas / Insights Summary (borderless soft surface) */}
      {insight && (
        <div className="rounded-3xl bg-[#EFECFF] p-5 sm:p-6 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#2D205F]">
            <Sparkles className="w-4 h-4" />
            <span>Cofre de Conquistas &amp; Insights</span>
          </div>
          <p className="font-display font-bold text-lg text-[#141519]">
            {insight.headlineInsight}
          </p>
          <ul className="space-y-1.5 text-xs text-[#2D205F]">
            {insight.highlights.map((h, i) => (
              <li key={i} className="flex items-start gap-2">
                <span aria-hidden="true">·</span>
                <span>{h}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Progresso Sem Punição */}
      <div className="rounded-3xl bg-[#F7F7FA] p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#141519]">
            <Award className="w-4 h-4" />
            <span>Consistência gentil na semana</span>
          </div>
          <span className="font-mono text-xs font-bold tabular-nums text-[#141519]">
            {weeklyProgress.completedDaysThisWeek}/{weeklyProgress.weeklyGoalDays} dias
          </span>
        </div>
        <div className="h-2.5 rounded-full bg-[#E6E8EF] overflow-hidden">
          <div
            className="h-full rounded-full bg-[#141519] transition-all duration-300"
            style={{ width: `${weeklyProgress.percentage}%` }}
          />
        </div>
        <p className="text-xs text-[#646874]">{weeklyProgress.resumptionNote}</p>
      </div>

      <div className="flex items-center justify-between gap-3 pt-1">
        <span className="text-xs text-[#646874] inline-flex items-center gap-1.5">
          {mode === 'queued' ? <CloudOff className="w-3.5 h-3.5" /> : <Wifi className="w-3.5 h-3.5" />}
          <span>{mode === 'queued' ? 'Aguardando rede' : 'Sincronizado com sigilo'}</span>
        </span>
        <button
          type="button"
          data-testid="celebration-back-to-activities-btn"
          onClick={onClose}
          className="px-6 py-3 rounded-full bg-[#141519] text-white text-xs font-medium hover:bg-[#2a2c34] transition-colors min-h-[44px]"
        >
          Voltar para Atividades
        </button>
      </div>
    </div>
  );
}

