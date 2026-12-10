import type {
  ActivityBlock,
  ActivityBlockResponse,
  ActivityInsightVaultItem,
  AnamnesisAnswer,
  AnamnesisQuestion,
  AnamnesisRequest,
  AnamnesisSubmission,
  ChatMessage,
  ClinicalDocument,
  ClinicalNote,
  CredentialVerificationStatus,
  ExpressionModality,
  FinancialSessionRecord,
  MoodEntry,
  OfflineActivityQueueItem,
  PatientNotification,
  PatientSummary,
  PatientTask,
  PrivacyAuditLogEntry,
  PrivacyAuditScope,
  PrivacyPermissions,
  ProfessionalLink,
  ProfessionalProfile,
  UserRole,
} from './types';

export interface AdherenceStats {
  total: number;
  completed: number;
  pending: number;
  percentage: number;
  earnedXp: number;
}

export function calculateAdherenceStats(tasks: PatientTask[]): AdherenceStats {
  const total = tasks.length;
  if (total === 0) {
    return { total: 0, completed: 0, pending: 0, percentage: 0, earnedXp: 0 };
  }
  const completedTasks = tasks.filter((t) => t.status === 'concluida');
  const completed = completedTasks.length;
  const pending = total - completed;
  const percentage = Math.round((completed / total) * 100);
  const earnedXp = completedTasks.reduce((sum, task) => sum + task.xpReward, 0);
  return { total, completed, pending, percentage, earnedXp };
}

export interface FinancialSummary {
  totalPaid: number;
  totalPending: number;
  totalOverdue: number;
  countPaid: number;
  countPending: number;
  countOverdue: number;
}

export function calculateFinancialSummary(
  records: FinancialSessionRecord[],
): FinancialSummary {
  return records.reduce<FinancialSummary>(
    (acc, rec) => {
      if (rec.status === 'pago') {
        acc.totalPaid += rec.amount;
        acc.countPaid += 1;
      } else if (rec.status === 'pendente') {
        acc.totalPending += rec.amount;
        acc.countPending += 1;
      } else {
        acc.totalOverdue += rec.amount;
        acc.countOverdue += 1;
      }
      return acc;
    },
    {
      totalPaid: 0,
      totalPending: 0,
      totalOverdue: 0,
      countPaid: 0,
      countPending: 0,
      countOverdue: 0,
    },
  );
}

export const DEFAULT_PRIVACY_PERMISSIONS: PrivacyPermissions = {
  shareMoodHistory: true,
  shareActivities: true,
  shareSharedDiaryEntries: false,
  shareAnamnesis: true,
  sosSafetyAlertOptIn: false,
};

export function normalizePrivacyPermissions(
  raw?: Partial<PrivacyPermissions> & {
    shareMoodAndSleep?: boolean;
    shareJournal?: boolean;
  },
): PrivacyPermissions {
  if (!raw) return { ...DEFAULT_PRIVACY_PERMISSIONS };
  return {
    shareMoodHistory:
      typeof raw.shareMoodHistory === 'boolean'
        ? raw.shareMoodHistory
        : typeof raw.shareMoodAndSleep === 'boolean'
          ? raw.shareMoodAndSleep
          : DEFAULT_PRIVACY_PERMISSIONS.shareMoodHistory,
    shareActivities:
      typeof raw.shareActivities === 'boolean'
        ? raw.shareActivities
        : DEFAULT_PRIVACY_PERMISSIONS.shareActivities,
    shareSharedDiaryEntries:
      typeof raw.shareSharedDiaryEntries === 'boolean'
        ? raw.shareSharedDiaryEntries
        : typeof raw.shareJournal === 'boolean'
          ? raw.shareJournal
          : DEFAULT_PRIVACY_PERMISSIONS.shareSharedDiaryEntries,
    shareAnamnesis:
      typeof raw.shareAnamnesis === 'boolean'
        ? raw.shareAnamnesis
        : DEFAULT_PRIVACY_PERMISSIONS.shareAnamnesis,
    sosSafetyAlertOptIn:
      typeof raw.sosSafetyAlertOptIn === 'boolean'
        ? raw.sosSafetyAlertOptIn
        : DEFAULT_PRIVACY_PERMISSIONS.sosSafetyAlertOptIn,
  };
}

export interface VisibleClinicalSnapshot {
  moodEntries: MoodEntry[];
  moodRestricted: boolean;
  journalRestricted: boolean;
  activities: PatientTask[];
  activitiesRestricted: boolean;
  anamnesisRestricted: boolean;
  sosSafetyAlertOptIn: boolean;
}

export function getVisibleClinicalData(
  moodEntries: MoodEntry[],
  tasks: PatientTask[],
  link: ProfessionalLink | undefined,
): VisibleClinicalSnapshot {
  if (!link || link.status !== 'ativo') {
    return {
      moodEntries: [],
      moodRestricted: true,
      journalRestricted: true,
      activities: [],
      activitiesRestricted: true,
      anamnesisRestricted: true,
      sosSafetyAlertOptIn: false,
    };
  }

  const perms = normalizePrivacyPermissions(link.permissions);
  return {
    moodEntries: perms.shareMoodHistory ? moodEntries : [],
    moodRestricted: !perms.shareMoodHistory,
    journalRestricted: !perms.shareSharedDiaryEntries,
    activities: perms.shareActivities ? tasks : [],
    activitiesRestricted: !perms.shareActivities,
    anamnesisRestricted: !perms.shareAnamnesis,
    sosSafetyAlertOptIn: perms.sosSafetyAlertOptIn,
  };
}

export function buildClinicalPatientBundle(params: {
  selectedPatientId: string;
  primaryPatient: PatientSummary;
  rosterPatients: PatientSummary[];
  primaryTasks: PatientTask[];
  secondaryTasks: PatientTask[];
  primaryMoods: MoodEntry[];
  secondaryMoods: Record<string, MoodEntry[]>;
  notes: ClinicalNote[];
  documents: ClinicalDocument[];
  primaryLink: ProfessionalLink | undefined;
}): {
  patient: PatientSummary;
  tasks: PatientTask[];
  moods: MoodEntry[];
  notes: ClinicalNote[];
  documents: ClinicalDocument[];
  clinicalSnapshot: VisibleClinicalSnapshot;
} {
  const isPrimary = params.selectedPatientId === params.primaryPatient.id;
  const patient =
    (isPrimary
      ? params.primaryPatient
      : params.rosterPatients.find((p) => p.id === params.selectedPatientId)) ??
    params.primaryPatient;

  const tasks = isPrimary
    ? params.primaryTasks
    : params.secondaryTasks.filter((t) => t.patientId === patient.id);

  const moods = isPrimary
    ? params.primaryMoods
    : params.secondaryMoods[patient.id] ?? [];

  const activeLink: ProfessionalLink | undefined = isPrimary
    ? params.primaryLink
    : {
        professionalId: 'pro-camila',
        status: 'ativo',
        linkedSince: '01 Nov 2026',
        permissions: {
          shareMoodHistory: true,
          shareActivities: true,
          shareSharedDiaryEntries: true,
          shareAnamnesis: true,
          sosSafetyAlertOptIn: false,
        },
      };

  return {
    patient,
    tasks,
    moods,
    notes: params.notes.filter((n) => n.patientId === patient.id),
    documents: params.documents.filter((d) => d.patientId === patient.id),
    clinicalSnapshot: getVisibleClinicalData(moods, tasks, activeLink),
  };
}

export function filterProfessionals(
  professionals: ProfessionalProfile[],
  query: string,
  roleFilter: 'todos' | 'Psicólogo(a)' | 'Psiquiatra',
): ProfessionalProfile[] {
  const normalizedQuery = query.trim().toLowerCase();
  return professionals.filter((pro) => {
    const matchesRole = roleFilter === 'todos' || pro.role === roleFilter;
    if (!matchesRole) return false;
    if (!normalizedQuery) return true;
    const haystack = `${pro.name} ${pro.specialty} ${pro.approach} ${pro.registryCode}`.toLowerCase();
    return haystack.includes(normalizedQuery);
  });
}

export function completeTaskInList(
  tasks: PatientTask[],
  taskId: string,
  journalResponse?: string,
): { updatedTasks: PatientTask[]; completedTask: PatientTask | null } {
  let completedTask: PatientTask | null = null;
  const updatedTasks = tasks.map((task) => {
    if (task.id !== taskId) return task;
    const nextChecklist = task.checklist
      ? task.checklist.map((item) => ({ ...item, done: true }))
      : undefined;
    const updated: PatientTask = {
      ...task,
      status: 'concluida',
      checklist: nextChecklist,
      journalResponse: journalResponse ?? task.journalResponse,
      completedAt: 'Agora mesmo',
    };
    completedTask = updated;
    return updated;
  });
  return { updatedTasks, completedTask };
}

export function toggleChecklistItemInList(
  tasks: PatientTask[],
  taskId: string,
  itemId: string,
): PatientTask[] {
  return tasks.map((task) => {
    if (task.id !== taskId || !task.checklist) return task;
    const nextChecklist = task.checklist.map((item) =>
      item.id === itemId ? { ...item, done: !item.done } : item,
    );
    const anyDone = nextChecklist.some((i) => i.done);
    const allDone = nextChecklist.every((i) => i.done);
    return {
      ...task,
      checklist: nextChecklist,
      status: allDone ? 'concluida' : anyDone ? 'em_andamento' : 'pendente',
      completedAt: allDone ? 'Agora mesmo' : undefined,
    };
  });
}

export function toggleLinkPermission(
  links: ProfessionalLink[],
  professionalId: string,
  permissionKey: keyof PrivacyPermissions,
): ProfessionalLink[] {
  return links.map((link) => {
    if (link.professionalId !== professionalId) return link;
    const normalized = normalizePrivacyPermissions(link.permissions);
    return {
      ...link,
      permissions: {
        ...normalized,
        [permissionKey]: !normalized[permissionKey],
      },
    };
  });
}

export interface CredentialStatusDisplayInfo {
  status: CredentialVerificationStatus;
  label: string;
  tone: 'verified' | 'under_review' | 'pending';
}

export function getProfessionalCredentialStatusInfo(input: {
  credentialStatus?: CredentialVerificationStatus;
  credentialVerifiedAt?: string;
}): CredentialStatusDisplayInfo {
  const status: CredentialVerificationStatus = input.credentialStatus ?? 'pending';
  if (status === 'verified') {
    const datePart = input.credentialVerifiedAt?.trim() || '12/10/2026';
    return {
      status: 'verified',
      label: `Registro CRP/CRM conferido em ${datePart}`,
      tone: 'verified',
    };
  }
  if (status === 'under_review') {
    return {
      status: 'under_review',
      label: 'Documentação em análise pela equipe Personapp',
      tone: 'under_review',
    };
  }
  return {
    status: 'pending',
    label: 'Conferência pendente',
    tone: 'pending',
  };
}

export function appendPrivacyAuditLog(
  existing: PrivacyAuditLogEntry[],
  entry: Omit<PrivacyAuditLogEntry, 'id'>,
  maxEntries: number = 25,
): PrivacyAuditLogEntry[] {
  const latest = existing[0];
  if (
    latest &&
    latest.patientId === entry.patientId &&
    latest.professionalId === entry.professionalId &&
    latest.actionSummary === entry.actionSummary &&
    latest.dateTimeLabel === entry.dateTimeLabel
  ) {
    return existing;
  }

  const created: PrivacyAuditLogEntry = {
    id: `audit-${Date.now()}-${existing.length + 1}`,
    ...entry,
  };
  return [created, ...existing].slice(0, maxEntries);
}

export function describeAuthorizedClinicalScopes(
  permissions: PrivacyPermissions,
): { scopeAccessed: PrivacyAuditScope; summaryText: string } | null {
  const normalized = normalizePrivacyPermissions(permissions);
  const enabledLabels: string[] = [];
  if (normalized.shareMoodHistory) enabledLabels.push('histórico de humor');
  if (normalized.shareActivities) enabledLabels.push('resumo de atividades');
  if (normalized.shareSharedDiaryEntries) enabledLabels.push('notas compartilhadas do diário');
  if (normalized.shareAnamnesis) enabledLabels.push('anamnese base');

  if (enabledLabels.length === 0) return null;

  const primaryScope: PrivacyAuditScope = normalized.shareActivities
    ? 'activities'
    : normalized.shareMoodHistory
      ? 'mood'
      : normalized.shareAnamnesis
        ? 'anamnesis'
        : 'diary';

  const summaryText =
    enabledLabels.length === 1
      ? `visualizou seu ${enabledLabels[0]}`
      : `visualizou ${enabledLabels.slice(0, 2).join(' e ')}`;

  return { scopeAccessed: primaryScope, summaryText };
}

export type AuthValidationField =
  | 'name'
  | 'email'
  | 'password'
  | 'confirmPassword'
  | 'registryCode'
  | 'privacyAccepted';

export type SocialAuthProvider = 'google' | 'apple';
export type AuthProviderType = 'email' | SocialAuthProvider;
export type SignupStep = 1 | 2 | 3;

export interface AuthValidationResult {
  valid: boolean;
  field?: AuthValidationField;
  error?: string;
}

export function validateLoginInput(input: {
  email: string;
  password: string;
}): AuthValidationResult {
  const email = input.email.trim();
  const password = input.password.trim();
  if (!email || !email.includes('@')) {
    return { valid: false, field: 'email', error: 'Informe um e-mail válido para entrar.' };
  }
  if (password.length < 4) {
    return {
      valid: false,
      field: 'password',
      error: 'Informe sua senha (mínimo 4 caracteres).',
    };
  }
  return { valid: true };
}

export function validatePasswordResetInput(emailRaw: string): AuthValidationResult {
  const email = emailRaw.trim();
  if (!email || !email.includes('@')) {
    return {
      valid: false,
      field: 'email',
      error: 'Informe um e-mail válido para recuperar o acesso.',
    };
  }
  return { valid: true };
}

export function validateSignupStep(
  step: SignupStep,
  input: {
    profileType: 'paciente' | 'profissional';
    authProvider?: AuthProviderType;
    name: string;
    email: string;
    password: string;
    confirmPassword?: string;
    registryCode?: string;
    privacyAccepted: boolean;
  },
): AuthValidationResult {
  const provider = input.authProvider ?? 'email';

  if (step === 1) {
    if (!input.name.trim()) {
      return { valid: false, field: 'name', error: 'Informe seu nome completo.' };
    }
    const email = input.email.trim();
    if (!email || !email.includes('@')) {
      return { valid: false, field: 'email', error: 'Informe um e-mail válido para continuar.' };
    }
    return { valid: true };
  }

  if (step === 2) {
    if (input.profileType === 'profissional' && !input.registryCode?.trim()) {
      return {
        valid: false,
        field: 'registryCode',
        error: 'Informe seu número de registro profissional (CRP ou CRM).',
      };
    }
    return { valid: true };
  }

  // Step 3: Security (when email signup) + explicit LGPD consent (always required)
  if (provider === 'email') {
    if (input.password.trim().length < 4) {
      return {
        valid: false,
        field: 'password',
        error: 'Crie uma senha com pelo menos 4 caracteres.',
      };
    }
    if (
      typeof input.confirmPassword === 'string' &&
      input.confirmPassword.trim() !== input.password.trim()
    ) {
      return {
        valid: false,
        field: 'confirmPassword',
        error: 'As senhas informadas não conferem.',
      };
    }
  }

  if (!input.privacyAccepted) {
    return {
      valid: false,
      field: 'privacyAccepted',
      error: 'Leia e confirme os Termos de Uso e a Política de Privacidade para continuar.',
    };
  }

  return { valid: true };
}

export function validateSignupInput(input: {
  profileType: 'paciente' | 'profissional';
  authProvider?: AuthProviderType;
  name: string;
  email: string;
  password: string;
  confirmPassword?: string;
  registryCode?: string;
  privacyAccepted: boolean;
}): AuthValidationResult {
  const step1 = validateSignupStep(1, input);
  if (!step1.valid) return step1;
  const step2 = validateSignupStep(2, input);
  if (!step2.valid) return step2;
  return validateSignupStep(3, input);
}

export function shouldTriggerAnamnesisGate(params: {
  isAuthenticated: boolean;
  activeRole: UserRole;
  anamnesisCompleted: boolean;
  anamnesisSkipped: boolean;
  bypassAutostart?: boolean;
}): boolean {
  if (!params.isAuthenticated) return false;
  if (params.activeRole !== 'paciente') return false;
  if (params.bypassAutostart) return false;
  return !params.anamnesisCompleted && !params.anamnesisSkipped;
}

export function getPendingAnamnesisRequests(
  requests: AnamnesisRequest[],
  patientId: string,
): AnamnesisRequest[] {
  return requests.filter((r) => r.patientId === patientId && r.status === 'pendente');
}

export function getPatientAnamnesisHistory(
  history: AnamnesisSubmission[],
  patientId: string,
): AnamnesisSubmission[] {
  return history.filter((item) => item.patientId === patientId);
}

export function validateAnamnesisResponses(
  questions: AnamnesisQuestion[],
  valuesById: Record<string, string | string[] | number | boolean | undefined>,
): AuthValidationResult {
  for (const q of questions) {
    if (!q.required) continue;
    const val = valuesById[q.id];
    if (val === undefined || val === null) {
      return { valid: false, error: `Responda à pergunta: "${q.prompt}"` };
    }
    if (typeof val === 'string' && !val.trim()) {
      return { valid: false, error: `Preencha a resposta para: "${q.prompt}"` };
    }
    if (Array.isArray(val) && val.length === 0) {
      return { valid: false, error: `Selecione pelo menos uma opção em: "${q.prompt}"` };
    }
  }
  return { valid: true };
}

export function recordAnamnesisSubmission(params: {
  patientId: string;
  kind: 'base' | 'custom';
  title: string;
  answers: AnamnesisAnswer[];
  dateLabel: string;
  history: AnamnesisSubmission[];
  requests: AnamnesisRequest[];
  requestId?: string;
  requestedById?: string;
  requestedByName?: string;
}): {
  submission: AnamnesisSubmission;
  nextHistory: AnamnesisSubmission[];
  nextRequests: AnamnesisRequest[];
  xpEarned: number;
} {
  const sameKindCount = params.history.filter(
    (h) => h.patientId === params.patientId && h.kind === params.kind,
  ).length;

  const submission: AnamnesisSubmission = {
    id: `anam-${Date.now()}-${sameKindCount + 1}`,
    patientId: params.patientId,
    kind: params.kind,
    title: params.title,
    version: sameKindCount + 1,
    completedAtLabel: params.dateLabel,
    requestedById: params.requestedById,
    requestedByName: params.requestedByName,
    requestId: params.requestId,
    answers: params.answers,
  };

  const targetRequest = params.requestId
    ? params.requests.find((r) => r.id === params.requestId)
    : undefined;

  const nextRequests = params.requestId
    ? params.requests.map((r) =>
        r.id === params.requestId ? { ...r, status: 'concluida' as const } : r,
      )
    : params.requests;

  return {
    submission,
    nextHistory: [submission, ...params.history],
    nextRequests,
    xpEarned: targetRequest?.xpReward ?? (params.kind === 'base' ? 80 : 60),
  };
}

export function createCustomAnamnesisDispatch(params: {
  patientId: string;
  professionalId: string;
  professionalName: string;
  professionalRole: string;
  title: string;
  subtitle: string;
  questions: AnamnesisQuestion[];
  createdAtLabel: string;
  timeLabel: string;
}): {
  request: AnamnesisRequest;
  notification: PatientNotification;
  chatMessage: ChatMessage;
} {
  const reqId = `req-anam-${Date.now()}`;
  const request: AnamnesisRequest = {
    id: reqId,
    patientId: params.patientId,
    professionalId: params.professionalId,
    professionalName: params.professionalName,
    professionalRole: params.professionalRole,
    title: params.title.trim(),
    subtitle: params.subtitle.trim() || 'Etapa personalizada enviada pelo especialista',
    createdAtLabel: params.createdAtLabel,
    dueLabel: 'Missão Prioritária',
    xpReward: 60,
    status: 'pendente',
    questions: params.questions,
  };

  const notification: PatientNotification = {
    id: `notif-${Date.now()}`,
    title: 'Nova etapa de anamnese',
    message: `${params.professionalName} enviou uma nova etapa de anamnese para você`,
    timeLabel: params.createdAtLabel,
    read: false,
    kind: 'anamnesis_request',
    relatedRequestId: reqId,
  };

  const chatMessage: ChatMessage = {
    id: `msg-anam-${Date.now()}`,
    senderRole: 'profissional',
    senderName: params.professionalName,
    text: `${params.professionalName} enviou uma nova etapa de anamnese para você: "${request.title}". Você pode responder pela Missão Prioritária na sua Trilha.`,
    timestamp: params.timeLabel,
  };

  return { request, notification, chatMessage };
}

export function resolveTaskBlocks(task: PatientTask): ActivityBlock[] {
  if (task.blocks && task.blocks.length > 0) {
    return task.blocks;
  }

  if (task.kind === 'checklist' && task.checklist && task.checklist.length > 0) {
    return [
      {
        id: `${task.id}-chk`,
        type: 'checklist_step',
        title: task.title,
        prompt: task.description,
        buddyHint: 'Marque os passos conforme fizer sentido para o seu ritmo hoje.',
        options: task.checklist.map((c) => c.label),
      },
      {
        id: `${task.id}-exp`,
        type: 'free_expression',
        title: 'Como foi praticar?',
        prompt: 'Se quiser, grave um áudio rápido, envie uma foto ou anote uma percepção.',
        buddyHint: 'Você decide o formato mais leve agora.',
        allowAudio: true,
        allowPhoto: true,
        allowText: true,
      },
    ];
  }

  if (task.kind === 'quiz' && task.quiz && task.quiz.length > 0) {
    return task.quiz.map((q, idx) => ({
      id: q.id,
      type: 'quick_quiz',
      title: `Passo ${idx + 1}`,
      prompt: q.prompt,
      buddyHint: 'Um passo de cada vez — sem pressa.',
      options: ['Sim', 'Não'],
    }));
  }

  if (task.kind === 'breathing') {
    return [
      {
        id: `${task.id}-br`,
        type: 'breathing_guide',
        title: task.title,
        prompt: task.description,
        buddyHint: 'Solte os ombros e acompanhe o círculo suavemente.',
        durationSeconds: (task.durationMinutes ?? 3) * 60,
      },
    ];
  }

  return [
    {
      id: `${task.id}-free`,
      type: 'free_expression',
      title: task.title,
      prompt: task.journalPrompt || task.description,
      buddyHint: 'Você pode desabafar em áudio, foto ou texto curto.',
      allowAudio: true,
      allowPhoto: true,
      allowText: true,
    },
  ];
}

export function reorderActivityBlocks(
  blocks: ActivityBlock[],
  fromIndex: number,
  toIndex: number,
): ActivityBlock[] {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= blocks.length ||
    toIndex >= blocks.length ||
    fromIndex === toIndex
  ) {
    return blocks;
  }
  const next = [...blocks];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

export interface NonPunitiveProgress {
  completedDaysThisWeek: number;
  weeklyGoalDays: number;
  percentage: number;
  encouragementMessage: string;
  resumptionNote: string;
}

export function calculateNonPunitiveProgress(params: {
  vaultItems: ActivityInsightVaultItem[];
  tasks: PatientTask[];
  weeklyGoalDays?: number;
}): NonPunitiveProgress {
  const goal = params.weeklyGoalDays ?? 5;
  const completedTasksCount = params.tasks.filter((t) => t.status === 'concluida').length;
  const uniqueDates = new Set(params.vaultItems.map((v) => v.completedAtIso.slice(0, 10)));
  const rawDays = Math.max(uniqueDates.size, Math.min(goal, completedTasksCount + 1));
  const completedDaysThisWeek = Math.min(goal, Math.max(1, rawDays));
  const percentage = Math.round((completedDaysThisWeek / goal) * 100);

  return {
    completedDaysThisWeek,
    weeklyGoalDays: goal,
    percentage,
    encouragementMessage: `Você completou ${completedDaysThisWeek} de ${goal} dias desta semana, ótimo passo!`,
    resumptionNote:
      'Seu progresso acumulado nunca zera: cada pausa é acolhida e toda retomada conta.',
  };
}

export function buildActivityCompletionInsights(params: {
  patientId: string;
  task: PatientTask;
  responses: ActivityBlockResponse[];
  completedAtLabel: string;
  completedAtIso: string;
}): ActivityInsightVaultItem {
  const triggersOrChoices = params.responses.reduce(
    (sum, r) => sum + (r.selectedChoices?.length ?? 0),
    0,
  );
  const audioCount = params.responses.filter((r) => Boolean(r.audio)).length;
  const photoCount = params.responses.filter((r) => Boolean(r.photo)).length;
  const sliderValues = params.responses
    .map((r) => r.sliderValue)
    .filter((v): v is number => typeof v === 'number');
  const flippedCards = params.responses.filter((r) => r.cardFlipped).length;

  let headlineInsight = `Você concluiu ${params.responses.length} passo(s) com atenção plena hoje`;
  if (triggersOrChoices > 0) {
    headlineInsight = `Você identificou ${triggersOrChoices} ponto(s)-chave hoje`;
  } else if (audioCount > 0 && photoCount > 0) {
    headlineInsight = 'Você combinou voz e imagem para expressar seu momento hoje';
  } else if (audioCount > 0) {
    headlineInsight = `Você registrou ${audioCount} desabafo(s) em áudio com transcrição automática`;
  } else if (photoCount > 0) {
    headlineInsight = `Você anexou ${photoCount} registro(s) visual(is) do seu dia`;
  } else if (sliderValues.length > 0) {
    headlineInsight = `Você mapeou sua intensidade emocional em ${sliderValues[sliderValues.length - 1]}/10`;
  }

  const highlights: string[] = [];
  if (triggersOrChoices > 0) {
    highlights.push(`${triggersOrChoices} fator(es)/gatilho(s) mapeado(s)`);
  }
  if (audioCount > 0) {
    highlights.push(`${audioCount} áudio(s) transcrito(s) automaticamente para sua terapeuta`);
  }
  if (photoCount > 0) {
    highlights.push(`${photoCount} foto(s) anexada(s) ao registro da sessão`);
  }
  if (sliderValues.length > 0) {
    highlights.push(`Termômetro emocional registrado: ${sliderValues[sliderValues.length - 1]}/10`);
  }
  if (flippedCards > 0) {
    highlights.push(`${flippedCards} carta(s) reflexiva(s) explorada(s)`);
  }
  if (highlights.length === 0) {
    highlights.push('Ritmo respeitado sem pressão — avanço salvo no seu cofre');
  }

  let preferredModality: ExpressionModality = 'text';
  if (audioCount > 0) preferredModality = 'audio';
  else if (photoCount > 0) preferredModality = 'photo';
  else if (sliderValues.length > 0) preferredModality = 'slider';
  else if (flippedCards > 0) preferredModality = 'card';

  const latestHour =
    params.responses[params.responses.length - 1]?.answeredHour ??
    new Date(params.completedAtIso).getHours();

  return {
    id: `vault-${Date.now()}`,
    patientId: params.patientId,
    taskId: params.task.id,
    taskTitle: params.task.title,
    completedAtLabel: params.completedAtLabel,
    completedAtIso: params.completedAtIso,
    interactionHour: latestHour,
    headlineInsight,
    highlights,
    preferredModality,
    xpEarned: params.task.xpReward,
    responses: params.responses,
  };
}

export interface ProfessionalEngagementInsights {
  totalSubmissions: number;
  peakPeriodLabel: string;
  preferredFormatLabel: string;
  formatBreakdown: {
    audio: number;
    text: number;
    photo: number;
    sliderAndQuiz: number;
  };
  sliderTrend: Array<{ label: string; value: number }>;
  sessionMaterials: Array<{
    vaultId: string;
    taskTitle: string;
    completedAtLabel: string;
    headlineInsight: string;
    responses: ActivityBlockResponse[];
  }>;
}

export function computeProfessionalEngagementInsights(
  vaultItems: ActivityInsightVaultItem[],
  patientId: string,
): ProfessionalEngagementInsights {
  const items = vaultItems.filter((item) => item.patientId === patientId);
  const allResponses = items.flatMap((i) => i.responses);

  let audio = 0;
  let text = 0;
  let photo = 0;
  let sliderAndQuiz = 0;

  for (const resp of allResponses) {
    if (resp.audio) audio += 1;
    if (resp.photo) photo += 1;
    if (resp.textValue && resp.textValue.trim().length > 0) text += 1;
    if (typeof resp.sliderValue === 'number' || (resp.selectedChoices?.length ?? 0) > 0) {
      sliderAndQuiz += 1;
    }
  }

  const buckets = { manha: 0, tarde: 0, noite: 0 };
  for (const item of items) {
    const h = item.interactionHour;
    if (h >= 5 && h < 12) buckets.manha += 1;
    else if (h >= 12 && h < 18) buckets.tarde += 1;
    else buckets.noite += 1;
  }

  let peakPeriodLabel = 'Sem registros ainda';
  if (items.length > 0) {
    if (buckets.noite >= buckets.tarde && buckets.noite >= buckets.manha) {
      peakPeriodLabel = 'Noite (18h–23h)';
    } else if (buckets.tarde >= buckets.manha) {
      peakPeriodLabel = 'Tarde (12h–18h)';
    } else {
      peakPeriodLabel = 'Manhã (06h–12h)';
    }
  }

  let preferredFormatLabel = 'Misto';
  const formatCandidates: Array<[string, number]> = [
    ['Áudio com transcrição', audio],
    ['Texto curto', text],
    ['Foto / registro visual', photo],
    ['Termômetro e quiz', sliderAndQuiz],
  ];
  formatCandidates.sort((a, b) => b[1] - a[1]);
  if (formatCandidates[0][1] > 0) {
    preferredFormatLabel = formatCandidates[0][0];
  }

  const sliderTrend = items
    .flatMap((item) =>
      item.responses
        .filter((r) => typeof r.sliderValue === 'number')
        .map((r) => ({
          label: item.completedAtLabel.split(',')[0],
          value: r.sliderValue as number,
        })),
    )
    .slice(0, 7);

  return {
    totalSubmissions: items.length,
    peakPeriodLabel,
    preferredFormatLabel,
    formatBreakdown: { audio, text, photo, sliderAndQuiz },
    sliderTrend,
    sessionMaterials: items.map((item) => ({
      vaultId: item.id,
      taskTitle: item.taskTitle,
      completedAtLabel: item.completedAtLabel,
      headlineInsight: item.headlineInsight,
      responses: item.responses,
    })),
  };
}

export function enqueueOfflineSubmission(
  queue: OfflineActivityQueueItem[],
  payload: {
    taskId: string;
    taskTitle: string;
    patientId: string;
    queuedAtLabel: string;
    responses: ActivityBlockResponse[];
  },
): OfflineActivityQueueItem[] {
  const item: OfflineActivityQueueItem = {
    id: `offline-${Date.now()}`,
    taskId: payload.taskId,
    taskTitle: payload.taskTitle,
    patientId: payload.patientId,
    queuedAtLabel: payload.queuedAtLabel,
    responses: payload.responses,
    syncStatus: 'pending',
  };
  return [item, ...queue];
}

export function getPendingOfflineItems(
  queue: OfflineActivityQueueItem[],
): OfflineActivityQueueItem[] {
  return queue.filter((q) => q.syncStatus === 'pending');
}


