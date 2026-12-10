import test from 'node:test';
import assert from 'node:assert/strict';
import {
  appendPrivacyAuditLog,
  buildActivityCompletionInsights,
  buildClinicalPatientBundle,
  calculateAdherenceStats,
  calculateFinancialSummary,
  calculateNonPunitiveProgress,
  completeTaskInList,
  computeProfessionalEngagementInsights,
  createCustomAnamnesisDispatch,
  describeAuthorizedClinicalScopes,
  enqueueOfflineSubmission,
  filterProfessionals,
  getPatientAnamnesisHistory,
  getPendingAnamnesisRequests,
  getPendingOfflineItems,
  getProfessionalCredentialStatusInfo,
  getVisibleClinicalData,
  normalizePrivacyPermissions,
  recordAnamnesisSubmission,
  reorderActivityBlocks,
  resolveTaskBlocks,
  shouldTriggerAnamnesisGate,
  toggleChecklistItemInList,
  toggleLinkPermission,
  validateAnamnesisResponses,
  validateLoginInput,
  validatePasswordResetInput,
  validateSignupInput,
  validateSignupStep,
} from './personappLogic';
import {
  BASE_ANAMNESIS_QUESTIONS,
  SEED_ACTIVITY_INSIGHTS_VAULT,
  SEED_ANAMNESIS_HISTORY,
  SEED_ANAMNESIS_REQUESTS,
  SEED_DOCUMENTS,
  SEED_FINANCIALS,
  SEED_LINKS,
  SEED_MOOD_HISTORY,
  SEED_NOTES,
  SEED_PATIENT,
  SEED_PROFESSIONALS,
  SEED_ROSTER_PATIENTS,
  SEED_SECONDARY_MOODS,
  SEED_SECONDARY_TASKS,
  SEED_TASKS,
} from './seedData';
import {
  formatCurrencyBRL,
  formatDurationClock,
  formatRegistryMask,
} from '../../utils/src/index';

test('calculateAdherenceStats computes completed count, percentage and earned XP', () => {
  const stats = calculateAdherenceStats(SEED_TASKS);
  assert.equal(stats.total, 4);
  assert.equal(stats.completed, 1);
  assert.equal(stats.pending, 3);
  assert.equal(stats.percentage, 25);
  assert.equal(stats.earnedXp, 50);
});

test('completeTaskInList marks task as completed and updates adherence', () => {
  const { updatedTasks, completedTask } = completeTaskInList(
    SEED_TASKS,
    'task-sleep-quiz',
  );
  assert.ok(completedTask);
  assert.equal(completedTask.status, 'concluida');
  const stats = calculateAdherenceStats(updatedTasks);
  assert.equal(stats.completed, 2);
  assert.equal(stats.percentage, 50);
  assert.equal(stats.earnedXp, 90);
});

test('toggleChecklistItemInList transitions checklist task to concluida when all items are checked', () => {
  let tasks = toggleChecklistItemInList(SEED_TASKS, 'task-tcc-checklist', 'c3');
  assert.equal(tasks.find((t) => t.id === 'task-tcc-checklist')?.status, 'em_andamento');
  tasks = toggleChecklistItemInList(tasks, 'task-tcc-checklist', 'c4');
  assert.equal(tasks.find((t) => t.id === 'task-tcc-checklist')?.status, 'concluida');
});

test('getVisibleClinicalData enforces granular 5-scope patient privacy permissions independently per professional link', () => {
  // Multi-link seed: pro-camila and pro-rafael start with independent scopes
  const camilaSeed = SEED_LINKS.find((l) => l.professionalId === 'pro-camila');
  const rafaelSeed = SEED_LINKS.find((l) => l.professionalId === 'pro-rafael');
  assert.ok(camilaSeed && rafaelSeed);
  assert.equal(camilaSeed.permissions.shareActivities, true);
  assert.equal(rafaelSeed.permissions.shareActivities, false);

  const restrictedLinks = toggleLinkPermission(SEED_LINKS, 'pro-camila', 'shareSharedDiaryEntries');
  const activeLink = restrictedLinks.find((l) => l.professionalId === 'pro-camila');
  const snapshot = getVisibleClinicalData(SEED_MOOD_HISTORY, SEED_TASKS, activeLink);
  assert.equal(snapshot.journalRestricted, true);
  assert.equal(snapshot.moodRestricted, false);
  assert.equal(snapshot.anamnesisRestricted, false);
  assert.equal(snapshot.moodEntries.length, 7);

  const noMoodLinks = toggleLinkPermission(restrictedLinks, 'pro-camila', 'shareMoodHistory');
  const noAnamnesisLinks = toggleLinkPermission(noMoodLinks, 'pro-camila', 'shareAnamnesis');
  const snapshot2 = getVisibleClinicalData(
    SEED_MOOD_HISTORY,
    SEED_TASKS,
    noAnamnesisLinks.find((l) => l.professionalId === 'pro-camila'),
  );
  assert.equal(snapshot2.moodRestricted, true);
  assert.equal(snapshot2.anamnesisRestricted, true);
  assert.equal(snapshot2.moodEntries.length, 0);

  // Rafael's link remains unaffected when Camila's scopes are toggled
  const rafaelAfter = noAnamnesisLinks.find((l) => l.professionalId === 'pro-rafael');
  assert.equal(rafaelAfter?.permissions.shareMoodHistory, true);
  assert.equal(rafaelAfter?.permissions.shareAnamnesis, true);
});

test('buildClinicalPatientBundle isolates patient clinical records for Ana Clara and Lucas Almeida', () => {
  const lucasBundle = buildClinicalPatientBundle({
    selectedPatientId: 'pat-lucas',
    primaryPatient: SEED_PATIENT,
    rosterPatients: SEED_ROSTER_PATIENTS,
    primaryTasks: SEED_TASKS,
    secondaryTasks: SEED_SECONDARY_TASKS,
    primaryMoods: SEED_MOOD_HISTORY,
    secondaryMoods: SEED_SECONDARY_MOODS,
    notes: SEED_NOTES,
    documents: SEED_DOCUMENTS,
    primaryLink: SEED_LINKS[0],
  });

  assert.equal(lucasBundle.patient.name, 'Lucas Almeida');
  assert.equal(lucasBundle.moods.length, 7);
  assert.equal(lucasBundle.tasks.length, 2);
  assert.equal(lucasBundle.notes.length, 1);
});

test('filterProfessionals filters by role and search query', () => {
  const psychiatrists = filterProfessionals(SEED_PROFESSIONALS, '', 'Psiquiatra');
  assert.equal(psychiatrists.length, 1);
  assert.equal(psychiatrists[0].id, 'pro-rafael');

  const searchResult = filterProfessionals(SEED_PROFESSIONALS, 'burnout', 'todos');
  assert.equal(searchResult.length, 1);
  assert.equal(searchResult[0].id, 'pro-lucas-pro');
});

test('calculateFinancialSummary totals paid, pending and overdue records', () => {
  const summary = calculateFinancialSummary(SEED_FINANCIALS);
  assert.equal(summary.totalPaid, 1800);
  assert.equal(summary.totalPending, 520);
  assert.equal(summary.totalOverdue, 240);
  assert.equal(summary.countPaid, 4);
  assert.equal(summary.countPending, 2);
  assert.equal(summary.countOverdue, 1);
});

test('utils formatDurationClock, formatCurrencyBRL, and formatRegistryMask work accurately', () => {
  assert.equal(formatDurationClock(0), '00:00');
  assert.equal(formatDurationClock(1458), '24:18');
  assert.equal(formatDurationClock(3665), '01:01:05');
  assert.match(formatCurrencyBRL(240), /240,00/);
  assert.equal(formatRegistryMask('06148290', 'Psicólogo(a)'), 'CRP 06/148290');
  assert.equal(formatRegistryMask('192847', 'Psiquiatra'), 'CRM-SP 192847');
});

test('validateLoginInput and validateSignupInput reject invalid credentials and accept valid input', () => {
  assert.equal(validateLoginInput({ email: '', password: '' }).valid, false);
  assert.equal(validateLoginInput({ email: 'ana@personapp.com.br', password: '12' }).valid, false);
  assert.equal(validateLoginInput({ email: 'ana@personapp.com.br', password: '1234' }).valid, true);

  assert.equal(
    validateSignupInput({
      profileType: 'profissional',
      name: 'Dra. Camila',
      email: 'camila@personapp.com.br',
      password: 'abcd',
      registryCode: '',
      privacyAccepted: true,
    }).valid,
    false,
  );
  assert.equal(
    validateSignupInput({
      profileType: 'profissional',
      name: 'Dra. Camila',
      email: 'camila@personapp.com.br',
      password: 'abcd',
      registryCode: 'CRP 06/148290',
      privacyAccepted: true,
    }).valid,
    true,
  );

  // TRUST-01: explicit consent required & confirmPassword mismatch detection
  const noConsent = validateSignupInput({
    profileType: 'paciente',
    name: 'Ana Clara',
    email: 'ana@personapp.com.br',
    password: 'abcd',
    confirmPassword: 'abcd',
    privacyAccepted: false,
  });
  assert.equal(noConsent.valid, false);
  assert.equal(noConsent.field, 'privacyAccepted');

  const mismatch = validateSignupInput({
    profileType: 'paciente',
    name: 'Ana Clara',
    email: 'ana@personapp.com.br',
    password: 'abcd',
    confirmPassword: 'wxyz',
    privacyAccepted: true,
  });
  assert.equal(mismatch.valid, false);
  assert.equal(mismatch.field, 'confirmPassword');

  assert.equal(validatePasswordResetInput('invalido').valid, false);
  assert.equal(validatePasswordResetInput('ana@personapp.com.br').valid, true);

  // Multi-step signup wizard validation
  const step1MissingName = validateSignupStep(1, {
    profileType: 'paciente',
    name: '',
    email: 'ana@personapp.com.br',
    password: '',
    privacyAccepted: false,
  });
  assert.equal(step1MissingName.valid, false);
  assert.equal(step1MissingName.field, 'name');

  const step1Valid = validateSignupStep(1, {
    profileType: 'paciente',
    name: 'Ana Clara',
    email: 'ana@personapp.com.br',
    password: '',
    privacyAccepted: false,
  });
  assert.equal(step1Valid.valid, true);

  const step2ProNoRegistry = validateSignupStep(2, {
    profileType: 'profissional',
    name: 'Dra. Beatriz',
    email: 'beatriz@personapp.com.br',
    password: '',
    registryCode: '',
    privacyAccepted: false,
  });
  assert.equal(step2ProNoRegistry.valid, false);
  assert.equal(step2ProNoRegistry.field, 'registryCode');

  const step2PatientValid = validateSignupStep(2, {
    profileType: 'paciente',
    name: 'Ana Clara',
    email: 'ana@personapp.com.br',
    password: '',
    privacyAccepted: false,
  });
  assert.equal(step2PatientValid.valid, true);

  // Social signup skips password in step 3, but still enforces explicit LGPD opt-in
  const step3SocialNoConsent = validateSignupStep(3, {
    profileType: 'paciente',
    authProvider: 'google',
    name: 'Mariana Silva',
    email: 'mariana.demo@gmail.com',
    password: '',
    privacyAccepted: false,
  });
  assert.equal(step3SocialNoConsent.valid, false);
  assert.equal(step3SocialNoConsent.field, 'privacyAccepted');

  const step3SocialWithConsent = validateSignupStep(3, {
    profileType: 'paciente',
    authProvider: 'google',
    name: 'Mariana Silva',
    email: 'mariana.demo@gmail.com',
    password: '',
    privacyAccepted: true,
  });
  assert.equal(step3SocialWithConsent.valid, true);
});

test('shouldTriggerAnamnesisGate respects Cenário A (first login) and Cenário B (never interrupts after skip/complete)', () => {
  assert.equal(
    shouldTriggerAnamnesisGate({
      isAuthenticated: true,
      activeRole: 'paciente',
      anamnesisCompleted: false,
      anamnesisSkipped: false,
    }),
    true,
  );

  // Cenário B: skipped once -> never interrupts subsequent logins
  assert.equal(
    shouldTriggerAnamnesisGate({
      isAuthenticated: true,
      activeRole: 'paciente',
      anamnesisCompleted: false,
      anamnesisSkipped: true,
    }),
    false,
  );

  // Cenário B: completed -> never interrupts
  assert.equal(
    shouldTriggerAnamnesisGate({
      isAuthenticated: true,
      activeRole: 'paciente',
      anamnesisCompleted: true,
      anamnesisSkipped: false,
    }),
    false,
  );

  // Professional login never triggers patient anamnesis gate
  assert.equal(
    shouldTriggerAnamnesisGate({
      isAuthenticated: true,
      activeRole: 'profissional',
      anamnesisCompleted: false,
      anamnesisSkipped: false,
    }),
    false,
  );
});

test('validateAnamnesisResponses and recordAnamnesisSubmission version history and resolve custom requests', () => {
  const invalid = validateAnamnesisResponses(BASE_ANAMNESIS_QUESTIONS, {});
  assert.equal(invalid.valid, false);

  const valid = validateAnamnesisResponses(BASE_ANAMNESIS_QUESTIONS, {
    'base-q1': ['Melhorar qualidade do sono'],
    'base-q2': 'Reparador — acordo com disposição',
    'base-q3': 7,
    'base-q4': false,
  });
  assert.equal(valid.valid, true);

  // Cenário C: Refazer increments version and preserves v1
  const v2Result = recordAnamnesisSubmission({
    patientId: 'pat-ana',
    kind: 'base',
    title: 'Anamnese Inicial',
    answers: [{ questionId: 'base-q3', questionPrompt: 'Energia', value: 8 }],
    dateLabel: '04/12/2026',
    history: SEED_ANAMNESIS_HISTORY,
    requests: SEED_ANAMNESIS_REQUESTS,
  });

  assert.equal(v2Result.submission.version, 2);
  assert.equal(getPatientAnamnesisHistory(v2Result.nextHistory, 'pat-ana').length, 2);
  assert.equal(v2Result.xpEarned, 80);

  // Cenário D: Completing a custom request marks it concluida
  const customResult = recordAnamnesisSubmission({
    patientId: 'pat-ana',
    kind: 'custom',
    title: 'Mapeamento de Rotina Noturna',
    answers: [{ questionId: 'tpl-s2', questionPrompt: 'Cafeína', value: false }],
    dateLabel: '04/12/2026',
    history: v2Result.nextHistory,
    requests: v2Result.nextRequests,
    requestId: 'req-anam-1',
    requestedById: 'pro-camila',
    requestedByName: 'Dra. Camila Mendes',
  });

  assert.equal(getPendingAnamnesisRequests(customResult.nextRequests, 'pat-ana').length, 0);
  assert.equal(customResult.submission.requestedByName, 'Dra. Camila Mendes');
});

test('createCustomAnamnesisDispatch creates request, notification bell payload, and chat message', () => {
  const dispatched = createCustomAnamnesisDispatch({
    patientId: 'pat-ana',
    professionalId: 'pro-camila',
    professionalName: 'Dra. Camila Mendes',
    professionalRole: 'Psicólogo(a)',
    title: 'Gatilhos da Semana',
    subtitle: 'Pedido pós-sessão',
    questions: [
      {
        id: 'cq-1',
        prompt: 'Qual momento gerou mais tensão?',
        type: 'text',
        required: true,
      },
    ],
    createdAtLabel: 'Hoje, 14:50',
    timeLabel: '14:50',
  });

  assert.equal(dispatched.request.status, 'pendente');
  assert.equal(
    dispatched.notification.message,
    'Dra. Camila Mendes enviou uma nova etapa de anamnese para você',
  );
  assert.equal(dispatched.chatMessage.senderRole, 'profissional');
});

test('resolveTaskBlocks and reorderActivityBlocks preserve valid JSON step structure', () => {
  const blocks = resolveTaskBlocks(SEED_TASKS[0]);
  assert.equal(blocks.length, 4);
  assert.equal(blocks[0].type, 'emotional_slider');

  const reordered = reorderActivityBlocks(blocks, 0, 2);
  assert.equal(reordered[2].id, blocks[0].id);
  assert.equal(reordered[0].id, blocks[1].id);
});

test('calculateNonPunitiveProgress encourages consistency without resetting on missed days', () => {
  const progress = calculateNonPunitiveProgress({
    vaultItems: SEED_ACTIVITY_INSIGHTS_VAULT,
    tasks: SEED_TASKS,
    weeklyGoalDays: 5,
  });

  assert.equal(progress.weeklyGoalDays, 5);
  assert.ok(progress.completedDaysThisWeek >= 2);
  assert.match(progress.encouragementMessage, /de 5 dias desta semana/);
  assert.match(progress.resumptionNote, /nunca zera/);
});

test('buildActivityCompletionInsights and computeProfessionalEngagementInsights close the patient-therapist loop', () => {
  const insight = buildActivityCompletionInsights({
    patientId: 'pat-ana',
    task: SEED_TASKS[1],
    completedAtLabel: 'Hoje, 21:05',
    completedAtIso: '2026-12-04T21:05:00.000Z',
    responses: [
      {
        blockId: 'tcc-b3',
        blockType: 'checklist_step',
        blockTitle: 'Gatilhos Percebidos Hoje',
        modality: 'quiz',
        selectedChoices: ['Gatilho 1', 'Gatilho 2', 'Gatilho 3'],
        answeredAtIso: '2026-12-04T21:04:00.000Z',
        answeredHour: 21,
      },
      {
        blockId: 'tcc-b4',
        blockType: 'free_expression',
        blockTitle: 'Registre o que aconteceu hoje',
        modality: 'audio',
        audio: {
          durationSeconds: 18,
          transcript: 'Consegui respirar antes da reunião.',
          waveformPeaks: [20, 45, 70, 35],
        },
        answeredAtIso: '2026-12-04T21:05:00.000Z',
        answeredHour: 21,
      },
    ],
  });

  assert.match(insight.headlineInsight, /3 ponto\(s\)-chave/);
  assert.equal(insight.preferredModality, 'audio');

  const proInsights = computeProfessionalEngagementInsights(
    [insight, ...SEED_ACTIVITY_INSIGHTS_VAULT],
    'pat-ana',
  );
  assert.equal(proInsights.totalSubmissions, 3);
  assert.equal(proInsights.peakPeriodLabel, 'Noite (18h–23h)');
  assert.equal(proInsights.formatBreakdown.audio, 2);
  assert.equal(proInsights.sessionMaterials.length, 3);
});

test('enqueueOfflineSubmission queues pending sync items safely', () => {
  const queue = enqueueOfflineSubmission([], {
    taskId: 'task-sleep-quiz',
    taskTitle: 'Quiz de Higiene do Sono',
    patientId: 'pat-ana',
    queuedAtLabel: 'Hoje, 22:00',
    responses: [],
  });
  assert.equal(getPendingOfflineItems(queue).length, 1);
});

test('normalizePrivacyPermissions migrates legacy cached permission keys cleanly', () => {
  const normalized = normalizePrivacyPermissions({
    shareMoodAndSleep: false,
    shareJournal: true,
    shareActivities: false,
  });
  assert.equal(normalized.shareMoodHistory, false);
  assert.equal(normalized.shareSharedDiaryEntries, true);
  assert.equal(normalized.shareActivities, false);
  assert.equal(normalized.shareAnamnesis, true);
  assert.equal(normalized.sosSafetyAlertOptIn, false);
});

test('getProfessionalCredentialStatusInfo formats verified, under_review, and pending states explicitly', () => {
  const verified = getProfessionalCredentialStatusInfo({
    credentialStatus: 'verified',
    credentialVerifiedAt: '12/10/2026',
  });
  assert.equal(verified.label, 'Registro CRP/CRM conferido em 12/10/2026');
  assert.equal(verified.tone, 'verified');

  const review = getProfessionalCredentialStatusInfo({
    credentialStatus: 'under_review',
  });
  assert.equal(review.label, 'Documentação em análise pela equipe Personapp');
  assert.equal(review.tone, 'under_review');

  const pending = getProfessionalCredentialStatusInfo({
    credentialStatus: 'pending',
  });
  assert.equal(pending.label, 'Conferência pendente');
  assert.equal(pending.tone, 'pending');
});

test('appendPrivacyAuditLog and describeAuthorizedClinicalScopes record transparent LGPD events without duplicate spam', () => {
  const scopeInfo = describeAuthorizedClinicalScopes({
    shareMoodHistory: true,
    shareActivities: true,
    shareSharedDiaryEntries: false,
    shareAnamnesis: false,
    sosSafetyAlertOptIn: false,
  });
  assert.ok(scopeInfo);
  assert.match(scopeInfo.summaryText, /histórico de humor/);

  const first = appendPrivacyAuditLog([], {
    patientId: 'pat-ana',
    professionalId: 'pro-camila',
    professionalName: 'Dra. Camila Mendes',
    professionalRole: 'Psicólogo(a)',
    scopeAccessed: scopeInfo.scopeAccessed,
    actionSummary: scopeInfo.summaryText,
    dateTimeLabel: '05/12 às 00:25',
  });
  assert.equal(first.length, 1);

  // Duplicate identical timestamp & action is ignored
  const second = appendPrivacyAuditLog(first, {
    patientId: 'pat-ana',
    professionalId: 'pro-camila',
    professionalName: 'Dra. Camila Mendes',
    professionalRole: 'Psicólogo(a)',
    scopeAccessed: scopeInfo.scopeAccessed,
    actionSummary: scopeInfo.summaryText,
    dateTimeLabel: '05/12 às 00:25',
  });
  assert.equal(second.length, 1);

  // All scopes off returns null (nothing to audit)
  const noneAuthorized = describeAuthorizedClinicalScopes({
    shareMoodHistory: false,
    shareActivities: false,
    shareSharedDiaryEntries: false,
    shareAnamnesis: false,
    sosSafetyAlertOptIn: false,
  });
  assert.equal(noneAuthorized, null);
});



