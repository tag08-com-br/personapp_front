import { useMemo, useState } from 'react';
import { usePersonapp } from '@/src/app/PersonappContext';
import type { MoodKey, PatientTask } from '@/src/entities';
import { MOOD_META } from '@/src/shared/ui';
import { gamificationService } from '../services/gamificationService';

export function usePatientTrail() {
  const {
    state,
    patientTab,
    setPatientTab,
    setActivitiesSubTab,
    activeTaskId,
    setActiveTaskId,
    selectedPatientProfessionalId,
    setSelectedPatientProfessionalId,
    setWorkspace,
    logTodayMood,
    toggleChecklistItem,
    answerQuizQuestion,
    completeTask,
    requestProfessionalLink,
    togglePrivacyPermission,
    revokeProfessionalLink,
  } = usePersonapp();

  const [selectedDayIndex, setSelectedDayIndex] = useState(state.moodHistory.length - 1);
  const [feedbackNotice, setFeedbackNotice] = useState<string | null>(null);

  const activeLinkedProfessionals = useMemo(() => {
    const activeIds = new Set(
      state.links.filter((l) => l.status === 'ativo').map((l) => l.professionalId),
    );
    return state.professionals.filter((p) => activeIds.has(p.id));
  }, [state.links, state.professionals]);

  const activeProfessional = useMemo(() => {
    return (
      activeLinkedProfessionals.find((p) => p.id === selectedPatientProfessionalId) ??
      activeLinkedProfessionals[0] ?? {
        id: 'pro-camila',
        name: state.activeProfessionalName,
        role: state.activeProfessionalRole,
      }
    );
  }, [
    activeLinkedProfessionals,
    selectedPatientProfessionalId,
    state.activeProfessionalName,
    state.activeProfessionalRole,
  ]);

  const visibleTasks: PatientTask[] = useMemo(() => {
    if (activeProfessional.id === 'pro-camila') {
      return state.tasks;
    }
    const partnerMatches = state.partnerTasks.filter(
      (t) => t.assignedById === activeProfessional.id,
    );
    return partnerMatches.length > 0 ? partnerMatches : state.partnerTasks;
  }, [activeProfessional.id, state.tasks, state.partnerTasks]);

  const adherence = useMemo(
    () => gamificationService.computeAdherence(visibleTasks),
    [visibleTasks],
  );
  const todayMood = state.moodHistory[state.moodHistory.length - 1]?.mood ?? 'feliz';

  // Level 2 selected task (null means Level 1 list view)
  const selectedTask = useMemo(
    () => (activeTaskId ? visibleTasks.find((t) => t.id === activeTaskId) ?? null : null),
    [visibleTasks, activeTaskId],
  );

  // Next recommended task for quick CTA from Trilha
  const nextRecommendedTask = useMemo(
    () => gamificationService.resolveActiveTask(visibleTasks, null),
    [visibleTasks],
  );

  const showToast = (msg: string) => {
    setFeedbackNotice(msg);
    setTimeout(() => setFeedbackNotice(null), 3200);
  };

  const openTaskExecution = (taskId: string) => {
    setActiveTaskId(taskId);
    setActivitiesSubTab('atividades');
    setPatientTab('atividades');
  };

  const selectPatientProfessional = (proId: string) => {
    setSelectedPatientProfessionalId(proId);
    setActiveTaskId(null);
  };

  const handleLogMood = (mood: MoodKey) => {
    logTodayMood(mood);
    showToast(`Humor "${MOOD_META[mood].label}" registrado para hoje.`);
  };

  const handleCompleteTask = (taskId: string, journalResponse?: string) => {
    completeTask(taskId, journalResponse);
    showToast('Atividade concluída e sincronizada com seu profissional!');
  };

  return {
    state,
    patientTab,
    setPatientTab,
    activeTaskId,
    setActiveTaskId,
    setWorkspace,
    activeLinkedProfessionals,
    activeProfessional,
    selectPatientProfessional,
    visibleTasks,
    adherence,
    todayMood,
    selectedTask,
    nextRecommendedTask,
    selectedDayIndex,
    setSelectedDayIndex,
    feedbackNotice,
    setFeedbackNotice,
    showToast,
    openTaskExecution,
    handleLogMood,
    toggleChecklistItem,
    answerQuizQuestion,
    handleCompleteTask,
    requestProfessionalLink,
    togglePrivacyPermission,
    revokeProfessionalLink,
  };
}

