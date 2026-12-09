import { usePersonapp } from '@/src/app/PersonappContext';
import { anamnesisService } from '../services/anamnesisService';

export function useAnamnesis() {
  const {
    state,
    isAuthenticated,
    activeRole,
    activeAnamnesisModal,
    openAnamnesisModal,
    closeAnamnesisModal,
    skipBaseAnamnesis,
    submitAnamnesis,
    dispatchCustomAnamnesis,
    markPatientNotificationRead,
  } = usePersonapp();

  const bypassAutostart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  const shouldShowGate = anamnesisService.shouldShowGate({
    isAuthenticated,
    activeRole,
    anamnesisCompleted: state.anamnesisCompleted,
    anamnesisSkipped: state.anamnesisSkipped,
    bypassAutostart,
  });

  const pendingRequests = anamnesisService.getPendingForPatient(
    state.anamnesisRequests,
    state.patient.id,
  );

  const patientHistory = anamnesisService.getHistoryForPatient(
    state.anamnesisHistory,
    state.patient.id,
  );

  const latestBaseSubmission = patientHistory.find((h) => h.kind === 'base');
  const unreadNotificationsCount = state.patientNotifications.filter((n) => !n.read).length;

  return {
    patient: state.patient,
    anamnesisCompleted: state.anamnesisCompleted,
    anamnesisSkipped: state.anamnesisSkipped,
    shouldShowGate,
    baseQuestions: anamnesisService.getBaseQuestions(),
    templates: anamnesisService.getClinicalTemplates(),
    pendingRequests,
    patientHistory,
    latestBaseSubmission,
    notifications: state.patientNotifications,
    unreadNotificationsCount,
    activeAnamnesisModal,
    openAnamnesisModal,
    closeAnamnesisModal,
    skipBaseAnamnesis,
    submitAnamnesis,
    dispatchCustomAnamnesis,
    markPatientNotificationRead,
    getHistoryForPatientId: (patientId: string) =>
      anamnesisService.getHistoryForPatient(state.anamnesisHistory, patientId),
    getPendingForPatientId: (patientId: string) =>
      anamnesisService.getPendingForPatient(state.anamnesisRequests, patientId),
  };
}
