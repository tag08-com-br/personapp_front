import { useCallback, useMemo, useState } from 'react';
import { usePersonapp } from '@/src/app/PersonappContext';
import { getOrComputeCached } from '@/src/shared/api/memoryQueryCache';
import { clinicalService } from '../services/clinicalService';

/**
 * Optimized clinical record hook:
 * - Caches KPIs and patient clinical bundles in memory so unrelated state changes skip recomputation.
 * - Keeps volatile form text inputs (evolution note drafts) out of this hook so typing never re-renders the workspace.
 */
export function useClinicalRecord() {
  const {
    state,
    professionalTab,
    setProfessionalTab,
    clinicalViewMode,
    setClinicalViewMode,
    openPatientDetail,
    setWorkspace,
    selectedClinicalPatientId,
    setSelectedClinicalPatientId,
    markAlertRead,
    addClinicalNote,
  } = usePersonapp();

  const [prescribeOpen, setPrescribeOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const flashNotice = useCallback((msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 3200);
  }, []);

  const kpis = useMemo(
    () =>
      getOrComputeCached(
        'clinical-dashboard-kpis',
        [state.agendaSlots, state.tasks, state.alerts, state.financials],
        () => clinicalService.getDashboardKpis(state),
      ),
    [state.agendaSlots, state.tasks, state.alerts, state.financials],
  );

  const bundle = useMemo(
    () =>
      getOrComputeCached(
        `clinical-patient-bundle:${selectedClinicalPatientId}`,
        [
          selectedClinicalPatientId,
          state.patient,
          state.rosterPatients,
          state.links,
          state.tasks,
          state.secondaryTasks,
          state.moodHistory,
          state.secondaryMoods,
          state.notes,
          state.documents,
        ],
        () => clinicalService.getPatientBundle(state, selectedClinicalPatientId),
      ),
    [
      selectedClinicalPatientId,
      state.patient,
      state.rosterPatients,
      state.links,
      state.tasks,
      state.secondaryTasks,
      state.moodHistory,
      state.secondaryMoods,
      state.notes,
      state.documents,
    ],
  );

  const openPatientRecord = useCallback(
    (patientId: string) => {
      openPatientDetail(patientId);
    },
    [openPatientDetail],
  );

  const handleSaveNote = useCallback(
    (title: string, content: string) => {
      if (!content.trim()) return;
      addClinicalNote(title || 'Evolução Clínica', content, bundle.patient.id);
      flashNotice(`Evolução salva no prontuário de ${bundle.patient.name} com criptografia.`);
    },
    [addClinicalNote, bundle.patient.id, bundle.patient.name, flashNotice],
  );

  return {
    state,
    professionalTab,
    setProfessionalTab,
    clinicalViewMode,
    setClinicalViewMode,
    setWorkspace,
    selectedClinicalPatientId,
    setSelectedClinicalPatientId,
    openPatientRecord,
    markAlertRead,
    kpis,
    bundle,
    prescribeOpen,
    setPrescribeOpen,
    handleSaveNote,
    notice,
    setNotice,
    flashNotice,
  };
}
