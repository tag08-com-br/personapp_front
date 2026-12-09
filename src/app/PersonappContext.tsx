import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type {
  ActivityBlock,
  ActivityBlockResponse,
  ActivityInsightVaultItem,
  AnamnesisAnswer,
  AnamnesisQuestion,
  AnamnesisRequest,
  AnamnesisSubmission,
  AudioCaptureData,
  BilateralInviteDirection,
  BilateralInviteRecord,
  ChatMessage,
  ClinicalAlert,
  ClinicalDocument,
  ClinicalNote,
  ClinicalScaleEntry,
  ClinicalSessionRecord,
  ClinicalTimelineEntry,
  ClinicExpenseRecord,
  ConfidentialDiaryNote,
  CredentialVerificationStatus,
  EthicalContactRequest,
  ExpenseCategory,
  FinancialSessionRecord,
  FiscalDocumentRecord,
  MoodEntry,
  MoodKey,
  NextSessionNotebookItem,
  OfflineActivityQueueItem,
  PastelTone,
  PatientNotification,
  PatientSessionAccount,
  PatientSummary,
  PatientTab,
  PatientTask,
  PaymentMethod,
  PhotoAttachmentData,
  PrivacyAuditLogEntry,
  PrivacyPermissions,
  ProfessionalAvailabilityConfig,
  ProfessionalLink,
  ProfessionalProfile,
  ProfessionalTab,
  ScheduledSlot,
  SessionModality,
  SessionPolicyConfig,
  SmartChatAttachment,
  SmartChatInteractiveCard,
  SmartChatQuickReplyTemplate,
  SmartChatSharedDiaryRef,
  SmartChatThread,
  SosSupportSignal,
  TaskKind,
  TaxProfileConfig,
  TopWorkspace,
  TrustedEmergencyContact,
  UserRole,
} from '@/src/entities';
import {
  appendPrivacyAuditLog,
  buildActivityCompletionInsights,
  buildAttendanceDeclarationDocument,
  buildFiscalDocumentForRecord,
  buildLinkAfterExplicitAcceptance,
  buildOutOfOfficeAutoReply,
  buildTransferOfCarePackage,
  calculatePaymentFeeBreakdown,
  canRoleAcceptBilateralInvite,
  canTransitionSessionStatus,
  completeTaskInList,
  computeScaleScoreFromAnswers,
  createBilateralInvite,
  createCustomAnamnesisDispatch,
  createEthicalContactRequest,
  createSosSupportSignal,
  DEFAULT_PRIVACY_PERMISSIONS,
  describeAuthorizedClinicalScopes,
  enqueueOfflineSubmission,
  estimateInteractionMinutes,
  ANCHOR_DATE_LABEL,
  evaluateCancellationPolicy,
  evaluateFinancialGatekeeper,
  evaluateQuietHoursStatus,
  evaluateReschedulePolicy,
  executeSessionDominoEffect,
  extractDiaryTitleAndBody,
  getPendingOfflineItems,
  isQuietHoursActive,
  normalizeAvailabilityConfig,
  normalizePrivacyPermissions,
  processPackagePurchase,
  recordAnamnesisSubmission,
  SEED_ACTIVITY_INSIGHTS_VAULT,
  SEED_AGENDA_SLOTS,
  SEED_ALERTS,
  SEED_ANAMNESIS_HISTORY,
  SEED_ANAMNESIS_REQUESTS,
  SEED_AVAILABILITY_CONFIG,
  SEED_BILATERAL_INVITES,
  SEED_CHAT,
  SEED_CLINIC_EXPENSES,
  SEED_CLINICAL_SCALES,
  SEED_CLINICAL_SESSIONS,
  SEED_CLINICAL_TIMELINE,
  SEED_DIARY_NOTES,
  SEED_DOCUMENTS,
  SEED_ETHICAL_CONTACT_REQUESTS,
  SEED_FINANCIALS,
  SEED_FISCAL_DOCUMENTS,
  SEED_LINKS,
  SEED_MOOD_HISTORY,
  SEED_NEXT_SESSION_NOTEBOOK,
  SEED_NOTES,
  SEED_PARTNER_CHAT_THREADS,
  SEED_PARTNER_TASKS,
  SEED_PATIENT,
  SEED_PATIENT_NOTIFICATIONS,
  SEED_PATIENT_SESSION_ACCOUNTS,
  SEED_PRIVACY_AUDIT_LOGS,
  SEED_PROFESSIONALS,
  SEED_QUICK_REPLY_TEMPLATES,
  SEED_ROSTER_PATIENTS,
  SEED_SECONDARY_MOODS,
  SEED_SECONDARY_TASKS,
  SEED_SESSION_POLICY,
  SEED_SMART_CHAT_THREADS,
  SEED_SOS_SIGNALS,
  SEED_TASKS,
  SEED_TAX_PROFILE,
  SEED_TRUSTED_CONTACTS,
  STANDARDIZED_SCALE_DEFINITIONS,
  toggleChecklistItemInList,
  toggleDiaryNoteShareWithProfessional,
  toggleLinkPermission,
  type VisibleClinicalSnapshot,
} from '@/packages/core/src/index';
import {
  clearCachedSnapshot,
  readCachedSnapshot,
  scheduleCachedSnapshotWrite,
} from '@/src/shared/api/queryCache';
import {
  NavigationProvider,
  useNavigation,
  useNavigationActions,
  type NavigationContextValue,
} from './NavigationContext';

export interface PersonappState {
  patient: PatientSummary;
  rosterPatients: PatientSummary[];
  professionals: ProfessionalProfile[];
  links: ProfessionalLink[];
  tasks: PatientTask[];
  secondaryTasks: PatientTask[];
  moodHistory: MoodEntry[];
  secondaryMoods: Record<string, MoodEntry[]>;
  agendaSlots: ScheduledSlot[];
  alerts: ClinicalAlert[];
  notes: ClinicalNote[];
  documents: ClinicalDocument[];
  financials: FinancialSessionRecord[];
  chatMessages: ChatMessage[];
  activeProfessionalName: string;
  activeProfessionalRole: string;
  activeProfessionalRegistry: string;
  activeProfessionalCredentialStatus: CredentialVerificationStatus;
  activeProfessionalCredentialVerifiedAt?: string;
  privacyAuditLog: PrivacyAuditLogEntry[];
  onboardingCompleted: boolean;
  anamnesisCompleted: boolean;
  anamnesisSkipped: boolean;
  anamnesisHistory: AnamnesisSubmission[];
  anamnesisRequests: AnamnesisRequest[];
  patientNotifications: PatientNotification[];
  insightsVault: ActivityInsightVaultItem[];
  offlineQueue: OfflineActivityQueueItem[];
  sessionPolicy: SessionPolicyConfig;
  availabilityConfig: ProfessionalAvailabilityConfig;
  patientSessionAccounts: PatientSessionAccount[];
  clinicalSessions: ClinicalSessionRecord[];
  clinicalTimeline: ClinicalTimelineEntry[];
  taxProfile: TaxProfileConfig;
  clinicExpenses: ClinicExpenseRecord[];
  fiscalDocuments: FiscalDocumentRecord[];
  smartChatThreads: SmartChatThread[];
  smartChatOutOfOffice: boolean;
  smartChatTemplates: SmartChatQuickReplyTemplate[];
  nextSessionNotebook: NextSessionNotebookItem[];
  walletUnreadUpdatesCount: number;
  recentCompletedSessionIds: string[];
  diaryNotes: ConfidentialDiaryNote[];
  trustedContacts: TrustedEmergencyContact[];
  sosSignals: SosSupportSignal[];
  ethicalContactRequests: EthicalContactRequest[];
  bilateralInvites: BilateralInviteRecord[];
  clinicalScales: ClinicalScaleEntry[];
  partnerTasks: PatientTask[];
}

function createInitialState(): PersonappState {
  return {
    patient: SEED_PATIENT,
    rosterPatients: SEED_ROSTER_PATIENTS,
    professionals: SEED_PROFESSIONALS,
    links: SEED_LINKS,
    tasks: SEED_TASKS,
    secondaryTasks: SEED_SECONDARY_TASKS,
    moodHistory: SEED_MOOD_HISTORY,
    secondaryMoods: SEED_SECONDARY_MOODS,
    agendaSlots: SEED_AGENDA_SLOTS,
    alerts: SEED_ALERTS,
    notes: SEED_NOTES,
    documents: SEED_DOCUMENTS,
    financials: SEED_FINANCIALS,
    chatMessages: SEED_CHAT,
    activeProfessionalName: 'Dra. Camila Mendes',
    activeProfessionalRole: 'Psicólogo(a)',
    activeProfessionalRegistry: 'CRP 06/148290',
    activeProfessionalCredentialStatus: 'verified',
    activeProfessionalCredentialVerifiedAt: '12/10/2026',
    privacyAuditLog: SEED_PRIVACY_AUDIT_LOGS,
    onboardingCompleted: true,
    anamnesisCompleted: true,
    anamnesisSkipped: false,
    anamnesisHistory: SEED_ANAMNESIS_HISTORY,
    anamnesisRequests: SEED_ANAMNESIS_REQUESTS,
    patientNotifications: SEED_PATIENT_NOTIFICATIONS,
    insightsVault: SEED_ACTIVITY_INSIGHTS_VAULT,
    offlineQueue: [],
    sessionPolicy: SEED_SESSION_POLICY,
    availabilityConfig: SEED_AVAILABILITY_CONFIG,
    patientSessionAccounts: SEED_PATIENT_SESSION_ACCOUNTS,
    clinicalSessions: SEED_CLINICAL_SESSIONS,
    clinicalTimeline: SEED_CLINICAL_TIMELINE,
    taxProfile: SEED_TAX_PROFILE,
    clinicExpenses: SEED_CLINIC_EXPENSES,
    fiscalDocuments: SEED_FISCAL_DOCUMENTS,
    smartChatThreads: [...SEED_SMART_CHAT_THREADS, ...SEED_PARTNER_CHAT_THREADS],
    smartChatOutOfOffice: false,
    smartChatTemplates: SEED_QUICK_REPLY_TEMPLATES,
    nextSessionNotebook: SEED_NEXT_SESSION_NOTEBOOK,
    walletUnreadUpdatesCount: 0,
    recentCompletedSessionIds: [],
    diaryNotes: SEED_DIARY_NOTES,
    trustedContacts: SEED_TRUSTED_CONTACTS,
    sosSignals: SEED_SOS_SIGNALS,
    ethicalContactRequests: SEED_ETHICAL_CONTACT_REQUESTS,
    bilateralInvites: SEED_BILATERAL_INVITES,
    clinicalScales: SEED_CLINICAL_SCALES,
    partnerTasks: SEED_PARTNER_TASKS,
  };
}

function normalizeHydratedState(raw: PersonappState): PersonappState {
  const normalizedLinks: ProfessionalLink[] = (raw.links ?? SEED_LINKS).map((link) => ({
    ...link,
    permissions: normalizePrivacyPermissions(
      link.permissions as Partial<PrivacyPermissions> & {
        shareMoodAndSleep?: boolean;
        shareJournal?: boolean;
      },
    ),
  }));

  const normalizedProfessionals: ProfessionalProfile[] = (
    raw.professionals ?? SEED_PROFESSIONALS
  ).map((pro) => {
    const legacyPro = pro as ProfessionalProfile & { verified?: boolean; rating?: number };
    const { rating: _removedLegacyRating, ...cleanPro } = legacyPro;
    const seedMatch = SEED_PROFESSIONALS.find((s) => s.id === pro.id);
    const credentialStatus: CredentialVerificationStatus =
      pro.credentialStatus ??
      seedMatch?.credentialStatus ??
      (legacyPro.verified ? 'verified' : 'pending');
    return {
      ...cleanPro,
      credentialStatus,
      credentialVerifiedAt:
        pro.credentialVerifiedAt ?? seedMatch?.credentialVerifiedAt,
      modalities: pro.modalities ?? seedMatch?.modalities,
      audiences: pro.audiences ?? seedMatch?.audiences,
      languages: pro.languages ?? seedMatch?.languages,
      focusTopics: pro.focusTopics ?? seedMatch?.focusTopics,
    };
  });

  return {
    ...raw,
    links: normalizedLinks,
    professionals: normalizedProfessionals,
    activeProfessionalCredentialStatus:
      raw.activeProfessionalCredentialStatus ?? 'verified',
    activeProfessionalCredentialVerifiedAt:
      raw.activeProfessionalCredentialVerifiedAt ?? '12/10/2026',
    privacyAuditLog:
      Array.isArray(raw.privacyAuditLog) && raw.privacyAuditLog.length > 0
        ? raw.privacyAuditLog
        : SEED_PRIVACY_AUDIT_LOGS,
    diaryNotes: Array.isArray(raw.diaryNotes) ? raw.diaryNotes : SEED_DIARY_NOTES,
    trustedContacts:
      Array.isArray(raw.trustedContacts) && raw.trustedContacts.length > 0
        ? raw.trustedContacts
        : SEED_TRUSTED_CONTACTS,
    sosSignals: Array.isArray(raw.sosSignals) ? raw.sosSignals : SEED_SOS_SIGNALS,
    ethicalContactRequests: Array.isArray(raw.ethicalContactRequests)
      ? raw.ethicalContactRequests
      : SEED_ETHICAL_CONTACT_REQUESTS,
    availabilityConfig: normalizeAvailabilityConfig(raw.availabilityConfig),
    bilateralInvites:
      Array.isArray(raw.bilateralInvites) && raw.bilateralInvites.length > 0
        ? raw.bilateralInvites
        : SEED_BILATERAL_INVITES,
    clinicalScales:
      Array.isArray(raw.clinicalScales) && raw.clinicalScales.length > 0
        ? raw.clinicalScales
        : SEED_CLINICAL_SCALES,
    taxProfile: {
      ...SEED_TAX_PROFILE,
      ...(raw.taxProfile ?? {}),
      applyDefaultTaxReserve:
        raw.taxProfile?.applyDefaultTaxReserve ?? SEED_TAX_PROFILE.applyDefaultTaxReserve,
      requirePatientCpfForReceipt:
        raw.taxProfile?.requirePatientCpfForReceipt ?? SEED_TAX_PROFILE.requirePatientCpfForReceipt,
      monthlyRevenueGoal:
        raw.taxProfile?.monthlyRevenueGoal ?? SEED_TAX_PROFILE.monthlyRevenueGoal,
    },
    smartChatThreads: (() => {
      const existing = Array.isArray(raw.smartChatThreads) && raw.smartChatThreads.length > 0
        ? raw.smartChatThreads
        : SEED_SMART_CHAT_THREADS;
      const existingIds = new Set(existing.map((t) => t.id));
      const missingPartnerThreads = SEED_PARTNER_CHAT_THREADS.filter((t) => !existingIds.has(t.id));
      const enriched = existing.map((t) => {
        const seedMatch = [...SEED_SMART_CHAT_THREADS, ...SEED_PARTNER_CHAT_THREADS].find(
          (s) => s.id === t.id,
        );
        return {
          ...t,
          professionalId: t.professionalId ?? seedMatch?.professionalId ?? 'pro-camila',
          professionalSpecialty: t.professionalSpecialty ?? seedMatch?.professionalSpecialty ?? 'Psicologia',
          isQuietHoursNow: t.isQuietHoursNow ?? seedMatch?.isQuietHoursNow,
        };
      });
      return [...enriched, ...missingPartnerThreads];
    })(),
    partnerTasks:
      Array.isArray(raw.partnerTasks) && raw.partnerTasks.length > 0
        ? raw.partnerTasks
        : SEED_PARTNER_TASKS,
  };
}

export interface PersonappDataContextValue {
  state: PersonappState;
  isAuthenticated: boolean;
  activeRole: UserRole;
  loginAsRole: (role: UserRole, customName?: string) => void;
  logout: () => void;
  simulatedOffline: boolean;
  setSimulatedOffline: (offline: boolean) => void;

  // Domain actions
  logTodayMood: (mood: MoodKey) => void;
  toggleChecklistItem: (taskId: string, itemId: string) => void;
  answerQuizQuestion: (taskId: string, questionId: string, answer: 'sim' | 'nao') => void;
  completeTask: (taskId: string, journalResponse?: string) => void;
  completeInteractiveActivity: (payload: {
    taskId: string;
    responses: ActivityBlockResponse[];
    forceOffline?: boolean;
  }) => { mode: 'synced' | 'queued'; insight?: ActivityInsightVaultItem };
  syncOfflineQueue: () => number;
  assignNewTask: (payload: {
    patientId?: string;
    title: string;
    subtitle: string;
    description: string;
    kind: TaskKind;
    tone: PastelTone;
    dueLabel: string;
    alsoSendInChat?: boolean;
    blocks?: ActivityBlock[];
    xpReward?: number;
    clinicalGoal?: string;
  }) => void;
  requestProfessionalLink: (professionalId: string, selectedSlot?: string) => void;
  togglePrivacyPermission: (professionalId: string, key: keyof PrivacyPermissions) => void;
  revokeProfessionalLink: (professionalId: string) => void;
  recordClinicalRecordAccess: (patientId: string) => void;
  markAlertRead: (alertId: string) => void;
  toggleFinancialStatus: (recordId: string) => void;
  addClinicalNote: (title: string, content: string, patientId?: string) => void;
  sendChatMessage: (senderRole: UserRole, text: string, attachedTaskId?: string) => void;
  completeOnboarding: (payload: {
    profileType: UserRole;
    name: string;
    focusAreas?: string[];
    registryCode?: string;
    professionalRole?: 'Psicólogo(a)' | 'Psiquiatra';
  }) => void;
  activeAnamnesisModal: { mode: 'base' | 'custom'; request?: AnamnesisRequest } | null;
  openAnamnesisModal: (payload: { mode: 'base' | 'custom'; request?: AnamnesisRequest }) => void;
  closeAnamnesisModal: () => void;
  skipBaseAnamnesis: () => void;
  submitAnamnesis: (payload: {
    kind: 'base' | 'custom';
    title: string;
    answers: AnamnesisAnswer[];
    requestId?: string;
    requestedById?: string;
    requestedByName?: string;
  }) => { xpEarned: number; version: number };
  dispatchCustomAnamnesis: (payload: {
    patientId: string;
    title: string;
    subtitle: string;
    questions: AnamnesisQuestion[];
  }) => void;
  dispatchStandardizedScale: (payload: {
    patientId: string;
    scaleKey: 'gad_checkin' | 'mood_energy_checkin';
  }) => void;
  recordClinicalScaleEntry: (payload: {
    patientId: string;
    scaleKey: 'gad_checkin' | 'mood_energy_checkin';
    score: number;
    note?: string;
  }) => ClinicalScaleEntry;
  generateClinicalDocument: (payload: {
    patientId: string;
    kind: 'declaracao' | 'transferencia';
    clinicalData: VisibleClinicalSnapshot;
  }) => ClinicalDocument | null;
  markPatientNotificationRead: (notificationId: string) => void;

  // Session Engine actions
  updateSessionPolicy: (patch: Partial<SessionPolicyConfig>) => void;
  updateAvailabilityConfig: (patch: Partial<ProfessionalAvailabilityConfig>) => void;
  bookSelfScheduledSession: (payload: {
    patientId?: string;
    dateLabel: string;
    timeLabel: string;
    hoursUntilSession: number;
    modality: SessionModality;
    focus?: string;
  }) => { ok: boolean; sessionId?: string; billingNotice?: string; reason?: string };
  rescheduleClinicalSession: (payload: {
    sessionId: string;
    newDateLabel: string;
    newTimeLabel: string;
    newHoursUntilSession: number;
  }) => { ok: boolean; mode?: 'immediate' | 'pending_approval'; summary: string };
  respondToRescheduleRequest: (
    sessionId: string,
    decision: 'aprovar' | 'recusar',
  ) => { ok: boolean; summary: string };
  setSessionModality: (sessionId: string, modality: SessionModality) => void;
  confirmSessionSlot: (sessionId: string) => void;
  startClinicalSession: (
    sessionId: string,
    overrideReason?: string,
  ) => { ok: boolean; reason?: string };
  updateSessionDraftNotes: (
    sessionId: string,
    patch: {
      professionalPrivateNotes?: string;
      patientSessionNotes?: string;
      sharedNotebookHighlights?: string;
      compensateMinuteBank?: boolean;
      actualDurationMinutes?: number;
    },
  ) => void;
  finishClinicalSession: (
    sessionId: string,
    payload: {
      actualDurationMinutes: number;
      compensateMinuteBank: boolean;
      professionalPrivateNotes: string;
      patientSessionNotes: string;
      sharedNotebookHighlights?: string;
    },
  ) => {
    applied: boolean;
    reason?: string;
    billingSummary?: string;
    archivedTaskTitles?: string[];
    shouldPromptNextWeekMissions?: boolean;
    minuteDelta?: number;
    minuteBankBalance?: number;
    remainingCredits?: number;
  };
  markPatientWalletViewed: () => void;
  markSessionNoShow: (
    sessionId: string,
    reasonNote?: string,
  ) => { applied: boolean; reason?: string; billingSummary?: string };
  confirmPatientSessionCheckout: (sessionId: string) => void;
  settlePatientOverdueDebt: (patientId: string) => void;

  // Financial Intelligence & Fiscal Vault actions
  updateTaxProfile: (patch: Partial<TaxProfileConfig>) => void;
  addClinicExpense: (payload: {
    title: string;
    category: ExpenseCategory;
    amount: number;
    recurring: boolean;
  }) => void;
  removeClinicExpense: (expenseId: string) => void;
  issueFiscalDocument: (
    financialRecordId: string,
  ) => { created: boolean; reason?: string; numberCode?: string };
  issueBatchFiscalDocuments: () => { issuedCount: number };
  purchasePatientPackage: (payload: {
    patientId?: string;
    sessionsQuantity: number;
    method: PaymentMethod;
    installments?: number;
    settlementStatus?: 'pago' | 'pendente' | 'parcial';
    paidAmount?: number;
  }) => {
    ok: boolean;
    grossAmount: number;
    netReceivedAmount: number;
    status: 'pago' | 'pendente' | 'parcial';
    autoIssuedCode?: string;
  };
  payFinancialRecordWithMethod: (
    recordId: string,
    method: PaymentMethod,
    installments?: number,
    options?: { settlementType?: 'pago' | 'parcial'; receivedAmount?: number },
  ) => { autoIssuedCode?: string; status?: 'pago' | 'parcial' };

  // Smart Chat actions
  sendSmartChatMessage: (payload: {
    threadId: string;
    senderRole: UserRole;
    text: string;
    card?: SmartChatInteractiveCard;
    audio?: AudioCaptureData;
    attachment?: SmartChatAttachment;
    sharedDiaryNote?: SmartChatSharedDiaryRef;
  }) => { autoReplied: boolean };
  saveTextToNextSessionNotebook: (payload: {
    threadId: string;
    text: string;
    sourceMessageId?: string;
  }) => void;
  interactWithSmartChatCard: (payload: { threadId: string; messageId: string }) => void;
  toggleSmartChatOutOfOffice: () => void;
  logHiddenChatMinutes: (threadId: string, deltaMinutes: number) => void;
  addQuickReplyTemplate: (payload: { title: string; body: string }) => void;
  removeQuickReplyTemplate: (templateId: string) => void;
  suggestExtendedSupportUpgrade: (threadId: string) => void;
  convertSmartChatMessageToTask: (payload: {
    threadId: string;
    messageId?: string;
    customTitle?: string;
  }) => { createdTitle: string } | null;

  // Confidential Diary & Ethical SOS actions
  createDiaryNote: () => string;
  saveReflectionToDiaryNote: (payload: { title: string; reflectionText: string }) => string;
  updateDiaryNote: (
    noteId: string,
    patch: Partial<Pick<ConfidentialDiaryNote, 'content' | 'mood' | 'audio' | 'photo'>>,
  ) => void;
  deleteDiaryNote: (noteId: string) => void;
  toggleShareDiaryNoteWithProfessional: (noteId: string, professionalId: string) => void;
  convertSharedDiaryNoteToPlanTask: (noteId: string) => { createdTitle: string } | null;
  sendEthicalSosSignal: (payload: {
    professionalId: string;
    noteSummary?: string;
  }) => { ok: boolean; quietHoursActive: boolean };
  markSosSignalSeen: (signalId: string) => void;
  sendEthicalContactRequest: (payload: {
    professionalId: string;
    patientBasicContact: string;
    optionalInitialMessage?: string;
  }) => { ok: boolean; error?: string; request?: EthicalContactRequest };
  respondToEthicalContactRequest: (
    requestId: string,
    decision: 'aceito' | 'recusado' | 'cancelado',
  ) => void;
  generateBilateralInvite: (payload: {
    direction: BilateralInviteDirection;
    targetName?: string;
    targetContact?: string;
  }) => BilateralInviteRecord;
  acceptBilateralInvite: (
    inviteId: string,
    accepterRole: UserRole,
  ) => { ok: boolean; reason?: string; partnerName?: string };
  declineBilateralInvite: (inviteId: string) => void;

  resetDemo: () => void;
}

export type PersonappContextValue = PersonappDataContextValue & NavigationContextValue;

const PersonappDataContext = createContext<PersonappDataContextValue | null>(null);

function PersonappDataProvider({ children }: { children: React.ReactNode }) {
  const { setWorkspace, setPatientTab } = useNavigationActions();
  const [state, setState] = useState<PersonappState>(() =>
    normalizeHydratedState(readCachedSnapshot(createInitialState)),
  );
  const [activeRole, setActiveRole] = useState<UserRole>('paciente');
  const [activeAnamnesisModal, setActiveAnamnesisModal] = useState<{
    mode: 'base' | 'custom';
    request?: AnamnesisRequest;
  } | null>(null);
  const [simulatedOffline, setSimulatedOffline] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    return params.get('autostart') === '1';
  });

  // Debounced 400ms persistence so typing and navigation never stall the main thread
  useEffect(() => {
    return scheduleCachedSnapshotWrite(state, 400);
  }, [state]);

  const logTodayMood = (mood: MoodKey) => {
    setState((prev) => {
      const nextHistory = [...prev.moodHistory];
      const lastIndex = nextHistory.length - 1;
      if (lastIndex >= 0) {
        nextHistory[lastIndex] = { ...nextHistory[lastIndex], mood };
      }
      return { ...prev, moodHistory: nextHistory };
    });
  };

  const toggleChecklistItem = (taskId: string, itemId: string) => {
    setState((prev) => {
      const updatedTasks = toggleChecklistItemInList(prev.tasks, taskId, itemId);
      const justCompleted =
        prev.tasks.find((t) => t.id === taskId)?.status !== 'concluida' &&
        updatedTasks.find((t) => t.id === taskId)?.status === 'concluida';
      const targetTask = updatedTasks.find((t) => t.id === taskId);

      return {
        ...prev,
        tasks: updatedTasks,
        patient:
          justCompleted && targetTask
            ? { ...prev.patient, totalXp: prev.patient.totalXp + targetTask.xpReward }
            : prev.patient,
        alerts:
          justCompleted && targetTask
            ? [
                {
                  id: `al-${Date.now()}`,
                  patientId: prev.patient.id,
                  patientName: prev.patient.name,
                  title: `Concluiu ${targetTask.title}`,
                  detail: `Checklist finalizado · +${targetTask.xpReward} XP na trilha`,
                  timeAgo: 'Agora mesmo',
                  tone: targetTask.tone,
                  read: false,
                },
                ...prev.alerts,
              ]
            : prev.alerts,
      };
    });
  };

  const answerQuizQuestion = (taskId: string, questionId: string, answer: 'sim' | 'nao') => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((task) => {
        if (task.id !== taskId || !task.quiz) return task;
        return {
          ...task,
          status: task.status === 'concluida' ? 'concluida' : 'em_andamento',
          quiz: task.quiz.map((q) => (q.id === questionId ? { ...q, answer } : q)),
        };
      }),
    }));
  };

  const completeTask = (taskId: string, journalResponse?: string) => {
    setState((prev) => {
      const alreadyDone = prev.tasks.find((t) => t.id === taskId)?.status === 'concluida';
      const { updatedTasks, completedTask } = completeTaskInList(
        prev.tasks,
        taskId,
        journalResponse,
      );
      if (!completedTask) return prev;

      const nextAlerts = alreadyDone
        ? prev.alerts
        : [
            {
              id: `al-${Date.now()}`,
              patientId: prev.patient.id,
              patientName: prev.patient.name,
              title: `Concluiu ${completedTask.title}`,
              detail: `Atividade enviada para o prontuário · +${completedTask.xpReward} XP`,
              timeAgo: 'Agora mesmo',
              tone: completedTask.tone,
              read: false,
            },
            ...prev.alerts,
          ];

      return {
        ...prev,
        tasks: updatedTasks,
        patient: alreadyDone
          ? prev.patient
          : { ...prev.patient, totalXp: prev.patient.totalXp + completedTask.xpReward },
        alerts: nextAlerts,
      };
    });
  };

  const completeInteractiveActivity = (payload: {
    taskId: string;
    responses: ActivityBlockResponse[];
    forceOffline?: boolean;
  }): { mode: 'synced' | 'queued'; insight?: ActivityInsightVaultItem } => {
    const taskInPrimary = state.tasks.find((t) => t.id === payload.taskId);
    const taskInPartner = state.partnerTasks.find((t) => t.id === payload.taskId);
    const task = taskInPrimary ?? taskInPartner;
    if (!task) return { mode: 'synced' };

    const isPartnerTask = !taskInPrimary && Boolean(taskInPartner);
    const isOffline =
      payload.forceOffline ||
      simulatedOffline ||
      (typeof navigator !== 'undefined' && navigator.onLine === false);

    if (isOffline) {
      const nowTime = new Date().toLocaleTimeString('pt-BR', {
        hour: '2-digit',
        minute: '2-digit',
      });
      setState((prev) => ({
        ...prev,
        tasks: isPartnerTask
          ? prev.tasks
          : prev.tasks.map((t) =>
              t.id === payload.taskId && t.status === 'pendente'
                ? { ...t, status: 'em_andamento' }
                : t,
            ),
        partnerTasks: isPartnerTask
          ? prev.partnerTasks.map((t) =>
              t.id === payload.taskId && t.status === 'pendente'
                ? { ...t, status: 'em_andamento' }
                : t,
            )
          : prev.partnerTasks,
        offlineQueue: enqueueOfflineSubmission(prev.offlineQueue, {
          taskId: task.id,
          taskTitle: task.title,
          patientId: prev.patient.id,
          queuedAtLabel: `Hoje, ${nowTime}`,
          responses: payload.responses,
        }),
      }));
      return { mode: 'queued' };
    }

    const nowIso = new Date().toISOString();
    const nowTime = new Date().toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
    });

    const insight = buildActivityCompletionInsights({
      patientId: state.patient.id,
      task,
      responses: payload.responses,
      completedAtLabel: `Hoje, ${nowTime}`,
      completedAtIso: nowIso,
    });

    const combinedText =
      payload.responses.find((r) => r.audio?.transcript)?.audio?.transcript ||
      payload.responses.find((r) => r.textValue)?.textValue ||
      task.journalResponse;

    setState((prev) => {
      const sourceList = isPartnerTask ? prev.partnerTasks : prev.tasks;
      const alreadyDone = sourceList.find((t) => t.id === payload.taskId)?.status === 'concluida';
      const { updatedTasks, completedTask } = completeTaskInList(
        sourceList,
        payload.taskId,
        combinedText,
      );
      if (!completedTask) return prev;

      return {
        ...prev,
        tasks: isPartnerTask ? prev.tasks : updatedTasks,
        partnerTasks: isPartnerTask ? updatedTasks : prev.partnerTasks,
        insightsVault: [insight, ...prev.insightsVault],
        patient: alreadyDone
          ? prev.patient
          : { ...prev.patient, totalXp: prev.patient.totalXp + completedTask.xpReward },
        alerts: [
          {
            id: `al-int-${Date.now()}`,
            patientId: prev.patient.id,
            patientName: prev.patient.name,
            title: `Concluiu ${completedTask.title}`,
            detail: `${insight.headlineInsight} · Pronto para sessão`,
            timeAgo: 'Agora mesmo',
            tone: completedTask.tone,
            read: false,
          },
          ...prev.alerts,
        ],
      };
    });

    return { mode: 'synced', insight };
  };

  const syncOfflineQueue = (): number => {
    const pending = getPendingOfflineItems(state.offlineQueue);
    if (pending.length === 0) return 0;

    setState((prev) => {
      const pendingItems = getPendingOfflineItems(prev.offlineQueue);
      if (pendingItems.length === 0) return prev;

      let nextTasks = prev.tasks;
      let nextXp = prev.patient.totalXp;
      const newVaultItems: ActivityInsightVaultItem[] = [];
      const newAlerts: ClinicalAlert[] = [];

      for (const item of pendingItems) {
        const targetTask = nextTasks.find((t) => t.id === item.taskId);
        if (!targetTask) continue;
        const alreadyDone = targetTask.status === 'concluida';
        const nowIso = new Date().toISOString();
        const insight = buildActivityCompletionInsights({
          patientId: item.patientId,
          task: targetTask,
          responses: item.responses,
          completedAtLabel: item.queuedAtLabel,
          completedAtIso: nowIso,
        });
        newVaultItems.push(insight);

        const combinedText =
          item.responses.find((r) => r.audio?.transcript)?.audio?.transcript ||
          item.responses.find((r) => r.textValue)?.textValue ||
          targetTask.journalResponse;
        const completed = completeTaskInList(nextTasks, targetTask.id, combinedText);
        nextTasks = completed.updatedTasks;
        if (!alreadyDone) {
          nextXp += targetTask.xpReward;
        }
        newAlerts.push({
          id: `al-sync-${Date.now()}-${item.id}`,
          patientId: prev.patient.id,
          patientName: prev.patient.name,
          title: `Sincronizou ${targetTask.title}`,
          detail: `${insight.headlineInsight} · Enviado após retorno à rede`,
          timeAgo: 'Agora mesmo',
          tone: targetTask.tone,
          read: false,
        });
      }

      return {
        ...prev,
        tasks: nextTasks,
        patient: { ...prev.patient, totalXp: nextXp },
        insightsVault: [...newVaultItems, ...prev.insightsVault],
        alerts: [...newAlerts, ...prev.alerts],
        offlineQueue: prev.offlineQueue.map((q) => ({ ...q, syncStatus: 'synced' as const })),
      };
    });

    return pending.length;
  };

  useEffect(() => {
    const handleOnline = () => {
      if (!simulatedOffline && getPendingOfflineItems(state.offlineQueue).length > 0) {
        syncOfflineQueue();
      }
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [simulatedOffline, state.offlineQueue.length]);

  const assignNewTask = (payload: {
    patientId?: string;
    title: string;
    subtitle: string;
    description: string;
    kind: TaskKind;
    tone: PastelTone;
    dueLabel: string;
    alsoSendInChat?: boolean;
    blocks?: ActivityBlock[];
    xpReward?: number;
    clinicalGoal?: string;
  }) => {
    const newTaskId = `task-${Date.now()}`;
    setState((prev) => {
      const targetPatientId = payload.patientId ?? prev.patient.id;
      const isPrimary = targetPatientId === prev.patient.id;
      const nextNum = String(prev.tasks.length + prev.secondaryTasks.length + 21).padStart(2, '0');
      const newTask: PatientTask = {
        id: newTaskId,
        patientId: targetPatientId,
        numberLabel: nextNum,
        title: payload.title.trim(),
        subtitle: payload.subtitle.trim() || 'Atividade prescrita',
        description: payload.description.trim(),
        kind: payload.kind,
        tone: payload.tone,
        status: 'pendente',
        dueLabel: payload.dueLabel || 'Esta semana',
        xpReward: payload.xpReward ?? 45,
        assignedById: 'pro-camila',
        assignedByName: prev.activeProfessionalName,
        clinicalGoal: payload.clinicalGoal?.trim() || undefined,
        blocks: payload.blocks,
        checklist:
          payload.kind === 'checklist' && !payload.blocks
            ? [
                { id: `${newTaskId}-1`, label: 'Reservar 10 min tranquilos para iniciar', done: false },
                { id: `${newTaskId}-2`, label: 'Registrar percepção principal após o exercício', done: false },
              ]
            : undefined,
        quiz:
          payload.kind === 'quiz' && !payload.blocks
            ? [
                { id: `${newTaskId}-q1`, prompt: 'Você conseguiu praticar esta etapa hoje?' },
                { id: `${newTaskId}-q2`, prompt: 'Percebeu redução na tensão após o exercício?' },
              ]
            : undefined,
        journalPrompt:
          payload.kind === 'journal' && !payload.blocks
            ? 'O que surgiu de mais importante durante essa reflexão?'
            : undefined,
        durationMinutes: payload.kind === 'breathing' ? 4 : undefined,
      };

      const nowTimeLabel = new Date().toLocaleTimeString('pt-BR', {
        hour: '2-digit',
        minute: '2-digit',
      });
      const dispatchText = `Enviei uma nova atividade interativa para a sua trilha: "${newTask.title}". Você pode responder um card por vez (em áudio, foto ou texto)!`;

      const nextMessages =
        isPrimary && payload.alsoSendInChat
          ? [
              ...prev.chatMessages,
              {
                id: `msg-${Date.now()}`,
                senderRole: 'profissional' as const,
                senderName: prev.activeProfessionalName,
                text: dispatchText,
                timestamp: nowTimeLabel,
                attachedTaskId: newTaskId,
              },
            ]
          : prev.chatMessages;

      const nextSmartChatThreads = payload.alsoSendInChat
        ? prev.smartChatThreads.map((thread) =>
            thread.patientId === targetPatientId
              ? {
                  ...thread,
                  messages: [
                    ...thread.messages,
                    {
                      id: `schat-task-${Date.now()}`,
                      threadId: thread.id,
                      senderRole: 'profissional' as const,
                      senderName: prev.activeProfessionalName,
                      text: dispatchText,
                      timestamp: `Hoje · ${nowTimeLabel}`,
                      card: {
                        kind: 'therapeutic_activity' as const,
                        title: newTask.title,
                        subtitle: newTask.subtitle,
                        status: 'pendente' as const,
                        actionLabel: 'Concluir Atividade',
                        metaLabel: `+${newTask.xpReward} XP · ${newTask.dueLabel}`,
                      },
                    },
                  ],
                }
              : thread,
          )
        : prev.smartChatThreads;

      return {
        ...prev,
        tasks: isPrimary ? [newTask, ...prev.tasks] : prev.tasks,
        secondaryTasks: isPrimary ? prev.secondaryTasks : [newTask, ...prev.secondaryTasks],
        chatMessages: nextMessages,
        smartChatThreads: nextSmartChatThreads,
      };
    });
  };

  const requestProfessionalLink = (professionalId: string, selectedSlot?: string) => {
    setState((prev) => {
      const existing = prev.links.find((l) => l.professionalId === professionalId);
      if (existing && existing.status !== 'revogado' && !selectedSlot) return prev;
      const filtered = prev.links.filter((l) => l.professionalId !== professionalId);
      const nextLink: ProfessionalLink = {
        professionalId,
        status: 'ativo',
        linkedSince: existing?.linkedSince ?? 'Hoje',
        selectedSlot: selectedSlot ?? existing?.selectedSlot,
        permissions: existing?.permissions
          ? normalizePrivacyPermissions(existing.permissions)
          : { ...DEFAULT_PRIVACY_PERMISSIONS },
      };
      return {
        ...prev,
        links: [...filtered, nextLink],
      };
    });
  };

  const togglePrivacyPermission = (professionalId: string, key: keyof PrivacyPermissions) => {
    setState((prev) => ({
      ...prev,
      links: toggleLinkPermission(prev.links, professionalId, key),
    }));
  };

  const revokeProfessionalLink = (professionalId: string) => {
    setState((prev) => ({
      ...prev,
      links: prev.links.map((link) =>
        link.professionalId === professionalId ? { ...link, status: 'revogado' } : link,
      ),
    }));
  };

  const recordClinicalRecordAccess = (patientId: string) => {
    setState((prev) => {
      if (patientId !== prev.patient.id) return prev;
      const camilaLink = prev.links.find(
        (l) => l.professionalId === 'pro-camila' && l.status === 'ativo',
      );
      if (!camilaLink) return prev;
      const scopeInfo = describeAuthorizedClinicalScopes(camilaLink.permissions);
      if (!scopeInfo) return prev;

      const now = new Date();
      const dd = String(now.getDate()).padStart(2, '0');
      const mm = String(now.getMonth() + 1).padStart(2, '0');
      const hh = String(now.getHours()).padStart(2, '0');
      const min = String(now.getMinutes()).padStart(2, '0');
      const dateTimeLabel = `${dd}/${mm} às ${hh}:${min}`;

      return {
        ...prev,
        privacyAuditLog: appendPrivacyAuditLog(prev.privacyAuditLog, {
          patientId,
          professionalId: 'pro-camila',
          professionalName: prev.activeProfessionalName,
          professionalRole: prev.activeProfessionalRole,
          scopeAccessed: scopeInfo.scopeAccessed,
          actionSummary: scopeInfo.summaryText,
          dateTimeLabel,
        }),
      };
    });
  };

  const markAlertRead = (alertId: string) => {
    setState((prev) => ({
      ...prev,
      alerts: prev.alerts.map((a) => (a.id === alertId ? { ...a, read: true } : a)),
    }));
  };

  const getPatientCpfById = (patientId: string): string => {
    if (patientId === 'pat-ana') return '384.912.640-18';
    if (patientId === 'pat-lucas') return '412.605.198-40';
    if (patientId === 'pat-sofia') return '419.503.228-74';
    return '401.228.910-55';
  };

  const toggleFinancialStatus = (recordId: string) => {
    setState((prev) => {
      const target = prev.financials.find((f) => f.id === recordId);
      if (!target) return prev;
      const nextStatus = target.status === 'pago' ? 'pendente' : 'pago';
      const breakdown = calculatePaymentFeeBreakdown({
        grossAmount: target.amount,
        method: target.paymentMethod ?? 'pix_direto',
        installments: target.installments,
      });

      let nextFiscalDocs = prev.fiscalDocuments;
      let nextNotifications = prev.patientNotifications;
      let nextFiscalStatus =
        nextStatus === 'pago'
          ? target.fiscalStatus === 'emitido'
            ? ('emitido' as const)
            : ('pronto_emitir' as const)
          : ('pendente_pagamento' as const);
      let nextFiscalDocId = target.fiscalDocumentId;

      const updatedRecord: FinancialSessionRecord = {
        ...target,
        status: nextStatus,
        paidAmount: nextStatus === 'pago' ? target.amount : 0,
        paidAtLabel: nextStatus === 'pago' ? '04 Dez 2026' : undefined,
        paymentMethod: breakdown.method,
        gatewayFeeAmount: 0,
        netReceivedAmount: target.amount,
        fiscalStatus: nextFiscalStatus,
      };

      if (nextStatus === 'pago' && prev.taxProfile.autoEmitOnPayment && nextFiscalStatus !== 'emitido') {
        const relatedSession = prev.clinicalSessions.find((s) => s.id === target.sessionId);
        const emitRes = buildFiscalDocumentForRecord({
          record: updatedRecord,
          existingDocs: nextFiscalDocs,
          taxProfile: prev.taxProfile,
          professionalName: prev.activeProfessionalName,
          patientCpf: getPatientCpfById(target.patientId),
          relatedSession,
          issuedAtLabel: '04 Dez 2026',
        });
        if (emitRes.created && emitRes.document) {
          nextFiscalDocs = [emitRes.document, ...nextFiscalDocs];
          nextFiscalStatus = 'emitido';
          nextFiscalDocId = emitRes.document.id;
          if (target.patientId === prev.patient.id) {
            nextNotifications = [
              {
                id: `notif-fiscal-${Date.now()}`,
                title: 'Comprovante Fiscal disponível no Cofre IRPF',
                message: `${emitRes.document.numberCode} (R$ ${emitRes.document.grossAmount.toFixed(2).replace('.', ',')}) emitido por ${prev.activeProfessionalName} e salvo na sua Carteira.`,
                timeLabel: 'Agora mesmo',
                read: false,
                kind: 'system' as const,
              },
              ...nextNotifications,
            ];
          }
        }
      }

      return {
        ...prev,
        financials: prev.financials.map((rec) =>
          rec.id === recordId
            ? { ...updatedRecord, fiscalStatus: nextFiscalStatus, fiscalDocumentId: nextFiscalDocId }
            : rec,
        ),
        fiscalDocuments: nextFiscalDocs,
        patientNotifications: nextNotifications,
      };
    });
  };

  const addClinicalNote = (title: string, content: string, patientId?: string) => {
    if (!content.trim()) return;
    setState((prev) => ({
      ...prev,
      notes: [
        {
          id: `note-${Date.now()}`,
          patientId: patientId ?? prev.patient.id,
          dateLabel: 'Hoje, 04 Dez 2026',
          authorName: prev.activeProfessionalName,
          title: title.trim() || 'Registro de Sessão',
          content: content.trim(),
          encrypted: true,
        },
        ...prev.notes,
      ],
    }));
  };

  const sendChatMessage = (
    senderRole: UserRole,
    text: string,
    attachedTaskId?: string,
  ) => {
    if (!text.trim()) return;
    setState((prev) => ({
      ...prev,
      chatMessages: [
        ...prev.chatMessages,
        {
          id: `msg-${Date.now()}`,
          senderRole,
          senderName:
            senderRole === 'paciente' ? prev.patient.name : prev.activeProfessionalName,
          text: text.trim(),
          timestamp: new Date().toLocaleTimeString('pt-BR', {
            hour: '2-digit',
            minute: '2-digit',
          }),
          attachedTaskId,
        },
      ],
    }));
  };

  const completeOnboarding = (payload: {
    profileType: UserRole;
    name: string;
    focusAreas?: string[];
    registryCode?: string;
    professionalRole?: 'Psicólogo(a)' | 'Psiquiatra';
  }) => {
    setState((prev) => {
      if (payload.profileType === 'paciente') {
        return {
          ...prev,
          patient: {
            ...prev.patient,
            name: payload.name.trim() || prev.patient.name,
            focusAreas:
              payload.focusAreas && payload.focusAreas.length > 0
                ? payload.focusAreas
                : prev.patient.focusAreas,
          },
          onboardingCompleted: true,
          // Cenário A: Primeiro Login após criar conta -> Anamnese Base pendente
          anamnesisCompleted: false,
          anamnesisSkipped: false,
          anamnesisHistory: prev.anamnesisHistory.filter(
            (h) => h.patientId !== prev.patient.id,
          ),
          anamnesisRequests: prev.anamnesisRequests.filter(
            (r) => r.patientId !== prev.patient.id,
          ),
          patientNotifications: [],
        };
      }
      return {
        ...prev,
        activeProfessionalName: payload.name.trim() || prev.activeProfessionalName,
        activeProfessionalRole: payload.professionalRole || prev.activeProfessionalRole,
        activeProfessionalRegistry:
          payload.registryCode?.trim() || prev.activeProfessionalRegistry,
        activeProfessionalCredentialStatus: 'under_review',
        activeProfessionalCredentialVerifiedAt: undefined,
        onboardingCompleted: true,
      };
    });
    setActiveRole(payload.profileType);
    setWorkspace(payload.profileType === 'paciente' ? 'paciente' : 'profissional');
    setPatientTab('trilha');
    setIsAuthenticated(true);
  };

  const openAnamnesisModal = (payload: {
    mode: 'base' | 'custom';
    request?: AnamnesisRequest;
  }) => {
    setActiveAnamnesisModal(payload);
  };

  const closeAnamnesisModal = () => {
    setActiveAnamnesisModal(null);
  };

  const skipBaseAnamnesis = () => {
    setState((prev) => ({
      ...prev,
      anamnesisSkipped: true,
    }));
  };

  const submitAnamnesis = (payload: {
    kind: 'base' | 'custom';
    title: string;
    answers: AnamnesisAnswer[];
    requestId?: string;
    requestedById?: string;
    requestedByName?: string;
  }) => {
    const todayFormatted = new Date().toLocaleDateString('pt-BR');
    let computedXp = payload.kind === 'base' ? 80 : 60;
    let computedVersion = 1;

    setState((prev) => {
      const result = recordAnamnesisSubmission({
        patientId: prev.patient.id,
        kind: payload.kind,
        title: payload.title,
        answers: payload.answers,
        dateLabel: todayFormatted,
        history: prev.anamnesisHistory,
        requests: prev.anamnesisRequests,
        requestId: payload.requestId,
        requestedById: payload.requestedById,
        requestedByName: payload.requestedByName,
      });

      computedXp = result.xpEarned;
      computedVersion = result.submission.version;

      const isGadScale =
        payload.answers.some((a) => a.questionId.startsWith('scale-gad-')) ||
        payload.title.toLowerCase().includes('ansiedade');
      const isMoodScale =
        payload.answers.some((a) => a.questionId.startsWith('scale-mood-')) ||
        payload.title.toLowerCase().includes('humor & energia');

      let nextScales = prev.clinicalScales;
      if (isGadScale || isMoodScale) {
        const scaleKey = isMoodScale ? 'mood_energy_checkin' : 'gad_checkin';
        const computed = computeScaleScoreFromAnswers(payload.answers, 21);
        const shortDate = new Date().toLocaleDateString('pt-BR', {
          day: '2-digit',
          month: 'short',
        });
        const newScaleEntry: ClinicalScaleEntry = {
          id: `sc-${Date.now()}`,
          patientId: prev.patient.id,
          scaleKey,
          scaleTitle: isMoodScale
            ? 'Check-in Semanal de Humor & Energia'
            : 'Check-in Semanal de Ansiedade',
          dateLabel: shortDate,
          score: computed.score,
          maxScore: 21,
          severityLabel: computed.severityLabel,
          source: 'paciente',
          note: computed.note,
        };
        nextScales = [...prev.clinicalScales, newScaleEntry];
      }

      return {
        ...prev,
        anamnesisCompleted: payload.kind === 'base' ? true : prev.anamnesisCompleted,
        anamnesisSkipped: payload.kind === 'base' ? false : prev.anamnesisSkipped,
        anamnesisHistory: result.nextHistory,
        anamnesisRequests: result.nextRequests,
        clinicalScales: nextScales,
        patient: {
          ...prev.patient,
          totalXp: prev.patient.totalXp + result.xpEarned,
        },
        patientNotifications: payload.requestId
          ? prev.patientNotifications.map((n) =>
              n.relatedRequestId === payload.requestId ? { ...n, read: true } : n,
            )
          : prev.patientNotifications,
        alerts: [
          {
            id: `al-anam-${Date.now()}`,
            patientId: prev.patient.id,
            patientName: prev.patient.name,
            title:
              payload.kind === 'base'
                ? `Atualizou ${payload.title} (v${result.submission.version})`
                : `Respondeu ${payload.title}`,
            detail: `Respostas salvas no prontuário · +${result.xpEarned} XP`,
            timeAgo: 'Agora mesmo',
            tone: payload.kind === 'base' ? 'lime' : 'lavender',
            read: false,
          },
          ...prev.alerts,
        ],
      };
    });

    setActiveAnamnesisModal(null);
    return { xpEarned: computedXp, version: computedVersion };
  };

  const dispatchCustomAnamnesis = (payload: {
    patientId: string;
    title: string;
    subtitle: string;
    questions: AnamnesisQuestion[];
  }) => {
    const nowTime = new Date().toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
    });

    setState((prev) => {
      const dispatched = createCustomAnamnesisDispatch({
        patientId: payload.patientId,
        professionalId: 'pro-camila',
        professionalName: prev.activeProfessionalName,
        professionalRole: prev.activeProfessionalRole,
        title: payload.title,
        subtitle: payload.subtitle,
        questions: payload.questions,
        createdAtLabel: `Hoje, ${nowTime}`,
        timeLabel: nowTime,
      });

      const isPrimaryPatient = payload.patientId === prev.patient.id;

      return {
        ...prev,
        anamnesisRequests: [dispatched.request, ...prev.anamnesisRequests],
        patientNotifications: isPrimaryPatient
          ? [dispatched.notification, ...prev.patientNotifications]
          : prev.patientNotifications,
        chatMessages: isPrimaryPatient
          ? [...prev.chatMessages, dispatched.chatMessage]
          : prev.chatMessages,
        smartChatThreads: prev.smartChatThreads.map((thread) =>
          thread.patientId === payload.patientId
            ? {
                ...thread,
                messages: [
                  ...thread.messages,
                  {
                    id: `schat-anam-${Date.now()}`,
                    threadId: thread.id,
                    senderRole: 'profissional' as const,
                    senderName: prev.activeProfessionalName,
                    text: dispatched.chatMessage.text,
                    timestamp: `Hoje · ${nowTime}`,
                  },
                ],
              }
            : thread,
        ),
      };
    });
  };

  const dispatchStandardizedScale = (payload: {
    patientId: string;
    scaleKey: 'gad_checkin' | 'mood_energy_checkin';
  }) => {
    const def = STANDARDIZED_SCALE_DEFINITIONS.find((s) => s.key === payload.scaleKey);
    if (!def) return;
    dispatchCustomAnamnesis({
      patientId: payload.patientId,
      title: def.title,
      subtitle: def.subtitle,
      questions: def.questions,
    });
  };

  const recordClinicalScaleEntry = (payload: {
    patientId: string;
    scaleKey: 'gad_checkin' | 'mood_energy_checkin';
    score: number;
    note?: string;
  }): ClinicalScaleEntry => {
    const def = STANDARDIZED_SCALE_DEFINITIONS.find((s) => s.key === payload.scaleKey);
    const maxScore = def?.maxScore ?? 21;
    const bounded = Math.max(0, Math.min(maxScore, Math.round(payload.score)));
    const ratio = maxScore > 0 ? bounded / maxScore : 0;
    const severityLabel: 'Leve' | 'Moderado' | 'Elevado' =
      ratio <= 0.42 ? 'Leve' : ratio <= 0.7 ? 'Moderado' : 'Elevado';
    const shortDate = new Date().toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: 'short',
    });

    const entry: ClinicalScaleEntry = {
      id: `sc-pro-${Date.now()}`,
      patientId: payload.patientId,
      scaleKey: payload.scaleKey,
      scaleTitle:
        payload.scaleKey === 'mood_energy_checkin'
          ? 'Check-in Semanal de Humor & Energia'
          : 'Check-in Semanal de Ansiedade',
      dateLabel: shortDate,
      score: bounded,
      maxScore,
      severityLabel,
      source: 'profissional',
      note: payload.note?.trim() || undefined,
    };

    setState((prev) => ({
      ...prev,
      clinicalScales: [...prev.clinicalScales, entry],
    }));

    return entry;
  };

  const generateClinicalDocument = (payload: {
    patientId: string;
    kind: 'declaracao' | 'transferencia';
    clinicalData: VisibleClinicalSnapshot;
  }): ClinicalDocument | null => {
    const targetPatient =
      payload.patientId === state.patient.id
        ? state.patient
        : state.rosterPatients.find((p) => p.id === payload.patientId);
    if (!targetPatient) return null;

    const todayLabel = new Date().toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

    const completedSessionsCount = state.clinicalSessions.filter(
      (s) => s.patientId === targetPatient.id && s.status === 'concluida',
    ).length;

    const doc: ClinicalDocument =
      payload.kind === 'declaracao'
        ? buildAttendanceDeclarationDocument({
            patient: targetPatient,
            professionalName: state.activeProfessionalName,
            professionalRegistry: state.activeProfessionalRegistry,
            sessionsCompletedCount: completedSessionsCount,
            dateLabel: todayLabel,
          })
        : buildTransferOfCarePackage({
            patient: targetPatient,
            professionalName: state.activeProfessionalName,
            professionalRegistry: state.activeProfessionalRegistry,
            clinicalData: payload.clinicalData,
            notes: state.notes.filter((n) => n.patientId === targetPatient.id),
            scales: state.clinicalScales.filter((sc) => sc.patientId === targetPatient.id),
            tasks:
              targetPatient.id === state.patient.id
                ? state.tasks
                : state.secondaryTasks.filter((t) => t.patientId === targetPatient.id),
            anamnesisHistory: state.anamnesisHistory.filter(
              (a) => a.patientId === targetPatient.id,
            ),
            dateLabel: todayLabel,
          });

    setState((prev) => ({
      ...prev,
      documents: [doc, ...prev.documents],
    }));

    return doc;
  };

  const markPatientNotificationRead = (notificationId: string) => {
    setState((prev) => ({
      ...prev,
      patientNotifications: prev.patientNotifications.map((n) =>
        n.id === notificationId ? { ...n, read: true } : n,
      ),
    }));
  };

  const updateSessionPolicy = (patch: Partial<SessionPolicyConfig>) => {
    setState((prev) => ({
      ...prev,
      sessionPolicy: { ...prev.sessionPolicy, ...patch },
      availabilityConfig:
        typeof patch.defaultContractedMinutes === 'number'
          ? {
              ...prev.availabilityConfig,
              sessionDurationMinutes: patch.defaultContractedMinutes,
            }
          : prev.availabilityConfig,
    }));
  };

  const updateAvailabilityConfig = (patch: Partial<ProfessionalAvailabilityConfig>) => {
    setState((prev) => {
      const nextAvailability = normalizeAvailabilityConfig({
        ...prev.availabilityConfig,
        ...patch,
        morningWindow: patch.morningWindow
          ? { ...prev.availabilityConfig.morningWindow, ...patch.morningWindow }
          : prev.availabilityConfig.morningWindow,
        afternoonWindow: patch.afternoonWindow
          ? { ...prev.availabilityConfig.afternoonWindow, ...patch.afternoonWindow }
          : prev.availabilityConfig.afternoonWindow,
      });

      return {
        ...prev,
        availabilityConfig: nextAvailability,
        sessionPolicy:
          typeof patch.sessionDurationMinutes === 'number'
            ? {
                ...prev.sessionPolicy,
                defaultContractedMinutes: nextAvailability.sessionDurationMinutes,
              }
            : prev.sessionPolicy,
      };
    });
  };

  const bookSelfScheduledSession = (payload: {
    patientId?: string;
    dateLabel: string;
    timeLabel: string;
    hoursUntilSession: number;
    modality: SessionModality;
    focus?: string;
  }): { ok: boolean; sessionId?: string; billingNotice?: string; reason?: string } => {
    const targetPatientId = payload.patientId ?? state.patient.id;
    const conflict = state.clinicalSessions.some(
      (s) =>
        s.status !== 'falta' &&
        s.dateLabel === payload.dateLabel &&
        s.timeLabel === payload.timeLabel,
    );
    if (conflict) {
      return {
        ok: false,
        reason: 'Este horário acabou de ser ocupado. Selecione outra faixa livre.',
      };
    }

    const patientInfo =
      targetPatientId === state.patient.id
        ? state.patient
        : state.rosterPatients.find((p) => p.id === targetPatientId) ?? state.patient;

    const account = state.patientSessionAccounts.find(
      (a) => a.patientId === targetPatientId,
    );

    const sessionId = `sess-book-${Date.now()}`;
    const slotId = payload.dateLabel === ANCHOR_DATE_LABEL ? `slot-${Date.now()}` : undefined;
    const durationMinutes = state.availabilityConfig.sessionDurationMinutes || state.sessionPolicy.defaultContractedMinutes;
    const nowTime = new Date().toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
    });

    const usesPackageCredit = Boolean(
      account && account.billingMode === 'pacote' && account.packageRemainingCredits > 0,
    );
    const billingNotice = usesPackageCredit
      ? `1 crédito reservado do pacote (${Math.max(0, (account?.packageRemainingCredits ?? 1) - 1)}/${account?.packageTotalCredits ?? 4} restantes)`
      : `Lançamento avulso pendente criado (${account ? `R$ ${account.sessionPrice.toFixed(2).replace('.', ',')}` : 'R$ 240,00'})`;

    const newSession: ClinicalSessionRecord = {
      id: sessionId,
      slotId,
      patientId: patientInfo.id,
      patientName: patientInfo.name,
      patientAvatarUrl: patientInfo.avatarUrl,
      professionalId: 'pro-camila',
      professionalName: state.activeProfessionalName,
      dateLabel: payload.dateLabel,
      timeLabel: payload.timeLabel,
      hoursUntilSession: Math.max(1, payload.hoursUntilSession),
      modality: payload.modality,
      focus: payload.focus?.trim() || 'Sessão de Psicoterapia · Autoagendamento',
      status: 'confirmada',
      contractedMinutes: durationMinutes,
      compensateMinuteBank: true,
      slotLocked: true,
      billingProcessed: true,
      timelineEntryCreated: false,
      professionalPrivateNotes: '',
      patientSessionNotes: '',
      sharedNotebookHighlights: '',
      proof: {
        patientCheckoutConfirmed: false,
      },
    };

    const newPendingFinancial: FinancialSessionRecord | null =
      !usesPackageCredit && account
        ? {
            id: `fin-agd-${Date.now()}`,
            patientId: patientInfo.id,
            patientName: patientInfo.name,
            dateLabel: payload.dateLabel,
            timeLabel: payload.timeLabel,
            modality: payload.modality === 'presencial' ? 'Presencial' : 'Videochamada',
            amount: account.sessionPrice,
            status: 'pendente',
            receiptCode: `AGD-2026-${String(Date.now()).slice(-3)}`,
            costCenter: payload.modality === 'presencial' ? 'presencial' : 'online',
            fiscalStatus: 'pendente_pagamento',
            sessionId,
            originEvent: 'sessao_concluida',
          }
        : null;

    setState((prev) => {
      const nextAccounts = prev.patientSessionAccounts.map((acc) => {
        if (acc.patientId !== targetPatientId || !usesPackageCredit) return acc;
        return {
          ...acc,
          packageRemainingCredits: Math.max(0, acc.packageRemainingCredits - 1),
        };
      });

      const nextAgendaSlots =
        payload.dateLabel === ANCHOR_DATE_LABEL
          ? [
              ...prev.agendaSlots,
              {
                id: slotId ?? `slot-${Date.now()}`,
                sessionId,
                patientId: patientInfo.id,
                patientName: patientInfo.name,
                avatarUrl: patientInfo.avatarUrl,
                time: payload.timeLabel,
                modality:
                  payload.modality === 'presencial'
                    ? ('Consultório Presencial' as const)
                    : ('Videochamada Criptografada' as const),
                focus: newSession.focus,
                hasLiveRoom: payload.modality !== 'presencial',
                status: 'confirmada' as const,
              },
            ].sort((a, b) => a.time.localeCompare(b.time))
          : prev.agendaSlots;

      return {
        ...prev,
        clinicalSessions: [newSession, ...prev.clinicalSessions],
        agendaSlots: nextAgendaSlots,
        patientSessionAccounts: nextAccounts,
        financials: newPendingFinancial
          ? [newPendingFinancial, ...prev.financials]
          : prev.financials,
        patient:
          targetPatientId === prev.patient.id
            ? {
                ...prev.patient,
                nextSessionLabel: `${payload.dateLabel}, ${payload.timeLabel}`,
              }
            : prev.patient,
        walletUnreadUpdatesCount:
          targetPatientId === prev.patient.id
            ? (prev.walletUnreadUpdatesCount ?? 0) + 1
            : prev.walletUnreadUpdatesCount,
        patientNotifications:
          targetPatientId === prev.patient.id
            ? [
                {
                  id: `notif-book-${Date.now()}`,
                  title: `Sessão confirmada · ${payload.dateLabel} às ${payload.timeLabel}`,
                  message: `${billingNotice}. Cancelamento ou remarcação gratuita com até ${prev.sessionPolicy.cancellationWindowHours}h de antecedência.`,
                  timeLabel: `Hoje, ${nowTime}`,
                  read: false,
                  kind: 'session' as const,
                  relatedRequestId: sessionId,
                },
                ...prev.patientNotifications,
              ]
            : prev.patientNotifications,
        alerts: [
          {
            id: `al-book-${Date.now()}`,
            patientId: patientInfo.id,
            patientName: patientInfo.name,
            title: `Novo autoagendamento · ${payload.dateLabel} às ${payload.timeLabel}`,
            detail: `${billingNotice}.`,
            timeAgo: 'Agora mesmo',
            tone: 'lime',
            read: false,
          },
          ...prev.alerts,
        ],
      };
    });

    return { ok: true, sessionId, billingNotice };
  };

  const rescheduleClinicalSession = (payload: {
    sessionId: string;
    newDateLabel: string;
    newTimeLabel: string;
    newHoursUntilSession: number;
  }): { ok: boolean; mode?: 'immediate' | 'pending_approval'; summary: string } => {
    const target = state.clinicalSessions.find((s) => s.id === payload.sessionId);
    if (!target) {
      return { ok: false, summary: 'Sessão não encontrada.' };
    }
    if (target.status !== 'agendada' && target.status !== 'confirmada') {
      return {
        ok: false,
        summary: 'Somente sessões futuras agendadas ou confirmadas podem ser remarcadas.',
      };
    }

    const conflict = state.clinicalSessions.some(
      (s) =>
        s.id !== target.id &&
        s.status !== 'falta' &&
        s.dateLabel === payload.newDateLabel &&
        s.timeLabel === payload.newTimeLabel,
    );
    if (conflict) {
      return {
        ok: false,
        summary: 'O horário escolhido já está ocupado. Selecione outra faixa livre.',
      };
    }

    const ruleEval = evaluateReschedulePolicy({
      hoursUntilSession: target.hoursUntilSession,
      cancellationWindowHours: state.sessionPolicy.cancellationWindowHours,
      professionalName: target.professionalName,
    });

    const nowTime = new Date().toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
    });

    if (ruleEval.isFreeReschedule) {
      const previousLabel = `${target.dateLabel} · ${target.timeLabel}`;
      setState((prev) => {
        const updatedSessions = prev.clinicalSessions.map((s) =>
          s.id === target.id
            ? {
                ...s,
                dateLabel: payload.newDateLabel,
                timeLabel: payload.newTimeLabel,
                hoursUntilSession: Math.max(1, payload.newHoursUntilSession),
                rescheduledFromLabel: previousLabel,
                pendingReschedule: undefined,
              }
            : s,
        );

        let nextAgendaSlots = prev.agendaSlots.filter(
          (slot) => slot.sessionId !== target.id && slot.id !== target.slotId,
        );
        if (payload.newDateLabel === ANCHOR_DATE_LABEL) {
          nextAgendaSlots = [
            ...nextAgendaSlots,
            {
              id: target.slotId ?? `slot-resched-${Date.now()}`,
              sessionId: target.id,
              patientId: target.patientId,
              patientName: target.patientName,
              avatarUrl: target.patientAvatarUrl,
              time: payload.newTimeLabel,
              modality:
                target.modality === 'presencial'
                  ? ('Consultório Presencial' as const)
                  : ('Videochamada Criptografada' as const),
              focus: target.focus,
              hasLiveRoom: target.modality !== 'presencial',
              status: target.status,
            },
          ].sort((a, b) => a.time.localeCompare(b.time));
        }

        return {
          ...prev,
          clinicalSessions: updatedSessions,
          agendaSlots: nextAgendaSlots,
          alerts: [
            {
              id: `al-resched-${Date.now()}`,
              patientId: target.patientId,
              patientName: target.patientName,
              title: `Remarcação gratuita confirmada (${payload.newDateLabel} · ${payload.newTimeLabel})`,
              detail: `Remarcada dentro da janela de ${prev.sessionPolicy.cancellationWindowHours}h (antes: ${previousLabel}).`,
              timeAgo: 'Agora mesmo',
              tone: 'lavender',
              read: false,
            },
            ...prev.alerts,
          ],
        };
      });

      return {
        ok: true,
        mode: 'immediate',
        summary: `Horário remarcado para ${payload.newDateLabel} às ${payload.newTimeLabel} sem perda de crédito.`,
      };
    }

    // Short notice (< cancellationWindowHours): requires professional approval
    setState((prev) => ({
      ...prev,
      clinicalSessions: prev.clinicalSessions.map((s) =>
        s.id === target.id
          ? {
              ...s,
              pendingReschedule: {
                requestedDateLabel: payload.newDateLabel,
                requestedTimeLabel: payload.newTimeLabel,
                requestedAtLabel: `Hoje, ${nowTime}`,
                hoursNoticeAtRequest: target.hoursUntilSession,
                requiresProfessionalApproval: true,
                status: 'aguardando_aceite',
              },
            }
          : s,
      ),
      alerts: [
        {
          id: `al-resched-req-${Date.now()}`,
          patientId: target.patientId,
          patientName: target.patientName,
          title: `Solicitação de remarcação (<${prev.sessionPolicy.cancellationWindowHours}h)`,
          detail: `${target.patientName} solicitou trocar ${target.dateLabel} · ${target.timeLabel} para ${payload.newDateLabel} · ${payload.newTimeLabel}.`,
          timeAgo: 'Agora mesmo',
          tone: 'peach',
          read: false,
        },
        ...prev.alerts,
      ],
    }));

    return {
      ok: true,
      mode: 'pending_approval',
      summary: `Solicitação enviada para aceite de ${target.professionalName} (antecedência inferior a ${state.sessionPolicy.cancellationWindowHours}h).`,
    };
  };

  const respondToRescheduleRequest = (
    sessionId: string,
    decision: 'aprovar' | 'recusar',
  ): { ok: boolean; summary: string } => {
    const target = state.clinicalSessions.find((s) => s.id === sessionId);
    if (!target || !target.pendingReschedule) {
      return { ok: false, summary: 'Nenhuma solicitação de remarcação pendente.' };
    }

    const req = target.pendingReschedule;
    const nowTime = new Date().toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
    });

    if (decision === 'aprovar') {
      const previousLabel = `${target.dateLabel} · ${target.timeLabel}`;
      setState((prev) => {
        const updatedSessions = prev.clinicalSessions.map((s) =>
          s.id === sessionId
            ? {
                ...s,
                dateLabel: req.requestedDateLabel,
                timeLabel: req.requestedTimeLabel,
                hoursUntilSession: req.requestedDateLabel === ANCHOR_DATE_LABEL ? 4 : 72,
                rescheduledFromLabel: previousLabel,
                pendingReschedule: undefined,
              }
            : s,
        );

        let nextAgendaSlots = prev.agendaSlots.filter(
          (slot) => slot.sessionId !== target.id && slot.id !== target.slotId,
        );
        if (req.requestedDateLabel === ANCHOR_DATE_LABEL) {
          nextAgendaSlots = [
            ...nextAgendaSlots,
            {
              id: target.slotId ?? `slot-resched-${Date.now()}`,
              sessionId: target.id,
              patientId: target.patientId,
              patientName: target.patientName,
              avatarUrl: target.patientAvatarUrl,
              time: req.requestedTimeLabel,
              modality:
                target.modality === 'presencial'
                  ? ('Consultório Presencial' as const)
                  : ('Videochamada Criptografada' as const),
              focus: target.focus,
              hasLiveRoom: target.modality !== 'presencial',
              status: target.status,
            },
          ].sort((a, b) => a.time.localeCompare(b.time));
        }

        return {
          ...prev,
          clinicalSessions: updatedSessions,
          agendaSlots: nextAgendaSlots,
          patientNotifications:
            target.patientId === prev.patient.id
              ? [
                  {
                    id: `notif-resched-ok-${Date.now()}`,
                    title: 'Remarcação aprovada pela profissional',
                    message: `${prev.activeProfessionalName} aprovou sua troca para ${req.requestedDateLabel} às ${req.requestedTimeLabel} sem cobrança extra.`,
                    timeLabel: `Hoje, ${nowTime}`,
                    read: false,
                    kind: 'session' as const,
                    relatedRequestId: sessionId,
                  },
                  ...prev.patientNotifications,
                ]
              : prev.patientNotifications,
        };
      });

      return {
        ok: true,
        summary: `Remarcação aprovada: ${target.patientName} movido(a) para ${req.requestedDateLabel} às ${req.requestedTimeLabel}.`,
      };
    }

    setState((prev) => ({
      ...prev,
      clinicalSessions: prev.clinicalSessions.map((s) =>
        s.id === sessionId ? { ...s, pendingReschedule: undefined } : s,
      ),
      patientNotifications:
        target.patientId === prev.patient.id
          ? [
              {
                id: `notif-resched-no-${Date.now()}`,
                title: 'Horário original mantido',
                message: `${prev.activeProfessionalName} manteve o horário original (${target.dateLabel} às ${target.timeLabel}) conforme política de ${prev.sessionPolicy.cancellationWindowHours}h.`,
                timeLabel: `Hoje, ${nowTime}`,
                read: false,
                kind: 'session' as const,
                relatedRequestId: sessionId,
              },
              ...prev.patientNotifications,
            ]
          : prev.patientNotifications,
    }));

    return {
      ok: true,
      summary: `Solicitação recusada; horário original (${target.dateLabel} · ${target.timeLabel}) mantido.`,
    };
  };

  const setSessionModality = (sessionId: string, modality: SessionModality) => {
    setState((prev) => ({
      ...prev,
      clinicalSessions: prev.clinicalSessions.map((s) =>
        s.id === sessionId && (s.status === 'agendada' || s.status === 'confirmada' || s.status === 'em_andamento')
          ? { ...s, modality }
          : s,
      ),
    }));
  };

  const confirmSessionSlot = (sessionId: string) => {
    setState((prev) => ({
      ...prev,
      clinicalSessions: prev.clinicalSessions.map((s) =>
        s.id === sessionId && canTransitionSessionStatus(s.status, 'confirmada')
          ? { ...s, status: 'confirmada', slotLocked: true }
          : s,
      ),
      agendaSlots: prev.agendaSlots.map((slot) =>
        slot.sessionId === sessionId ? { ...slot, status: 'confirmada' } : slot,
      ),
    }));
  };

  const startClinicalSession = (
    sessionId: string,
    overrideReason?: string,
  ): { ok: boolean; reason?: string } => {
    const targetSession = state.clinicalSessions.find((s) => s.id === sessionId);
    if (!targetSession) return { ok: false, reason: 'Sessão não encontrada.' };
    if (!canTransitionSessionStatus(targetSession.status, 'em_andamento')) {
      return { ok: false, reason: 'Esta sessão não pode ser iniciada no estado atual.' };
    }

    const account = state.patientSessionAccounts.find(
      (a) => a.patientId === targetSession.patientId,
    );
    const gate = evaluateFinancialGatekeeper({
      account,
      financials: state.financials,
      policy: state.sessionPolicy.financialGatePolicy,
    });

    if (!gate.allowed) {
      return { ok: false, reason: gate.summary };
    }

    const nowTime = new Date().toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
    });
    const isOnline = targetSession.modality !== 'presencial';
    const logId = isOnline
      ? targetSession.proof.channelLogId ?? `E2E-LOG-${Date.now().toString().slice(-6)}`
      : undefined;

    setState((prev) => ({
      ...prev,
      clinicalSessions: prev.clinicalSessions.map((s) =>
        s.id === sessionId
          ? {
              ...s,
              status: 'em_andamento',
              slotLocked: true,
              gateOverrideReason:
                gate.decision === 'warning_override'
                  ? overrideReason || 'Liberação manual pelo profissional'
                  : s.gateOverrideReason,
              proof: {
                ...s.proof,
                channelLogId: logId,
                startedAtLabel: s.proof.startedAtLabel ?? nowTime,
              },
            }
          : s,
      ),
      agendaSlots: prev.agendaSlots.map((slot) =>
        slot.sessionId === sessionId || slot.id === targetSession.slotId
          ? { ...slot, status: 'em_andamento', hasLiveRoom: true }
          : slot,
      ),
    }));

    return { ok: true };
  };

  const updateSessionDraftNotes = (
    sessionId: string,
    patch: {
      professionalPrivateNotes?: string;
      patientSessionNotes?: string;
      sharedNotebookHighlights?: string;
      compensateMinuteBank?: boolean;
      actualDurationMinutes?: number;
    },
  ) => {
    setState((prev) => ({
      ...prev,
      clinicalSessions: prev.clinicalSessions.map((s) =>
        s.id === sessionId ? { ...s, ...patch } : s,
      ),
    }));
  };

  const finishClinicalSession = (
    sessionId: string,
    payload: {
      actualDurationMinutes: number;
      compensateMinuteBank: boolean;
      professionalPrivateNotes: string;
      patientSessionNotes: string;
      sharedNotebookHighlights?: string;
    },
  ) => {
    const targetSession = state.clinicalSessions.find((s) => s.id === sessionId);
    if (!targetSession) {
      return { applied: false, reason: 'Sessão não encontrada.' };
    }
    const account = state.patientSessionAccounts.find(
      (a) => a.patientId === targetSession.patientId,
    );
    if (!account) {
      return { applied: false, reason: 'Conta financeira do paciente não encontrada.' };
    }

    const nowTime = new Date().toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
    });
    const isPrimary = targetSession.patientId === state.patient.id;
    const patientTasks = isPrimary
      ? state.tasks
      : state.secondaryTasks.filter((t) => t.patientId === targetSession.patientId);

    const domino = executeSessionDominoEffect({
      session: targetSession,
      outcome: 'concluida',
      actualDurationMinutes: payload.actualDurationMinutes,
      compensateMinuteBank: payload.compensateMinuteBank,
      professionalPrivateNotes: payload.professionalPrivateNotes,
      patientSessionNotes: payload.patientSessionNotes,
      sharedNotebookHighlights: payload.sharedNotebookHighlights,
      account,
      financials: state.financials,
      patientTasks,
      policy: state.sessionPolicy,
      nowTimeLabel: nowTime,
      nowDateLabel: '04 Dez 2026',
    });

    if (!domino.applied) {
      return { applied: false, reason: domino.reason };
    }

    setState((prev) => {
      const nextSecondaryTasks = isPrimary
        ? prev.secondaryTasks
        : prev.secondaryTasks.map((t) => {
            const updated = domino.nextTasks.find((nt) => nt.id === t.id);
            return updated ?? t;
          });

      const newClinicalNote: ClinicalNote = {
        id: `note-sess-${Date.now()}`,
        patientId: targetSession.patientId,
        dateLabel: '04 Dez 2026',
        authorName: prev.activeProfessionalName,
        title: `Evolução da Sessão · ${targetSession.timeLabel} (${domino.updatedSession.actualDurationMinutes} min)`,
        content:
          payload.professionalPrivateNotes.trim() ||
          'Sessão encerrada pelo Motor de Sessões com atualização automática no prontuário.',
        encrypted: true,
      };

      const nextNotifications = isPrimary
        ? [
            {
              id: `notif-checkout-${Date.now()}`,
              title: 'Sessão concluída · Carteira & Comprovante atualizados',
              message: `Sessão de ${domino.updatedSession.actualDurationMinutes} min com ${prev.activeProfessionalName} concluída. Saldo do pacote e Comprovante de Comparecimento atualizados na Carteira.`,
              timeLabel: `Hoje, ${nowTime}`,
              read: false,
              kind: 'session' as const,
              relatedRequestId: targetSession.id,
            },
            ...prev.patientNotifications,
          ]
        : prev.patientNotifications;

      return {
        ...prev,
        clinicalSessions: prev.clinicalSessions.map((s) =>
          s.id === sessionId ? domino.updatedSession : s,
        ),
        agendaSlots: prev.agendaSlots.map((slot) =>
          slot.sessionId === sessionId || slot.id === targetSession.slotId
            ? { ...slot, status: 'concluida', hasLiveRoom: false }
            : slot,
        ),
        patientSessionAccounts: prev.patientSessionAccounts.map((a) =>
          a.patientId === account.patientId ? domino.updatedAccount : a,
        ),
        clinicalTimeline: domino.newTimelineEntry
          ? [domino.newTimelineEntry, ...prev.clinicalTimeline]
          : prev.clinicalTimeline,
        notes: [newClinicalNote, ...prev.notes],
        financials: domino.nextFinancials,
        tasks: isPrimary ? domino.nextTasks : prev.tasks,
        secondaryTasks: nextSecondaryTasks,
        patientNotifications: nextNotifications,
        walletUnreadUpdatesCount: isPrimary
          ? (prev.walletUnreadUpdatesCount ?? 0) + 1
          : (prev.walletUnreadUpdatesCount ?? 0),
        recentCompletedSessionIds: [
          targetSession.id,
          ...(prev.recentCompletedSessionIds ?? []).filter((id) => id !== targetSession.id),
        ],
        alerts: [
          {
            id: `al-domino-${Date.now()}`,
            patientId: targetSession.patientId,
            patientName: targetSession.patientName,
            title: `Sessão encerrada (${domino.updatedSession.actualDurationMinutes} min) · Efeito Dominó concluído`,
            detail: domino.billingSummary,
            timeAgo: 'Agora mesmo',
            tone: 'lime',
            read: false,
          },
          ...prev.alerts,
        ],
      };
    });

    return {
      applied: true,
      billingSummary: domino.billingSummary,
      archivedTaskTitles: domino.archivedTaskTitles,
      shouldPromptNextWeekMissions: domino.shouldPromptNextWeekMissions,
      minuteDelta: domino.updatedSession.minuteDeltaApplied ?? 0,
      minuteBankBalance: domino.updatedAccount.minuteBankDelta,
      remainingCredits: domino.updatedAccount.packageRemainingCredits,
    };
  };

  const markSessionNoShow = (sessionId: string, reasonNote?: string) => {
    const targetSession = state.clinicalSessions.find((s) => s.id === sessionId);
    if (!targetSession) return { applied: false, reason: 'Sessão não encontrada.' };
    const account = state.patientSessionAccounts.find(
      (a) => a.patientId === targetSession.patientId,
    );
    if (!account) return { applied: false, reason: 'Conta do paciente não encontrada.' };

    const policyEval = evaluateCancellationPolicy({
      hoursUntilSession: targetSession.hoursUntilSession,
      windowHours: state.sessionPolicy.cancellationWindowHours,
    });
    const nowTime = new Date().toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
    });
    const isPrimary = targetSession.patientId === state.patient.id;
    const patientTasks = isPrimary
      ? state.tasks
      : state.secondaryTasks.filter((t) => t.patientId === targetSession.patientId);

    const domino = executeSessionDominoEffect({
      session: targetSession,
      outcome: 'falta',
      actualDurationMinutes: 0,
      compensateMinuteBank: false,
      professionalPrivateNotes: reasonNote?.trim() || policyEval.summary,
      patientSessionNotes: targetSession.patientSessionNotes,
      account,
      financials: state.financials,
      patientTasks,
      policy: state.sessionPolicy,
      nowTimeLabel: nowTime,
      nowDateLabel: '04 Dez 2026',
    });

    if (!domino.applied) return { applied: false, reason: domino.reason };

    setState((prev) => ({
      ...prev,
      clinicalSessions: prev.clinicalSessions.map((s) =>
        s.id === sessionId ? domino.updatedSession : s,
      ),
      agendaSlots: prev.agendaSlots.map((slot) =>
        slot.sessionId === sessionId || slot.id === targetSession.slotId
          ? { ...slot, status: 'falta', hasLiveRoom: false }
          : slot,
      ),
      patientSessionAccounts: prev.patientSessionAccounts.map((a) =>
        a.patientId === account.patientId ? domino.updatedAccount : a,
      ),
      clinicalTimeline: domino.newTimelineEntry
        ? [domino.newTimelineEntry, ...prev.clinicalTimeline]
        : prev.clinicalTimeline,
      financials: domino.nextFinancials,
      walletUnreadUpdatesCount: isPrimary
        ? (prev.walletUnreadUpdatesCount ?? 0) + 1
        : (prev.walletUnreadUpdatesCount ?? 0),
      alerts: [
        {
          id: `al-noshow-${Date.now()}`,
          patientId: targetSession.patientId,
          patientName: targetSession.patientName,
          title: 'Falta / Sessão Consumida registrada',
          detail: domino.billingSummary,
          timeAgo: 'Agora mesmo',
          tone: 'peach',
          read: false,
        },
        ...prev.alerts,
      ],
    }));

    return { applied: true, billingSummary: domino.billingSummary };
  };

  const markPatientWalletViewed = () => {
    setState((prev) =>
      (prev.walletUnreadUpdatesCount ?? 0) === 0
        ? prev
        : { ...prev, walletUnreadUpdatesCount: 0 },
    );
  };

  const confirmPatientSessionCheckout = (sessionId: string) => {
    const nowTime = new Date().toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
    });

    setState((prev) => {
      const target = prev.clinicalSessions.find((s) => s.id === sessionId);
      if (!target) return prev;
      const mins = target.actualDurationMinutes ?? target.contractedMinutes;
      const sigSummary = `Sessão de ${mins} min concluída com ${target.professionalName}`;

      return {
        ...prev,
        clinicalSessions: prev.clinicalSessions.map((s) =>
          s.id === sessionId
            ? {
                ...s,
                proof: {
                  ...s.proof,
                  patientCheckoutConfirmed: true,
                  patientCheckoutAtLabel: `Hoje, ${nowTime}`,
                  patientSignatureSummary: sigSummary,
                },
              }
            : s,
        ),
        clinicalTimeline: prev.clinicalTimeline.map((entry) =>
          entry.sessionId === sessionId
            ? {
                ...entry,
                patientCheckoutConfirmed: true,
                proofSummary: `${entry.proofSummary.split('·')[0].trim()} · Check-out confirmado pelo paciente às ${nowTime}`,
              }
            : entry,
        ),
        patientNotifications: prev.patientNotifications.map((n) =>
          n.relatedRequestId === sessionId ? { ...n, read: true } : n,
        ),
        alerts: [
          {
            id: `al-chk-${Date.now()}`,
            patientId: target.patientId,
            patientName: target.patientName,
            title: 'Check-out bilateral confirmado pelo paciente',
            detail: `${sigSummary} · Comprovação digital salva na Linha do Tempo`,
            timeAgo: 'Agora mesmo',
            tone: 'lime',
            read: false,
          },
          ...prev.alerts,
        ],
      };
    });
  };

  const settlePatientOverdueDebt = (patientId: string) => {
    setState((prev) => ({
      ...prev,
      financials: prev.financials.map((f) =>
        f.patientId === patientId && f.status === 'atrasado'
          ? {
              ...f,
              status: 'pago',
              fiscalStatus: f.fiscalStatus === 'emitido' ? 'emitido' : 'pronto_emitir',
            }
          : f,
      ),
    }));
  };

  const updateTaxProfile = (patch: Partial<TaxProfileConfig>) => {
    setState((prev) => ({
      ...prev,
      taxProfile: { ...prev.taxProfile, ...patch },
    }));
  };

  const addClinicExpense = (payload: {
    title: string;
    category: ExpenseCategory;
    amount: number;
    recurring: boolean;
  }) => {
    if (!payload.title.trim() || payload.amount <= 0) return;
    setState((prev) => ({
      ...prev,
      clinicExpenses: [
        {
          id: `exp-${Date.now()}`,
          title: payload.title.trim(),
          category: payload.category,
          amount: Math.round(payload.amount * 100) / 100,
          dateLabel: '04 Dez 2026',
          recurring: payload.recurring,
        },
        ...prev.clinicExpenses,
      ],
    }));
  };

  const removeClinicExpense = (expenseId: string) => {
    setState((prev) => ({
      ...prev,
      clinicExpenses: prev.clinicExpenses.filter((e) => e.id !== expenseId),
    }));
  };

  const issueFiscalDocument = (
    financialRecordId: string,
  ): { created: boolean; reason?: string; numberCode?: string } => {
    const target = state.financials.find((f) => f.id === financialRecordId);
    if (!target) {
      return { created: false, reason: 'Lançamento financeiro não encontrado.' };
    }

    const relatedSession = state.clinicalSessions.find((s) => s.id === target.sessionId);
    const emitRes = buildFiscalDocumentForRecord({
      record: target,
      existingDocs: state.fiscalDocuments,
      taxProfile: state.taxProfile,
      professionalName: state.activeProfessionalName,
      patientCpf: getPatientCpfById(target.patientId),
      relatedSession,
      issuedAtLabel: '04 Dez 2026',
    });

    if (!emitRes.created || !emitRes.document) {
      return {
        created: false,
        reason: emitRes.reason,
        numberCode: emitRes.document?.numberCode,
      };
    }

    const createdDoc = emitRes.document;
    setState((prev) => {
      // Double check idempotency inside updater
      if (prev.fiscalDocuments.some((d) => d.financialRecordId === financialRecordId)) {
        return prev;
      }
      const isPrimary = target.patientId === prev.patient.id;
      return {
        ...prev,
        fiscalDocuments: [createdDoc, ...prev.fiscalDocuments],
        financials: prev.financials.map((f) =>
          f.id === financialRecordId
            ? { ...f, fiscalStatus: 'emitido', fiscalDocumentId: createdDoc.id }
            : f,
        ),
        walletUnreadUpdatesCount: isPrimary
          ? (prev.walletUnreadUpdatesCount ?? 0) + 1
          : (prev.walletUnreadUpdatesCount ?? 0),
        patientNotifications: isPrimary
          ? [
              {
                id: `notif-fdoc-${Date.now()}`,
                title: 'Novo documento fiscal no Cofre IRPF',
                message: `${createdDoc.numberCode} (R$ ${createdDoc.grossAmount.toFixed(2).replace('.', ',')}) já está validado para dedução no IRPF e reembolso.`,
                timeLabel: 'Agora mesmo',
                read: false,
                kind: 'system' as const,
              },
              ...prev.patientNotifications,
            ]
          : prev.patientNotifications,
      };
    });

    return { created: true, numberCode: createdDoc.numberCode };
  };

  const issueBatchFiscalDocuments = (): { issuedCount: number } => {
    let issuedCount = 0;
    const eligibleRecords = state.financials.filter(
      (f) =>
        f.status === 'pago' &&
        !state.fiscalDocuments.some((d) => d.financialRecordId === f.id),
    );
    if (eligibleRecords.length === 0) return { issuedCount: 0 };

    setState((prev) => {
      const nextDocs = [...prev.fiscalDocuments];
      const issuedMap = new Map<string, FiscalDocumentRecord>();

      for (const rec of prev.financials) {
        if (rec.status !== 'pago') continue;
        if (nextDocs.some((d) => d.financialRecordId === rec.id)) continue;
        const relatedSession = prev.clinicalSessions.find((s) => s.id === rec.sessionId);
        const res = buildFiscalDocumentForRecord({
          record: rec,
          existingDocs: nextDocs,
          taxProfile: prev.taxProfile,
          professionalName: prev.activeProfessionalName,
          patientCpf: getPatientCpfById(rec.patientId),
          relatedSession,
          issuedAtLabel: '04 Dez 2026',
        });
        if (res.created && res.document) {
          nextDocs.unshift(res.document);
          issuedMap.set(rec.id, res.document);
        }
      }

      if (issuedMap.size === 0) return prev;
      const primaryDocsCount = Array.from(issuedMap.values()).filter(
        (d) => d.patientId === prev.patient.id,
      ).length;

      return {
        ...prev,
        fiscalDocuments: nextDocs,
        financials: prev.financials.map((f) => {
          const doc = issuedMap.get(f.id);
          return doc ? { ...f, fiscalStatus: 'emitido', fiscalDocumentId: doc.id } : f;
        }),
        walletUnreadUpdatesCount:
          primaryDocsCount > 0
            ? (prev.walletUnreadUpdatesCount ?? 0) + primaryDocsCount
            : (prev.walletUnreadUpdatesCount ?? 0),
        patientNotifications:
          primaryDocsCount > 0
            ? [
                {
                  id: `notif-batch-${Date.now()}`,
                  title: 'Recibos fiscais liberados no Cofre IRPF',
                  message: `${primaryDocsCount} novo(s) comprovante(s) validado(s) foram enviados para a sua Carteira de Saúde.`,
                  timeLabel: 'Agora mesmo',
                  read: false,
                  kind: 'system' as const,
                },
                ...prev.patientNotifications,
              ]
            : prev.patientNotifications,
      };
    });

    issuedCount = eligibleRecords.length;
    return { issuedCount };
  };

  const purchasePatientPackage = (payload: {
    patientId?: string;
    sessionsQuantity: number;
    method: PaymentMethod;
    installments?: number;
    settlementStatus?: 'pago' | 'pendente' | 'parcial';
    paidAmount?: number;
  }) => {
    const targetPatientId = payload.patientId ?? state.patient.id;
    const account = state.patientSessionAccounts.find((a) => a.patientId === targetPatientId);
    if (!account) {
      return { ok: false, grossAmount: 0, netReceivedAmount: 0, status: 'pendente' as const };
    }

    const nowTime = new Date().toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
    });

    const purchase = processPackagePurchase({
      account,
      sessionsQuantity: payload.sessionsQuantity,
      unitPrice: account.sessionPrice,
      method: payload.method,
      installments: payload.installments,
      settlementStatus: payload.settlementStatus,
      paidAmount: payload.paidAmount,
      dateLabel: '04 Dez 2026',
      timeLabel: nowTime,
      nextRenewalDateLabel: '04 Jan 2027',
    });

    let autoIssuedCode: string | undefined;

    setState((prev) => {
      let nextRecord = purchase.financialRecord;
      let nextFiscalDocs = prev.fiscalDocuments;
      let nextNotifications = prev.patientNotifications;
      let nextWalletUnread = prev.walletUnreadUpdatesCount;

      if (nextRecord.status === 'pago') {
        const emitRes = buildFiscalDocumentForRecord({
          record: nextRecord,
          existingDocs: nextFiscalDocs,
          taxProfile: prev.taxProfile,
          professionalName: prev.activeProfessionalName,
          patientCpf: getPatientCpfById(account.patientId),
          issuedAtLabel: '04 Dez 2026',
        });
        if (emitRes.created && emitRes.document) {
          nextFiscalDocs = [emitRes.document, ...nextFiscalDocs];
          nextRecord = {
            ...nextRecord,
            fiscalStatus: 'emitido',
            fiscalDocumentId: emitRes.document.id,
          };
          autoIssuedCode = emitRes.document.numberCode;
          if (account.patientId === prev.patient.id) {
            nextWalletUnread += 1;
            nextNotifications = [
              {
                id: `notif-pkg-receipt-${Date.now()}`,
                title: 'Recibo Financeiro liberado na Carteira',
                message: `${emitRes.document.numberCode} referente ao pacote de ${payload.sessionsQuantity} sessões foi liberado na sua Carteira.`,
                timeLabel: 'Agora mesmo',
                read: false,
                kind: 'system' as const,
              },
              ...nextNotifications,
            ];
          }
        }
      }

      return {
        ...prev,
        patientSessionAccounts: prev.patientSessionAccounts.map((a) =>
          a.patientId === account.patientId ? purchase.updatedAccount : a,
        ),
        financials: [nextRecord, ...prev.financials],
        fiscalDocuments: nextFiscalDocs,
        patientNotifications: nextNotifications,
        walletUnreadUpdatesCount: nextWalletUnread,
        alerts: [
          {
            id: `al-pkg-${Date.now()}`,
            patientId: account.patientId,
            patientName: account.patientName,
            title: `Pacote registrado (${payload.sessionsQuantity} sessões · ${purchase.breakdown.methodLabel})`,
            detail: `Valor total R$ ${purchase.breakdown.grossAmount.toFixed(2).replace('.', ',')} · Recebimento administrativo direto (sem split)`,
            timeAgo: 'Agora mesmo',
            tone: 'lime',
            read: false,
          },
          ...prev.alerts,
        ],
      };
    });

    return {
      ok: true,
      grossAmount: purchase.breakdown.grossAmount,
      netReceivedAmount: purchase.breakdown.netReceivedAmount,
      status: purchase.financialRecord.status === 'atrasado'
        ? ('pendente' as const)
        : purchase.financialRecord.status,
      autoIssuedCode,
    };
  };

  const payFinancialRecordWithMethod = (
    recordId: string,
    method: PaymentMethod,
    installments?: number,
    options?: { settlementType?: 'pago' | 'parcial'; receivedAmount?: number },
  ): { autoIssuedCode?: string; status?: 'pago' | 'parcial' } => {
    const settlementType = options?.settlementType ?? 'pago';
    const currentTarget = state.financials.find((f) => f.id === recordId);
    const currentBreakdown = currentTarget
      ? calculatePaymentFeeBreakdown({
          grossAmount: currentTarget.amount,
          method,
          installments,
        })
      : null;

    let previewIssuedCode: string | undefined;
    if (
      settlementType === 'pago' &&
      currentTarget &&
      currentTarget.fiscalStatus !== 'emitido' &&
      currentBreakdown
    ) {
      const relatedSession = state.clinicalSessions.find((s) => s.id === currentTarget.sessionId);
      const previewEmit = buildFiscalDocumentForRecord({
        record: {
          ...currentTarget,
          status: 'pago',
          paidAmount: currentTarget.amount,
          paidAtLabel: '04 Dez 2026',
          paymentMethod: currentBreakdown.method,
        },
        existingDocs: state.fiscalDocuments,
        taxProfile: state.taxProfile,
        professionalName: state.activeProfessionalName,
        patientCpf: getPatientCpfById(currentTarget.patientId),
        relatedSession,
        issuedAtLabel: '04 Dez 2026',
      });
      previewIssuedCode = previewEmit.document?.numberCode;
    }

    setState((prev) => {
      const target = prev.financials.find((f) => f.id === recordId);
      if (!target) return prev;
      const breakdown = calculatePaymentFeeBreakdown({
        grossAmount: target.amount,
        method,
        installments,
      });

      if (settlementType === 'parcial') {
        const partialVal =
          options?.receivedAmount !== undefined
            ? Math.min(target.amount, Math.max(0, options.receivedAmount))
            : Math.round(target.amount * 0.5 * 100) / 100;
        const nextStatus = partialVal >= target.amount ? 'pago' : 'parcial';
        const partialRecord: FinancialSessionRecord = {
          ...target,
          status: nextStatus,
          paidAmount: partialVal,
          paidAtLabel: nextStatus === 'pago' ? '04 Dez 2026' : target.paidAtLabel,
          paymentMethod: breakdown.method,
          installments: breakdown.installments,
          gatewayFeeAmount: 0,
          netReceivedAmount: target.amount,
          fiscalStatus: nextStatus === 'pago' ? 'pronto_emitir' : 'pendente_pagamento',
        };
        if (nextStatus !== 'pago') {
          return {
            ...prev,
            financials: prev.financials.map((f) => (f.id === recordId ? partialRecord : f)),
          };
        }
      }

      let nextRecord: FinancialSessionRecord = {
        ...target,
        status: 'pago',
        paidAmount: target.amount,
        paidAtLabel: '04 Dez 2026',
        paymentMethod: breakdown.method,
        installments: breakdown.installments,
        gatewayFeeAmount: 0,
        netReceivedAmount: target.amount,
        fiscalStatus: target.fiscalStatus === 'emitido' ? 'emitido' : 'pronto_emitir',
      };

      let nextFiscalDocs = prev.fiscalDocuments;
      let nextNotifications = prev.patientNotifications;
      let nextWalletUnread = prev.walletUnreadUpdatesCount;

      // Ao registrar pagamento recebido (1 clique), libera automaticamente o Recibo Financeiro (IF-04) na Carteira do Paciente
      if (nextRecord.fiscalStatus !== 'emitido') {
        const relatedSession = prev.clinicalSessions.find((s) => s.id === target.sessionId);
        const emitRes = buildFiscalDocumentForRecord({
          record: nextRecord,
          existingDocs: nextFiscalDocs,
          taxProfile: prev.taxProfile,
          professionalName: prev.activeProfessionalName,
          patientCpf: getPatientCpfById(target.patientId),
          relatedSession,
          issuedAtLabel: '04 Dez 2026',
        });
        if (emitRes.created && emitRes.document) {
          nextFiscalDocs = [emitRes.document, ...nextFiscalDocs];
          nextRecord = {
            ...nextRecord,
            fiscalStatus: 'emitido',
            fiscalDocumentId: emitRes.document.id,
          };
          if (target.patientId === prev.patient.id) {
            nextWalletUnread += 1;
            nextNotifications = [
              {
                id: `notif-pay-${Date.now()}`,
                title: 'Recibo Financeiro liberado na Carteira (IF-04)',
                message: `${emitRes.document.numberCode} (${breakdown.methodLabel}) liberado automaticamente após quitação.`,
                timeLabel: 'Agora mesmo',
                read: false,
                kind: 'system' as const,
              },
              ...nextNotifications,
            ];
          }
        }
      }

      return {
        ...prev,
        financials: prev.financials.map((f) => (f.id === recordId ? nextRecord : f)),
        fiscalDocuments: nextFiscalDocs,
        patientNotifications: nextNotifications,
        walletUnreadUpdatesCount: nextWalletUnread,
      };
    });

    return { autoIssuedCode: previewIssuedCode, status: settlementType };
  };

  const sendSmartChatMessage = (payload: {
    threadId: string;
    senderRole: UserRole;
    text: string;
    card?: SmartChatInteractiveCard;
    audio?: AudioCaptureData;
    attachment?: SmartChatAttachment;
    sharedDiaryNote?: SmartChatSharedDiaryRef;
  }): { autoReplied: boolean } => {
    const cleanText = payload.text.trim();
    if (!cleanText && !payload.card && !payload.audio && !payload.attachment && !payload.sharedDiaryNote) {
      return { autoReplied: false };
    }

    const nowTime = new Date().toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
    });
    const timestamp = `Hoje · ${nowTime}`;
    const targetThread = state.smartChatThreads.find((t) => t.id === payload.threadId);
    const isPartnerThread =
      targetThread?.professionalId && targetThread.professionalId !== 'pro-camila';
    const quietStatus = evaluateQuietHoursStatus({
      config: state.availabilityConfig,
      manualOutOfOffice: state.smartChatOutOfOffice,
      professionalName: targetThread?.professionalName ?? state.activeProfessionalName,
    });
    const isThreadQuiet = isPartnerThread
      ? Boolean(targetThread?.isQuietHoursNow)
      : quietStatus.isQuietNow;
    const willAutoReply = payload.senderRole === 'paciente' && isThreadQuiet;

    setState((prev) => {
      const threadProfessionalId =
        prev.smartChatThreads.find((t) => t.id === payload.threadId)?.professionalId ?? 'pro-camila';

      // If patient shares a confidential diary note punctually in chat (IF-06),
      // ensure that note is authorized for this specialist in diaryNotes as well.
      const nextDiaryNotes =
        payload.senderRole === 'paciente' && payload.sharedDiaryNote
          ? prev.diaryNotes.map((note) =>
              note.id === payload.sharedDiaryNote?.noteId &&
              !note.sharedWithProfessionalIds.includes(threadProfessionalId)
                ? {
                    ...note,
                    sharedWithProfessionalIds: [
                      ...note.sharedWithProfessionalIds,
                      threadProfessionalId,
                    ],
                  }
                : note,
            )
          : prev.diaryNotes;

      return {
        ...prev,
        diaryNotes: nextDiaryNotes,
        smartChatThreads: prev.smartChatThreads.map((thread) => {
          if (thread.id !== payload.threadId) return thread;
          const senderName =
            payload.senderRole === 'profissional'
              ? thread.professionalName
              : thread.patientName;

          const addedMinutes =
            payload.senderRole === 'profissional'
              ? estimateInteractionMinutes(
                  cleanText ||
                    payload.audio?.transcript ||
                    payload.card?.title ||
                    payload.attachment?.name ||
                    '',
                )
              : 0;

          const newMsg = {
            id: `schat-${Date.now()}`,
            threadId: thread.id,
            senderRole: payload.senderRole,
            senderName,
            text: cleanText,
            timestamp,
            deliveryStatus: (willAutoReply ? 'entregue' : 'lida') as 'entregue' | 'lida',
            audio: payload.audio,
            card: payload.card,
            attachment: payload.attachment,
            sharedDiaryNote: payload.sharedDiaryNote,
            estimatedReadReplyMinutes: addedMinutes || undefined,
          };

          const appended = willAutoReply
            ? [
                newMsg,
                buildOutOfOfficeAutoReply({
                  threadId: thread.id,
                  professionalName: thread.professionalName,
                  timestamp,
                  officeHoursLabel: isPartnerThread
                    ? 'terças e quintas, das 10h às 17h'
                    : quietStatus.officeHoursLabel,
                  nextReturnLabel: isPartnerThread
                    ? 'próximo horário de expediente'
                    : quietStatus.nextReturnLabel,
                }),
              ]
            : [newMsg];

          return {
            ...thread,
            monthlyConsumedMinutes: thread.monthlyConsumedMinutes + addedMinutes,
            unreadByProfessional:
              payload.senderRole === 'profissional'
                ? 0
                : willAutoReply
                  ? thread.unreadByProfessional + 1
                  : thread.unreadByProfessional,
            messages: [...thread.messages, ...appended],
          };
        }),
      };
    });

    return { autoReplied: willAutoReply };
  };

  const saveTextToNextSessionNotebook = (payload: {
    threadId: string;
    text: string;
    sourceMessageId?: string;
  }) => {
    const cleanText = payload.text.trim();
    if (!cleanText) return;
    const nowTime = new Date().toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
    });

    setState((prev) => {
      const thread = prev.smartChatThreads.find((t) => t.id === payload.threadId);
      if (!thread) return prev;

      const newNotebookItem: NextSessionNotebookItem = {
        id: `nb-${Date.now()}`,
        threadId: thread.id,
        sourceMessageId: payload.sourceMessageId,
        patientName: thread.patientName,
        excerpt: cleanText,
        savedAtLabel: `Hoje · ${nowTime}`,
      };

      return {
        ...prev,
        nextSessionNotebook: [newNotebookItem, ...prev.nextSessionNotebook],
        smartChatThreads: prev.smartChatThreads.map((t) =>
          t.id === payload.threadId && payload.sourceMessageId
            ? {
                ...t,
                messages: t.messages.map((m) =>
                  m.id === payload.sourceMessageId
                    ? { ...m, savedToSessionNotebook: true }
                    : m,
                ),
              }
            : t,
        ),
        clinicalSessions: prev.clinicalSessions.map((s) =>
          s.patientId === thread.patientId && s.status !== 'concluida'
            ? {
                ...s,
                patientSessionNotes: s.patientSessionNotes
                  ? `${s.patientSessionNotes}\n\n[Caderno do Chat]: ${cleanText}`
                  : `[Caderno do Chat]: ${cleanText}`,
              }
            : s,
        ),
      };
    });
  };

  const interactWithSmartChatCard = (payload: {
    threadId: string;
    messageId: string;
  }) => {
    const nowTime = new Date().toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
    });
    setState((prev) => ({
      ...prev,
      smartChatThreads: prev.smartChatThreads.map((thread) => {
        if (thread.id !== payload.threadId) return thread;
        return {
          ...thread,
          messages: thread.messages.map((msg) => {
            if (msg.id !== payload.messageId || !msg.card) return msg;
            const nextStatus =
              msg.card.kind === 'therapeutic_activity'
                ? ('concluida' as const)
                : msg.card.kind === 'scheduling_invite'
                  ? ('confirmado' as const)
                  : ('aceito' as const);
            return {
              ...msg,
              card: {
                ...msg.card,
                status: nextStatus,
                completedAtLabel: `Confirmado hoje às ${nowTime}`,
              },
            };
          }),
        };
      }),
    }));
  };

  const toggleSmartChatOutOfOffice = () => {
    setState((prev) => ({
      ...prev,
      smartChatOutOfOffice: !prev.smartChatOutOfOffice,
    }));
  };

  const logHiddenChatMinutes = (threadId: string, deltaMinutes: number) => {
    setState((prev) => ({
      ...prev,
      smartChatThreads: prev.smartChatThreads.map((t) =>
        t.id === threadId
          ? {
              ...t,
              monthlyConsumedMinutes: Math.max(0, t.monthlyConsumedMinutes + deltaMinutes),
            }
          : t,
      ),
    }));
  };

  const addQuickReplyTemplate = (payload: { title: string; body: string }) => {
    if (!payload.title.trim() || !payload.body.trim()) return;
    setState((prev) => ({
      ...prev,
      smartChatTemplates: [
        {
          id: `tpl-${Date.now()}`,
          title: payload.title.trim(),
          body: payload.body.trim(),
        },
        ...prev.smartChatTemplates,
      ],
    }));
  };

  const removeQuickReplyTemplate = (templateId: string) => {
    setState((prev) => ({
      ...prev,
      smartChatTemplates: prev.smartChatTemplates.filter((t) => t.id !== templateId),
    }));
  };

  const suggestExtendedSupportUpgrade = (threadId: string) => {
    const thread = state.smartChatThreads.find((t) => t.id === threadId);
    if (!thread) return;
    sendSmartChatMessage({
      threadId,
      senderRole: 'profissional',
      text: `Notei que temos tido trocas frequentes e importantes entre as sessões. Caso faça sentido para este momento, disponibilizei abaixo a opção de Pacote com Suporte Estendido para ampliarmos seu acompanhamento com tranquilidade:`,
      card: {
        kind: 'package_upgrade',
        title: 'Pacote Mensal + Suporte Assíncrono Estendido',
        subtitle:
          'Inclui 4 sessões (50 min) + janela estendida de orientações escritas e revisões de diário entre sessões.',
        status: 'pendente',
        actionLabel: 'Tenho interesse no Upgrade',
        metaLabel: 'Opcional · Sem alteração automática',
      },
    });
  };

  const convertSmartChatMessageToTask = (payload: {
    threadId: string;
    messageId?: string;
    customTitle?: string;
  }): { createdTitle: string } | null => {
    const thread = state.smartChatThreads.find((t) => t.id === payload.threadId);
    if (!thread) return null;
    const targetMsg = payload.messageId
      ? thread.messages.find((m) => m.id === payload.messageId)
      : [...thread.messages]
          .reverse()
          .find(
            (m) =>
              m.senderRole === 'paciente' &&
              (m.text.trim().length > 0 || Boolean(m.audio?.transcript)),
          );

    const rawSourceText = targetMsg?.text.trim() || targetMsg?.audio?.transcript || '';
    const taskTitle =
      payload.customTitle?.trim() || 'Exploração de Gatilhos e Desaceleração Noturna';
    const excerpt = rawSourceText
      ? rawSourceText.slice(0, 180) + (rawSourceText.length > 180 ? '...' : '')
      : 'Reflexão estruturada criada a partir da conversa clínica.';

    assignNewTask({
      patientId: thread.patientId,
      title: taskTitle,
      subtitle: 'Transformada a partir do Chat Inteligente',
      description: excerpt,
      kind: 'journal',
      tone: 'lavender',
      dueLabel: 'Antes da próxima sessão',
      xpReward: 40,
    });

    const nowTime = new Date().toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
    });

    setState((prev) => ({
      ...prev,
      smartChatThreads: prev.smartChatThreads.map((t) => {
        if (t.id !== thread.id) return t;
        const newCardMsg = {
          id: `schat-task-${Date.now()}`,
          threadId: t.id,
          senderRole: 'profissional' as const,
          senderName: t.professionalName,
          text: 'Transformei sua reflexão em uma atividade terapêutica guiada para trabalharmos esse tema com calma:',
          timestamp: `Hoje · ${nowTime}`,
          deliveryStatus: 'lida' as const,
          card: {
            kind: 'therapeutic_activity' as const,
            title: taskTitle,
            subtitle: 'Atividade Terapêutica Gamificada · Responda em texto ou áudio',
            status: 'pendente' as const,
            actionLabel: 'Concluir Atividade',
            metaLabel: '+40 XP · Sincronizada com Prontuário',
          },
        };
        return {
          ...t,
          monthlyConsumedMinutes: t.monthlyConsumedMinutes + 3,
          messages: [
            ...t.messages.map((m) =>
              targetMsg && m.id === targetMsg.id
                ? { ...m, convertedToTaskId: newCardMsg.id }
                : m,
            ),
            newCardMsg,
          ],
        };
      }),
    }));

    return { createdTitle: taskTitle };
  };

  const createDiaryNote = (): string => {
    const noteId = `diary-${Date.now()}`;
    const nowTime = new Date().toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
    });
    const newNote: ConfidentialDiaryNote = {
      id: noteId,
      patientId: state.patient.id,
      content: '',
      createdAtIso: new Date().toISOString(),
      updatedAtLabel: `Hoje, ${nowTime}`,
      timeBucket: 'hoje',
      sharedWithProfessionalIds: [],
    };
    setState((prev) => ({
      ...prev,
      diaryNotes: [newNote, ...prev.diaryNotes],
    }));
    return noteId;
  };

  const saveReflectionToDiaryNote = (payload: {
    title: string;
    reflectionText: string;
  }): string => {
    const noteId = `diary-refl-${Date.now()}`;
    const nowTime = new Date().toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
    });
    const cleanTitle = payload.title.trim() || 'Reflexão de atividade';
    const cleanBody = payload.reflectionText.trim();
    const content = cleanBody ? `${cleanTitle}\n\n${cleanBody}` : cleanTitle;
    const newNote: ConfidentialDiaryNote = {
      id: noteId,
      patientId: state.patient.id,
      content,
      createdAtIso: new Date().toISOString(),
      updatedAtLabel: `Hoje, ${nowTime}`,
      timeBucket: 'hoje',
      sharedWithProfessionalIds: [],
    };
    setState((prev) => ({
      ...prev,
      diaryNotes: [newNote, ...prev.diaryNotes],
    }));
    return noteId;
  };

  const updateDiaryNote = (
    noteId: string,
    patch: Partial<Pick<ConfidentialDiaryNote, 'content' | 'mood' | 'audio' | 'photo'>>,
  ) => {
    const nowTime = new Date().toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
    });
    setState((prev) => ({
      ...prev,
      diaryNotes: prev.diaryNotes.map((note) =>
        note.id === noteId
          ? {
              ...note,
              ...patch,
              updatedAtLabel: `Hoje, ${nowTime}`,
              timeBucket: 'hoje',
            }
          : note,
      ),
    }));
  };

  const deleteDiaryNote = (noteId: string) => {
    setState((prev) => ({
      ...prev,
      diaryNotes: prev.diaryNotes.filter((n) => n.id !== noteId),
    }));
  };

  const toggleShareDiaryNoteWithProfessional = (noteId: string, professionalId: string) => {
    setState((prev) => {
      const target = prev.diaryNotes.find((n) => n.id === noteId);
      if (!target) return prev;
      const wasShared = target.sharedWithProfessionalIds.includes(professionalId);
      const pro = prev.professionals.find((p) => p.id === professionalId);
      const proName = pro?.name ?? prev.activeProfessionalName;
      const { title } = extractDiaryTitleAndBody(target.content);
      const now = new Date();
      const dateTimeLabel = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')} às ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const nextLog = appendPrivacyAuditLog(prev.privacyAuditLog, {
        patientId: target.patientId,
        professionalId,
        professionalName: proName,
        professionalRole: pro?.role ?? prev.activeProfessionalRole,
        scopeAccessed: 'diary',
        actionSummary: wasShared
          ? `Paciente revogou o compartilhamento pontual da nota "${title}".`
          : `Paciente compartilhou pontualmente a nota "${title}" do Diário Confidente.`,
        dateTimeLabel,
      });
      return {
        ...prev,
        diaryNotes: toggleDiaryNoteShareWithProfessional(
          prev.diaryNotes,
          noteId,
          professionalId,
        ),
        privacyAuditLog: nextLog,
      };
    });
  };

  const convertSharedDiaryNoteToPlanTask = (
    noteId: string,
  ): { createdTitle: string } | null => {
    const note = state.diaryNotes.find((n) => n.id === noteId);
    if (!note) return null;
    const { title, body } = extractDiaryTitleAndBody(note.content);
    const createdTitle = `Aprofundamento: ${title}`;
    const excerpt = (body || note.audio?.transcript || title).trim().slice(0, 180);

    assignNewTask({
      patientId: note.patientId,
      title: createdTitle,
      subtitle: 'Criada a partir de nota compartilhada do Diário Confidente',
      description: excerpt,
      kind: 'journal',
      tone: 'lime',
      dueLabel: 'Para a próxima sessão',
      xpReward: 40,
    });

    setState((prev) => ({
      ...prev,
      diaryNotes: prev.diaryNotes.map((n) =>
        n.id === noteId
          ? {
              ...n,
              convertedToTaskIds: [...(n.convertedToTaskIds ?? []), `task-${Date.now()}`],
            }
          : n,
      ),
      patientNotifications: [
        {
          id: `notif-diary-task-${Date.now()}`,
          title: 'Nova atividade criada a partir do seu diário',
          message: `${prev.activeProfessionalName} transformou sua nota "${title}" em uma reflexão para o plano.`,
          timeLabel: 'Agora mesmo',
          read: false,
          kind: 'system',
        },
        ...prev.patientNotifications,
      ],
    }));

    return { createdTitle };
  };

  const sendEthicalSosSignal = (payload: {
    professionalId: string;
    noteSummary?: string;
  }): { ok: boolean; quietHoursActive: boolean } => {
    const link = state.links.find(
      (l) => l.professionalId === payload.professionalId && l.status === 'ativo',
    );
    const pro = state.professionals.find((p) => p.id === payload.professionalId);
    if (!link || !link.permissions.sosSafetyAlertOptIn || !pro) {
      return { ok: false, quietHoursActive: false };
    }

    const quietHoursActive = isQuietHoursActive({
      outOfOffice: state.smartChatOutOfOffice,
    });
    const nowTime = new Date().toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
    });
    const signal = createSosSupportSignal({
      patientId: state.patient.id,
      patientName: state.patient.name,
      professionalId: pro.id,
      professionalName: pro.name,
      createdAtLabel: `Hoje · ${nowTime}`,
      quietHoursActive,
      noteSummary: payload.noteSummary,
    });

    setState((prev) => ({
      ...prev,
      sosSignals: [signal, ...prev.sosSignals],
      alerts: [
        {
          id: `al-sos-${Date.now()}`,
          patientId: prev.patient.id,
          patientName: prev.patient.name,
          title: 'Sinalização Ética de Apoio (SOS)',
          detail: signal.noteSummary
            ? `${prev.patient.name} pediu sinalização de apoio (${signal.createdAtLabel}): "${signal.noteSummary}"`
            : `${prev.patient.name} enviou uma sinalização ética de apoio (${signal.createdAtLabel}).`,
          timeAgo: 'Agora mesmo',
          tone: 'peach',
          read: false,
        },
        ...prev.alerts,
      ],
      privacyAuditLog: appendPrivacyAuditLog(prev.privacyAuditLog, {
        patientId: prev.patient.id,
        professionalId: pro.id,
        professionalName: pro.name,
        professionalRole: pro.role,
        scopeAccessed: 'clinical_record',
        actionSummary: `Paciente enviou sinalização ética de apoio (SOS opt-in) para ${pro.name}.`,
        dateTimeLabel: signal.createdAtLabel,
      }),
    }));

    return { ok: true, quietHoursActive };
  };

  const markSosSignalSeen = (signalId: string) => {
    setState((prev) => ({
      ...prev,
      sosSignals: prev.sosSignals.map((s) =>
        s.id === signalId ? { ...s, status: 'visto' } : s,
      ),
    }));
  };

  const sendEthicalContactRequest = (payload: {
    professionalId: string;
    patientBasicContact: string;
    optionalInitialMessage?: string;
  }) => {
    const pro = state.professionals.find((p) => p.id === payload.professionalId);
    if (!pro) {
      return { ok: false, error: 'Profissional não encontrado.' };
    }
    const result = createEthicalContactRequest({
      patientId: state.patient.id,
      patientName: state.patient.name,
      patientBasicContact: payload.patientBasicContact,
      professional: pro,
      optionalInitialMessage: payload.optionalInitialMessage,
      existingRequests: state.ethicalContactRequests,
    });
    if (!result.ok || !result.request) {
      return result;
    }
    setState((prev) => ({
      ...prev,
      ethicalContactRequests: [result.request!, ...prev.ethicalContactRequests],
    }));
    return result;
  };

  const respondToEthicalContactRequest = (
    requestId: string,
    decision: 'aceito' | 'recusado' | 'cancelado',
  ) => {
    setState((prev) => {
      const target = prev.ethicalContactRequests.find((r) => r.id === requestId);
      if (!target) return prev;
      const updatedRequests = prev.ethicalContactRequests.map((r) =>
        r.id === requestId ? { ...r, status: decision } : r,
      );

      if (decision !== 'aceito') {
        return {
          ...prev,
          ethicalContactRequests: updatedRequests,
        };
      }

      const nextLinks = buildLinkAfterExplicitAcceptance({
        professionalId: target.professionalId,
        existingLinks: prev.links,
        defaultPermissions: DEFAULT_PRIVACY_PERMISSIONS,
        linkedSince: 'Hoje',
      });

      const notification: PatientNotification = {
        id: `notif-contact-${Date.now()}`,
        title: `Contato aceito por ${target.professionalName}`,
        message:
          'Seu pedido de contato foi aceito. Ajuste os escopos de compartilhamento em Privacidade & Vínculos.',
        timeLabel: 'Agora mesmo',
        read: false,
        kind: 'system',
      };

      return {
        ...prev,
        ethicalContactRequests: updatedRequests,
        links: nextLinks,
        patientNotifications: [notification, ...prev.patientNotifications],
      };
    });
  };

  const generateBilateralInvite = (payload: {
    direction: BilateralInviteDirection;
    targetName?: string;
    targetContact?: string;
  }) => {
    const isProSender = payload.direction === 'profissional_para_paciente';
    const created = createBilateralInvite({
      direction: payload.direction,
      senderId: isProSender ? 'pro-camila' : state.patient.id,
      senderName: isProSender ? state.activeProfessionalName : state.patient.name,
      senderRoleLabel: isProSender ? state.activeProfessionalRole : 'Paciente',
      senderRegistryCode: isProSender ? state.activeProfessionalRegistry : undefined,
      targetName: payload.targetName,
      targetContact: payload.targetContact,
      existingInvites: state.bilateralInvites,
    });
    setState((prev) => ({
      ...prev,
      bilateralInvites: [created, ...prev.bilateralInvites],
    }));
    return created;
  };

  const acceptBilateralInvite = (inviteId: string, accepterRole: UserRole) => {
    const target = state.bilateralInvites.find((inv) => inv.id === inviteId);
    if (!target) {
      return { ok: false, reason: 'Convite não encontrado.' };
    }
    if (!canRoleAcceptBilateralInvite(target, accepterRole)) {
      return {
        ok: false,
        reason: 'Este convite requer o aceite explícito da outra parte antes de criar vínculo.',
      };
    }

    setState((prev) => {
      const updatedInvites = prev.bilateralInvites.map((inv) =>
        inv.id === inviteId
          ? { ...inv, status: 'aceito' as const, acceptedAtLabel: 'Agora mesmo' }
          : inv,
      );

      const professionalIdToLink =
        target.direction === 'profissional_para_paciente' ? target.senderId : 'pro-camila';

      const nextLinks = buildLinkAfterExplicitAcceptance({
        professionalId: professionalIdToLink,
        existingLinks: prev.links,
        defaultPermissions: DEFAULT_PRIVACY_PERMISSIONS,
        linkedSince: 'Hoje',
      });

      const auditEntry = appendPrivacyAuditLog(prev.privacyAuditLog, {
        patientId: prev.patient.id,
        professionalId: professionalIdToLink,
        professionalName:
          target.direction === 'profissional_para_paciente'
            ? target.senderName
            : prev.activeProfessionalName,
        professionalRole:
          target.direction === 'profissional_para_paciente'
            ? target.senderRoleLabel
            : prev.activeProfessionalRole,
        scopeAccessed: 'clinical_record',
        actionSummary: `Aceite bilateral explícito confirmado via convite ${target.code}.`,
        dateTimeLabel: 'Agora mesmo',
      });

      return {
        ...prev,
        bilateralInvites: updatedInvites,
        links: nextLinks,
        privacyAuditLog: auditEntry,
      };
    });

    return { ok: true, partnerName: target.senderName };
  };

  const declineBilateralInvite = (inviteId: string) => {
    setState((prev) => ({
      ...prev,
      bilateralInvites: prev.bilateralInvites.map((inv) =>
        inv.id === inviteId ? { ...inv, status: 'recusado' as const } : inv,
      ),
    }));
  };

  const loginAsRole = (role: UserRole, customName?: string) => {
    if (customName?.trim()) {
      setState((prev) =>
        role === 'paciente'
          ? { ...prev, patient: { ...prev.patient, name: customName.trim() } }
          : { ...prev, activeProfessionalName: customName.trim() },
      );
    }
    setActiveRole(role);
    setWorkspace(role);
    setIsAuthenticated(true);
  };

  const logout = () => {
    setIsAuthenticated(false);
  };

  const resetDemo = () => {
    setState(createInitialState());
    clearCachedSnapshot();
  };

  const dataContextValue = useMemo<PersonappDataContextValue>(
    () => ({
      state,
      isAuthenticated,
      activeRole,
      loginAsRole,
      logout,
      simulatedOffline,
      setSimulatedOffline,
      logTodayMood,
      toggleChecklistItem,
      answerQuizQuestion,
      completeTask,
      completeInteractiveActivity,
      syncOfflineQueue,
      assignNewTask,
      requestProfessionalLink,
      togglePrivacyPermission,
      revokeProfessionalLink,
      recordClinicalRecordAccess,
      markAlertRead,
      toggleFinancialStatus,
      addClinicalNote,
      sendChatMessage,
      completeOnboarding,
      activeAnamnesisModal,
      openAnamnesisModal,
      closeAnamnesisModal,
      skipBaseAnamnesis,
      submitAnamnesis,
      dispatchCustomAnamnesis,
      dispatchStandardizedScale,
      recordClinicalScaleEntry,
      generateClinicalDocument,
      markPatientNotificationRead,
      updateSessionPolicy,
      updateAvailabilityConfig,
      bookSelfScheduledSession,
      rescheduleClinicalSession,
      respondToRescheduleRequest,
      setSessionModality,
      confirmSessionSlot,
      startClinicalSession,
      updateSessionDraftNotes,
      finishClinicalSession,
      markPatientWalletViewed,
      markSessionNoShow,
      confirmPatientSessionCheckout,
      settlePatientOverdueDebt,
      updateTaxProfile,
      addClinicExpense,
      removeClinicExpense,
      issueFiscalDocument,
      issueBatchFiscalDocuments,
      purchasePatientPackage,
      payFinancialRecordWithMethod,
      sendSmartChatMessage,
      saveTextToNextSessionNotebook,
      interactWithSmartChatCard,
      toggleSmartChatOutOfOffice,
      logHiddenChatMinutes,
      addQuickReplyTemplate,
      removeQuickReplyTemplate,
      suggestExtendedSupportUpgrade,
      convertSmartChatMessageToTask,
      createDiaryNote,
      saveReflectionToDiaryNote,
      updateDiaryNote,
      deleteDiaryNote,
      toggleShareDiaryNoteWithProfessional,
      convertSharedDiaryNoteToPlanTask,
      sendEthicalSosSignal,
      markSosSignalSeen,
      sendEthicalContactRequest,
      respondToEthicalContactRequest,
      generateBilateralInvite,
      acceptBilateralInvite,
      declineBilateralInvite,
      resetDemo,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      state,
      isAuthenticated,
      activeRole,
      simulatedOffline,
      activeAnamnesisModal,
    ],
  );

  return (
    <PersonappDataContext.Provider value={dataContextValue}>
      {children}
    </PersonappDataContext.Provider>
  );
}

export function PersonappProvider({ children }: { children: React.ReactNode }) {
  return (
    <NavigationProvider>
      <PersonappDataProvider>{children}</PersonappDataProvider>
    </NavigationProvider>
  );
}

export function usePersonappData(): PersonappDataContextValue {
  const ctx = useContext(PersonappDataContext);
  if (!ctx) throw new Error('usePersonappData must be used inside PersonappProvider');
  return ctx;
}

export function usePersonapp(): PersonappContextValue {
  const data = usePersonappData();
  const nav = useNavigation();
  return useMemo(() => ({ ...data, ...nav }), [data, nav]);
}
