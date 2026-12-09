import {
  buildClinicalPatientBundle,
  calculateAdherenceStats,
  calculateFinancialSummary,
} from '@/packages/core/src/index';
import { formatCurrencyBRL } from '@/packages/utils/src/index';
import type { PersonappState } from '@/src/app/PersonappContext';

export const clinicalService = {
  getPatientBundle(state: PersonappState, selectedPatientId: string) {
    const camilaLink = state.links.find((l) => l.professionalId === 'pro-camila');
    return buildClinicalPatientBundle({
      selectedPatientId,
      primaryPatient: state.patient,
      rosterPatients: state.rosterPatients,
      primaryTasks: state.tasks,
      secondaryTasks: state.secondaryTasks,
      primaryMoods: state.moodHistory,
      secondaryMoods: state.secondaryMoods,
      notes: state.notes,
      documents: state.documents,
      primaryLink: camilaLink,
    });
  },

  getDashboardKpis(state: PersonappState) {
    const adherence = calculateAdherenceStats(state.tasks);
    const financialSummary = calculateFinancialSummary(state.financials);
    const unreadAlerts = state.alerts.filter((a) => !a.read).length;
    return {
      adherence,
      financialSummary,
      unreadAlerts,
      sessionsToday: state.agendaSlots.length,
      formatMoney: formatCurrencyBRL,
    };
  },
};
