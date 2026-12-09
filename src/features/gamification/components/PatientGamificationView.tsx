import React, { useMemo } from 'react';
import { ArrowRight, CalendarDays, Flame, Lock, MessageSquare, NotebookPen, Video } from 'lucide-react';
import { PriorityAnamnesisCard, useAnamnesis } from '@/src/features/anamnesis';
import type { MoodEntry, MoodKey, PatientSummary, PatientTask, ProfessionalLink } from '@/src/entities';
import {
  computePatientTrailHorizon,
  computeTaskMicroStepProgress,
  type AdherenceStats,
} from '@/packages/core/src/index';
import {
  getToneSurface,
  MOOD_META,
  MoodMascot,
  ProgressRing,
  TaskGeometricBadge,
  TherapeuticBuddy,
} from '@/src/shared/ui';

const ALL_MOODS: MoodKey[] = ['feliz', 'calmo', 'ansioso', 'cansado', 'irritado', 'triste'];

export function PatientGamificationView({
  patient,
  tasks,
  moodHistory,
  links,
  chatCount,
  adherence,
  todayMood,
  activeTask,
  selectedDayIndex,
  nonPunitiveEncouragement,
  activeProfessionalName,
  activeProfessionalRole,
  onSelectDay,
  onLogMood,
  onOpenTask,
  onOpenAllActivities,
  onOpenDiary,
  onOpenSession,
  onOpenMessages,
}: {
  patient: PatientSummary;
  tasks: PatientTask[];
  moodHistory: MoodEntry[];
  links: ProfessionalLink[];
  chatCount: number;
  adherence: AdherenceStats;
  todayMood: MoodKey;
  activeTask?: PatientTask;
  selectedDayIndex: number;
  nonPunitiveEncouragement: string;
  activeProfessionalName: string;
  activeProfessionalRole: string;
  onSelectDay: (index: number) => void;
  onLogMood: (mood: MoodKey) => void;
  onOpenTask: (taskId: string) => void;
  onOpenAllActivities: () => void;
  onOpenDiary: () => void;
  onOpenSession: () => void;
  onOpenMessages?: () => void;
}) {
  const { pendingRequests, openAnamnesisModal } = useAnamnesis();
  const trailHorizon = useMemo(
    () =>
      computePatientTrailHorizon({
        nextSessionLabel: patient.nextSessionLabel,
        tasks,
      }),
    [patient.nextSessionLabel, tasks],
  );

  return (
    <div className="space-y-6">
      {/* Compact Temporal Horizon Summary ("Próxima sessão · metas ativas da semana") */}
      <section
        data-testid="patient-trail-horizon-summary"
        aria-label="Resumo do próximo marco"
        className="bg-white rounded-3xl border border-[#E6E8EF] px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-2xl bg-[#EFECFF] text-[#5B3FD6] flex items-center justify-center shrink-0">
            <CalendarDays className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#5B3FD6]">
              Próximo Marco da Jornada
            </p>
            <p className="text-xs sm:text-sm font-display font-bold text-[#141519] truncate">
              {trailHorizon.summaryLine}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <span className="font-mono text-xs font-semibold text-[#646874] tabular-nums">
            {trailHorizon.completedTasksCount}/{trailHorizon.totalTasksCount} atividades
          </span>
          <button
            type="button"
            onClick={onOpenSession}
            className="px-3.5 py-1.5 rounded-full bg-[#F7F7FA] hover:bg-[#ECEEF4] text-xs font-semibold text-[#141519] transition-colors whitespace-nowrap"
          >
            Ver Sessões
          </button>
        </div>
      </section>
      {/* Interactive Mood Selector Bar */}
      <section
        aria-label="Registro rápido de humor"
        className="bg-white rounded-3xl border border-[#E6E8EF] p-4 sm:p-5"
      >
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h2 className="font-display font-bold text-base text-[#141519]">
              Check-in emocional diário
            </h2>
            <p className="text-xs text-[#646874] mt-0.5">
              Toque em uma expressão para registrar seu momento · Compartilhado apenas conforme sua privacidade
            </p>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
            {ALL_MOODS.map((mood) => {
              const meta = MOOD_META[mood];
              const active = todayMood === mood;
              return (
                <button
                  key={mood}
                  type="button"
                  onClick={() => onLogMood(mood)}
                  aria-pressed={active}
                  className={`flex items-center gap-2 px-3 py-2 rounded-2xl transition-all min-h-[44px] ${
                    active
                      ? 'bg-[#141519] text-white'
                      : 'bg-[#F7F7FA] text-[#141519] hover:bg-[#ECEEF5]'
                  }`}
                >
                  <MoodMascot mood={mood} size={26} />
                  <span className="text-xs font-medium whitespace-nowrap">{meta.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <PriorityAnamnesisCard
        requests={pendingRequests}
        onStartRequest={(req) => openAnamnesisModal({ mode: 'custom', request: req })}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-6">
          {/* Hero Lime Card + Therapeutic Buddy */}
          <section className="bg-[#D6F9A7] rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5 border border-[#141519]/10">
            <div className="space-y-3 max-w-lg">
              <div className="flex items-center gap-2 text-xs font-medium text-[#1E4610]">
                <Flame className="w-4 h-4" />
                <span className="tabular-nums">{nonPunitiveEncouragement}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{patient.totalXp} XP</span>
              </div>
              <h2 className="text-2xl font-display font-bold text-[#141519] leading-tight">
                Mantenha sua jornada terapêutica no ritmo
              </h2>
              <p className="text-sm text-[#141519]/80">
                No plano com <strong>{activeProfessionalName}</strong> ({activeProfessionalRole}), você concluiu{' '}
                <strong className="tabular-nums">
                  {adherence.completed} de {adherence.total}
                </strong>{' '}
                atividades esta semana. Seu progresso nunca zera.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                {activeTask && (
                  <button
                    type="button"
                    onClick={() => onOpenTask(activeTask.id)}
                    className="px-5 py-2.5 rounded-full bg-[#141519] text-white text-xs font-medium hover:bg-[#2a2c34] transition-colors inline-flex items-center gap-2 whitespace-nowrap"
                  >
                    <span>Continuar próxima atividade</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={onOpenSession}
                  className="px-4 py-2.5 rounded-full bg-white/85 text-[#141519] text-xs font-medium hover:bg-white transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Video className="w-3.5 h-3.5" />
                  <span>Sessões · {activeProfessionalName.split(' ')[0]} {activeProfessionalName.split(' ')[1]}</span>
                </button>
              </div>
            </div>

            <div className="flex items-center gap-4 self-end sm:self-center">
              <div className="bg-white/80 rounded-2xl p-3 flex flex-col items-center gap-1">
                <ProgressRing percentage={adherence.percentage} size={60} strokeWidth={6} />
                <span className="text-[11px] font-medium text-[#141519]">Progresso</span>
              </div>
              <TherapeuticBuddy size={92} />
            </div>
          </section>

          {/* Sleep & Stress Sparkline Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-[#FFE0B8] rounded-3xl p-5 border border-[#141519]/10 flex flex-col justify-between gap-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-display font-semibold text-[#141519]">
                  Duração do Sono
                </span>
                <span className="text-xs text-[#5A320A] font-medium">Últimos 7 dias</span>
              </div>
              <div className="flex items-end justify-between gap-2 h-16 pt-2 px-1" aria-hidden="true">
                {moodHistory.map((m) => (
                  <div key={m.id} className="flex-1 flex flex-col items-center justify-end h-14">
                    <div className="w-3 h-12 rounded-full bg-[#F5C58E]/50 flex items-end overflow-hidden">
                      <div
                        className="w-full rounded-full bg-[#E9853A]"
                        style={{ height: `${Math.round((m.sleepHours / 9) * 48)}px` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-2xl font-display font-bold tabular-nums text-[#141519]">
                  {patient.sleepAvgLabel}
                </span>
                <span className="text-xs text-[#5A320A]">Meta: 7h 30min</span>
              </div>
            </div>

            <div className="bg-[#DCD2FF] rounded-3xl p-5 border border-[#141519]/10 flex flex-col justify-between gap-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-display font-semibold text-[#141519]">
                  Indicador de Estresse
                </span>
                <span className="text-xs text-[#2D205F] font-medium">Variação semanal</span>
              </div>
              <div className="flex items-end justify-between gap-2 h-16 pt-2 px-1" aria-hidden="true">
                {moodHistory.map((m) => (
                  <div key={m.id} className="flex-1 flex flex-col items-center justify-end h-14">
                    <div className="w-3 h-12 rounded-full bg-[#BFAFF9]/50 flex items-end overflow-hidden">
                      <div
                        className="w-full rounded-full bg-[#8E77F5]"
                        style={{ height: `${Math.round((m.stressLevel / 10) * 48)}px` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-2xl font-display font-bold text-[#141519]">
                  {patient.stressLabel}
                </span>
                <span className="text-xs text-[#2D205F]">Tendência estável</span>
              </div>
            </div>
          </div>

          {/* Numbered Trail Cards */}
          <section aria-label="Atividades da trilha terapêutica" className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display font-bold text-lg text-[#141519]">
                  Trilha com {activeProfessionalName}
                </h2>
                <p className="text-xs text-[#646874]">
                  {activeProfessionalRole} · Plano terapêutico dedicado
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenAllActivities}
                className="text-xs font-medium text-[#141519] hover:underline shrink-0"
              >
                Ver todas ({tasks.length})
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {tasks.map((task) => {
                const tone = getToneSurface(task.tone);
                const micro = computeTaskMicroStepProgress(task);
                return (
                  <div
                    key={task.id}
                    data-testid={`trail-task-card-${task.id}`}
                    className="bg-white rounded-3xl border border-[#E6E8EF] overflow-hidden flex flex-col justify-between"
                  >
                    <div className={`${tone.cardBg} p-5 flex items-start justify-between gap-3`}>
                      <div className="min-w-0 space-y-2">
                        <div className="flex items-center gap-2">
                          <span className="text-2xl font-display font-extrabold tabular-nums text-[#141519] leading-none">
                            {task.numberLabel}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full bg-white/80 text-[#141519] text-[10px] font-semibold truncate">
                            {micro.goalLabel}
                          </span>
                        </div>
                        <h3 className="font-display font-bold text-base text-[#141519] leading-snug">
                          {task.title}
                        </h3>
                      </div>
                      <TaskGeometricBadge tone={task.tone} />
                    </div>

                    <div className="p-5 flex flex-col justify-between gap-4 flex-1">
                      {/* Segmented Micro-Steps Bar */}
                      <div
                        data-testid={`trail-segmented-bar-${task.id}`}
                        className="space-y-1.5"
                      >
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-medium text-[#646874]">Progresso do card</span>
                          <span className="font-mono font-bold text-[#141519] tabular-nums">
                            {micro.stepsLabel}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5" aria-hidden="true">
                          {Array.from({ length: micro.totalSteps }, (_, stepIdx) => (
                            <span
                              key={stepIdx}
                              className={`h-2 flex-1 rounded-full transition-colors ${
                                stepIdx < micro.completedSteps
                                  ? micro.isDone
                                    ? 'bg-[#1E4610]'
                                    : 'bg-[#141519]'
                                  : 'bg-[#ECEEF4]'
                              }`}
                            />
                          ))}
                        </div>
                      </div>

                      {/* Sleek Footer: Date/Frequency + Action */}
                      <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#F0F1F6]">
                        <span className="text-[11px] font-mono text-[#646874] tabular-nums truncate">
                          {micro.frequencyLabel} · +{task.xpReward} XP
                        </span>
                        <button
                          type="button"
                          onClick={() => onOpenTask(task.id)}
                          className={`px-4 py-2 rounded-full text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                            micro.isDone
                              ? 'bg-[#EAFAD8] text-[#1E4610] hover:bg-[#D6F9A7]'
                              : 'bg-[#141519] text-white hover:bg-[#2a2c34]'
                          }`}
                        >
                          {micro.isDone ? 'Revisar' : 'Executar'}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right Column: Weekly Strip, Mood Calendar & Quick Chat */}
        <div className="lg:col-span-4 space-y-6">
          <section className="bg-white rounded-3xl border border-[#E6E8EF] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-base text-[#141519]">Semana Atual</h2>
              <span className="text-xs text-[#646874]">Dezembro 2026</span>
            </div>

            <div className="grid grid-cols-7 gap-1.5">
              {moodHistory.map((day, idx) => {
                const selected = idx === selectedDayIndex;
                return (
                  <button
                    key={day.id}
                    type="button"
                    onClick={() => onSelectDay(idx)}
                    className={`flex flex-col items-center py-2.5 rounded-2xl transition-colors ${
                      selected
                        ? 'bg-[#141519] text-white'
                        : 'bg-[#F7F7FA] text-[#141519] hover:bg-[#ECEEF4]'
                    }`}
                  >
                    <span className={`text-[10px] font-medium ${selected ? 'text-white/75' : 'text-[#646874]'}`}>
                      {day.dayShort}
                    </span>
                    <span className="text-xs font-display font-bold tabular-nums mt-1">
                      {String(day.dayNumber).padStart(2, '0')}
                    </span>
                  </button>
                );
              })}
            </div>

            {moodHistory[selectedDayIndex] && (
              <div className="p-3.5 rounded-2xl bg-[#F7F7FA] flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <MoodMascot mood={moodHistory[selectedDayIndex].mood} size={36} />
                  <div>
                    <p className="text-xs font-medium text-[#141519]">
                      {moodHistory[selectedDayIndex].dateLabel} ·{' '}
                      {MOOD_META[moodHistory[selectedDayIndex].mood].label}
                    </p>
                    <p className="text-xs text-[#646874] tabular-nums">
                      Sono: {moodHistory[selectedDayIndex].sleepHours}h · Estresse:{' '}
                      {moodHistory[selectedDayIndex].stressLevel}/10
                    </p>
                  </div>
                </div>
              </div>
            )}
          </section>

          <section className="bg-white rounded-3xl border border-[#E6E8EF] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-base text-[#141519]">
                Calendário de Humor
              </h2>
              <span className="text-xs text-[#646874]">Últimos 14 dias</span>
            </div>

            <div className="grid grid-cols-7 gap-2">
              {[...moodHistory, ...moodHistory].map((entry, i) => (
                <div
                  key={`${entry.id}-${i}`}
                  title={`${entry.dateLabel}: ${MOOD_META[entry.mood].label}`}
                  className="aspect-square rounded-xl flex items-center justify-center bg-[#F7F7FA]"
                >
                  <MoodMascot mood={entry.mood} size={28} />
                </div>
              ))}
            </div>

            <div className="bg-[#B8F57B] rounded-2xl p-4 flex items-center justify-between">
              <div>
                <p className="text-[11px] font-medium text-[#1E4610]">Resumo predominante</p>
                <p className="text-xl font-display font-bold text-[#141519]">
                  {MOOD_META[todayMood].label}
                </p>
                <p className="text-xs text-[#141519]/75 mt-0.5">
                  Consistência positiva nos últimos dias
                </p>
              </div>
              <MoodMascot mood={todayMood} size={46} />
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="p-2.5 rounded-2xl bg-[#F7F7FA]">
                <p className="text-[11px] text-[#646874]">Sessões</p>
                <p className="text-sm font-display font-bold tabular-nums text-[#141519] mt-0.5">
                  10/12
                </p>
              </div>
              <div className="p-2.5 rounded-2xl bg-[#F7F7FA]">
                <p className="text-[11px] text-[#646874]">Disciplina</p>
                <p className="text-sm font-display font-bold tabular-nums text-[#141519] mt-0.5">
                  {adherence.percentage}%
                </p>
              </div>
              <div className="p-2.5 rounded-2xl bg-[#F7F7FA]">
                <p className="text-[11px] text-[#646874]">Vínculos</p>
                <p className="text-sm font-display font-bold tabular-nums text-[#141519] mt-0.5">
                  {links.filter((l) => l.status === 'ativo').length}
                </p>
              </div>
            </div>
          </section>

          <section className="bg-white rounded-3xl border border-[#E6E8EF] p-5 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs text-[#1E4610] font-medium flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5" />
                <span>Espaço privado · Só você lê</span>
              </p>
              <p className="font-display font-bold text-sm text-[#141519] mt-1">
                Diário Confidente (Notas rápidas)
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenDiary}
              data-testid="open-diary-from-trail-btn"
              className="px-4 py-2 rounded-full bg-[#141519] text-white text-xs font-medium hover:bg-[#2a2c34] transition-colors shrink-0 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <NotebookPen className="w-3.5 h-3.5" />
              <span>Abrir Diário</span>
            </button>
          </section>

          <section className="bg-[#141519] text-white rounded-3xl p-5 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs text-white/70 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-[#B8F57B]" />
                <span>Canal direto criptografado</span>
              </p>
              <p className="font-display font-bold text-sm mt-1">
                {chatCount} mensagens com {activeProfessionalName}
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenMessages ?? onOpenSession}
              className="px-4 py-2 rounded-full bg-white text-[#141519] text-xs font-medium hover:bg-[#B8F57B] transition-colors shrink-0 inline-flex items-center gap-1.5"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Abrir Chat</span>
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}
