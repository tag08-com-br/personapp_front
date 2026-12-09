import {
  ANAMNESIS_TEMPLATES,
  BASE_ANAMNESIS_QUESTIONS,
  getPatientAnamnesisHistory,
  getPendingAnamnesisRequests,
  shouldTriggerAnamnesisGate,
  validateAnamnesisResponses,
} from '@/packages/core/src/index';
import type {
  AnamnesisQuestion,
  AnamnesisRequest,
  AnamnesisSubmission,
  AnamnesisTemplate,
  UserRole,
} from '@/src/entities';

export const anamnesisService = {
  getBaseQuestions(): AnamnesisQuestion[] {
    return BASE_ANAMNESIS_QUESTIONS;
  },

  getClinicalTemplates(): AnamnesisTemplate[] {
    return ANAMNESIS_TEMPLATES;
  },

  shouldShowGate(params: {
    isAuthenticated: boolean;
    activeRole: UserRole;
    anamnesisCompleted: boolean;
    anamnesisSkipped: boolean;
    bypassAutostart?: boolean;
  }): boolean {
    return shouldTriggerAnamnesisGate(params);
  },

  getPendingForPatient(requests: AnamnesisRequest[], patientId: string): AnamnesisRequest[] {
    return getPendingAnamnesisRequests(requests, patientId);
  },

  getHistoryForPatient(
    history: AnamnesisSubmission[],
    patientId: string,
  ): AnamnesisSubmission[] {
    return getPatientAnamnesisHistory(history, patientId);
  },

  validateAnswers(
    questions: AnamnesisQuestion[],
    valuesById: Record<string, string | string[] | number | boolean | undefined>,
  ) {
    return validateAnamnesisResponses(questions, valuesById);
  },
};
