import React, { Suspense, lazy, useMemo } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  Flame,
  Lock,
  NotebookPen,
  Sparkles,
  Target,
} from 'lucide-react';
import type {
  ActivityBlockResponse,
  ActivityInsightVaultItem,
  OfflineActivityQueueItem,
  PatientTask,
} from '@/src/entities';
import {
  calculateNonPunitiveProgress,
  computeTaskMicroStepProgress,
  getPendingOfflineItems,
  groupTasksByClinicalGoal,
} from '@/packages/core/src/index';
import { useNavigation } from '@/src/app/NavigationContext';
import { ChunkLoadingFallback, getToneSurface, TherapeuticBuddy } from '@/src/shared/ui';

// Lazy-load the heavy gamified player, vault & Confidential Diary independently from Professional bundles
const InteractivePlayer = lazy(() =>
  import('@/src/features/therapeutic-activities/components/InteractivePlayer').then((m) => ({
    default: m.InteractivePlayer,
  })),
);
const AchievementsVaultSection = lazy(() =>
  import('@/src/features/therapeutic-activities/components/AchievementsVaultSection').then((m) => ({
    default: m.AchievementsVaultSection,
  })),
);
const ConfidentialDiaryView = lazy(() =>
  import('@/src/features/confidential-diary').then((m) => ({
    default: m.ConfidentialDiaryView,
  })),
);

export const PatientActivitiesPanel = React.memo(function PatientActivitiesPanel({
  tasks,
  selectedTask,
  patientStreakDays,
  patientTotalXp,
  activeProfessionalName,
  activeProfessionalRole,
  vaultItems,
  offlineQueue,
  simulatedOffline,
  onToggleSimulatedOffline,
  onSelectTask,
  onSubmitInteractiveActivity,
  onSaveReflectionToDiary,
  onSyncOffline,
  onNotify,
}: {
  tasks: PatientTask[];
  selectedTask: PatientTask | null;
  patientStreakDays: number;
  patientTotalXp: number;
  activeProfessionalName: string;
  activeProfessionalRole: string;
  vaultItems: ActivityInsightVaultItem[];
  offlineQueue: OfflineActivityQueueItem[];
  simulatedOffline: boolean;
  onToggleSimulatedOffline: (next: boolean) => void;
  onSelectTask: (id: string | null) => void;
  onSubmitInteractiveActivity: (payload: {
    taskId: string;
    responses: ActivityBlockResponse[];
    forceOffline?: boolean;
  }) => { mode: 'synced' | 'queued'; insight?: ActivityInsightVaultItem };
  onSaveReflectionToDiary: (payload: { title: string; reflectionText: string }) => void;
  onSyncOffline: () => void;
  onNotify?: (msg: string) => void;
}) {
  const { activitiesSubTab, setActivitiesSubTab } = useNavigation();
  const pendingOffline = useMemo(() => getPendingOfflineItems(offlineQueue), [offlineQueue]);
  const weeklyProgress = useMemo(
    () =>
      calculateNonPunitiveProgress({
        vaultItems,
        tasks,
        weeklyGoalDays: 5,
      }),
    [vaultItems, tasks],
  );
  const goalGroups = useMemo(() => groupTasksByClinicalGoal(tasks), [tasks]);

  // =========================================================================
  // LEVEL 2: Execução Imersiva Sem Distrações (Duolingo Focus Mode)
  // =========================================================================
  if (activitiesSubTab === 'atividades' && selectedTask) {
    return (
      <div data-testid="activity-execution-level2" className="max-w-3xl mx-auto space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            data-testid="back-to-activities-list-btn"
            onClick={() => onSelectTask(null)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white border border-[#E6E8EF] hover:border-[#141519] text-xs font-semibold text-[#141519] transition-colors whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Voltar para Atividades</span>
          </button>

          <span className="text-xs text-[#646874]">
            Modo Foco · {activeProfessionalName}
          </span>
        </div>

        <Suspense
          fallback={<ChunkLoadingFallback label="Carregando experiência guiada..." compact />}
        >
          <InteractivePlayer
            task={selectedTask}
            vaultItems={vaultItems}
            allTasks={tasks}
            simulatedOffline={simulatedOffline}
            onToggleSimulatedOffline={onToggleSimulatedOffline}
            onSubmitActivity={onSubmitInteractiveActivity}
            onSaveReflectionToDiary={onSaveReflectionToDiary}
            onExitToList={() => onSelectTask(null)}
          />
        </Suspense>
      </div>
    );
  }

  // =========================================================================
  // LEVEL 1: Lista Encorajadora por Metas Terapêuticas + Sub-aba Diário
  // =========================================================================
  return (
    <div className="space-y-6">
      {/* Internal segmented bar — preserves 4-pillar navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Seções de Atividades e Diário Confidente"
          className="inline-flex items-center gap-1 p-1 bg-white border border-[#E6E8EF] rounded-full"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activitiesSubTab === 'atividades'}
            onClick={() => setActivitiesSubTab('atividades')}
            data-testid="subtab-atividades-trilha"
            className={`px-4 py-2 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              activitiesSubTab === 'atividades'
                ? 'bg-[#141519] text-white'
                : 'text-[#646874] hover:text-[#141519]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Atividades da Trilha</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activitiesSubTab === 'diario'}
            onClick={() => setActivitiesSubTab('diario')}
            data-testid="subtab-diario-confidente"
            className={`px-4 py-2 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              activitiesSubTab === 'diario'
                ? 'bg-[#141519] text-white'
                : 'text-[#646874] hover:text-[#141519]'
            }`}
          >
            <NotebookPen className="w-3.5 h-3.5" />
            <span>Diário Confidente</span>
            <Lock className="w-3 h-3 opacity-75" />
          </button>
        </div>
      </div>

      {activitiesSubTab === 'diario' ? (
        <Suspense fallback={<ChunkLoadingFallback label="Abrindo seu Diário Confidente..." />}>
          <ConfidentialDiaryView onNotify={onNotify} />
        </Suspense>
      ) : (
        <div data-testid="activities-list-level1" className="space-y-6">
          {/* Encouraging Non-Punitive Consistency Header (Duolingo-inspired, zero punishment) */}
          <section
            data-testid="duolingo-consistency-header"
            className="bg-[#D6F9A7] rounded-3xl border border-[#141519]/10 p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-5"
          >
            <div className="space-y-2.5 max-w-xl">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#1E4610]">
                <Flame className="w-4 h-4 shrink-0" />
                <span className="tabular-nums">{patientStreakDays} dias seguidos de constância</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{patientTotalXp} XP preservados</span>
              </div>
              <h2 className="font-display font-bold text-xl sm:text-2xl text-[#141519] leading-tight">
                Atividades com {activeProfessionalName}
              </h2>
              <p className="text-xs sm:text-sm text-[#141519]/80">
                {activeProfessionalRole} · Sem punição se precisar pausar um dia — escolha um card abaixo para entrar no modo foco, um passo por vez.
              </p>

              {/* Weekly Goal Progress Bar */}
              <div className="pt-1 space-y-1.5 max-w-md">
                <div className="flex items-center justify-between text-xs font-medium text-[#1E4610]">
                  <span>Meta gentil da semana</span>
                  <span className="font-mono font-bold tabular-nums">
                    {weeklyProgress.completedDaysThisWeek}/{weeklyProgress.weeklyGoalDays} dias ({weeklyProgress.percentage}%)
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-white/75 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#141519] transition-all duration-300"
                    style={{ width: `${Math.max(10, weeklyProgress.percentage)}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="shrink-0 self-end md:self-center">
              <TherapeuticBuddy size={84} />
            </div>
          </section>

          {/* Activities Grouped by Clinical Goal (Clean Single-Surface Sections — Zero Card-Inside-Card) */}
          <div className="space-y-5">
            {goalGroups.map((group) => (
              <section
                key={group.goal}
                data-testid={`activity-goal-group-${group.goal}`}
                className="bg-white rounded-3xl border border-[#E6E8EF] overflow-hidden"
              >
                <div className="px-6 py-4 border-b border-[#F0F1F6] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-2xl bg-[#EFECFF] text-[#5B3FD6] flex items-center justify-center shrink-0">
                      <Target className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-[11px] font-medium text-[#646874]">Meta Terapêutica</p>
                      <h3 className="font-display font-bold text-base text-[#141519]">
                        {group.goal}
                      </h3>
                    </div>
                  </div>
                  <span className="text-xs font-mono font-semibold text-[#646874] tabular-nums">
                    {group.completedCount}/{group.totalCount} concluída(s)
                  </span>
                </div>

                <div className="divide-y divide-[#F0F1F6]">
                  {group.tasks.map((t) => {
                    const tTone = getToneSurface(t.tone);
                    const micro = computeTaskMicroStepProgress(t);
                    return (
                      <div
                        key={t.id}
                        data-testid={`activity-list-row-${t.id}`}
                        className="px-6 py-4 hover:bg-[#F7F7FA] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1">
                          <span
                            className={`w-11 h-11 rounded-2xl font-display font-extrabold text-sm flex items-center justify-center shrink-0 tabular-nums ${tTone.cardBg} text-[#141519]`}
                          >
                            {t.numberLabel}
                          </span>
                          <div className="min-w-0 flex-1 space-y-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#EFECFF] text-[#5B3FD6] text-[10px] font-semibold">
                                {micro.goalLabel}
                              </span>
                              {micro.isDone && (
                                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#1E4610] bg-[#EAFAD8] px-2 py-0.5 rounded-full">
                                  <CheckCircle2 className="w-3 h-3" />
                                  <span>Concluída</span>
                                </span>
                              )}
                            </div>

                            <h4 className="font-display font-bold text-sm sm:text-base text-[#141519] leading-snug truncate">
                              {t.title}
                            </h4>

                            {/* Segmented Micro-Step Progress Bar */}
                            <div
                              data-testid={`activity-segmented-bar-${t.id}`}
                              className="flex items-center gap-2.5 max-w-sm"
                            >
                              <div className="flex items-center gap-1 flex-1" aria-hidden="true">
                                {Array.from({ length: micro.totalSteps }, (_, stepIdx) => (
                                  <span
                                    key={stepIdx}
                                    className={`h-1.5 flex-1 rounded-full transition-colors ${
                                      stepIdx < micro.completedSteps
                                        ? micro.isDone
                                          ? 'bg-[#1E4610]'
                                          : 'bg-[#141519]'
                                        : 'bg-[#E6E8EF]'
                                    }`}
                                  />
                                ))}
                              </div>
                              <span className="font-mono text-[11px] font-semibold text-[#141519] tabular-nums shrink-0">
                                {micro.stepsLabel}
                              </span>
                            </div>

                            {/* Clean Date / Frequency Footer */}
                            <p className="text-[11px] text-[#646874] font-mono tabular-nums">
                              {micro.frequencyLabel} · +{t.xpReward} XP
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          data-testid={`start-activity-${t.id}`}
                          onClick={() => onSelectTask(t.id)}
                          className={`px-5 py-2.5 rounded-full text-xs font-semibold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap self-start sm:self-center shrink-0 ${
                            micro.isDone
                              ? 'bg-[#EAFAD8] text-[#1E4610] hover:bg-[#D6F9A7]'
                              : 'bg-[#141519] text-white hover:bg-[#2a2c34]'
                          }`}
                        >
                          <span>{micro.isDone ? 'Revisar' : 'Iniciar'}</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>

          <Suspense
            fallback={<ChunkLoadingFallback label="Carregando cofre de conquistas..." compact />}
          >
            <AchievementsVaultSection
              vaultItems={vaultItems}
              weeklyProgress={weeklyProgress}
              pendingOfflineItems={pendingOffline}
              onSyncOffline={onSyncOffline}
            />
          </Suspense>
        </div>
      )}
    </div>
  );
});

