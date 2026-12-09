import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateMinuteBankDelta,
  canTransitionSessionStatus,
  computeSessionProductivityMetrics,
  evaluateCancellationPolicy,
  evaluateFinancialGatekeeper,
  executeSessionDominoEffect,
} from './sessionEngineLogic';
import {
  SEED_CLINICAL_SESSIONS,
  SEED_FINANCIALS,
  SEED_PATIENT_SESSION_ACCOUNTS,
  SEED_SESSION_POLICY,
  SEED_TASKS,
} from './seedData';

test('state machine enforces valid session transitions and rejects invalid jumps', () => {
  assert.equal(canTransitionSessionStatus('agendada', 'confirmada'), true);
  assert.equal(canTransitionSessionStatus('confirmada', 'em_andamento'), true);
  assert.equal(canTransitionSessionStatus('em_andamento', 'concluida'), true);
  assert.equal(canTransitionSessionStatus('confirmada', 'falta'), true);

  // Invalid jumps
  assert.equal(canTransitionSessionStatus('agendada', 'concluida'), false);
  assert.equal(canTransitionSessionStatus('concluida', 'em_andamento'), false);
  assert.equal(canTransitionSessionStatus('falta', 'concluida'), false);
});

test('cancellation policy marks <24h as Falta / Consumida keeping charge active, and >=24h as free', () => {
  const late = evaluateCancellationPolicy({ hoursUntilSession: 3, windowHours: 24 });
  assert.equal(late.isLate, true);
  assert.equal(late.consumesCredit, true);
  assert.equal(late.keepsChargeActive, true);
  assert.equal(late.nextStatus, 'falta');

  const onTime = evaluateCancellationPolicy({ hoursUntilSession: 30, windowHours: 24 });
  assert.equal(onTime.isLate, false);
  assert.equal(onTime.consumesCredit, false);
  assert.equal(onTime.keepsChargeActive, false);
  assert.equal(onTime.nextStatus, 'agendada');
});

test('financial gatekeeper blocks overdue patient in bloqueio_automatico and allows override in alerta_liberacao_manual', () => {
  const lucasAccount = SEED_PATIENT_SESSION_ACCOUNTS.find((a) => a.patientId === 'pat-lucas');
  const anaAccount = SEED_PATIENT_SESSION_ACCOUNTS.find((a) => a.patientId === 'pat-ana');

  const blockedResult = evaluateFinancialGatekeeper({
    account: lucasAccount,
    financials: SEED_FINANCIALS,
    policy: 'bloqueio_automatico',
  });
  assert.equal(blockedResult.allowed, false);
  assert.equal(blockedResult.decision, 'blocked');
  assert.equal(blockedResult.canManualOverride, false);
  assert.equal(blockedResult.overdueAmount, 240);

  const overrideResult = evaluateFinancialGatekeeper({
    account: lucasAccount,
    financials: SEED_FINANCIALS,
    policy: 'alerta_liberacao_manual',
  });
  assert.equal(overrideResult.allowed, true);
  assert.equal(overrideResult.decision, 'warning_override');
  assert.equal(overrideResult.canManualOverride, true);

  const clearPackageResult = evaluateFinancialGatekeeper({
    account: anaAccount,
    financials: SEED_FINANCIALS,
    policy: 'bloqueio_automatico',
  });
  assert.equal(clearPackageResult.allowed, true);
  assert.equal(clearPackageResult.decision, 'clear');
  assert.equal(clearPackageResult.hasPackageCredits, true);
});

test('minute bank calculates 42 min (-8 min) and 58 min (+8 min) deltas accurately', () => {
  const shortSession = calculateMinuteBankDelta({
    contractedMinutes: 50,
    actualMinutes: 42,
    previousBankDelta: 0,
    applyToBank: true,
  });
  assert.equal(shortSession.sessionDelta, -8);
  assert.equal(shortSession.nextBankDelta, -8);
  assert.equal(shortSession.formattedSessionDelta, '-8 min');

  const longSession = calculateMinuteBankDelta({
    contractedMinutes: 50,
    actualMinutes: 58,
    previousBankDelta: -5,
    applyToBank: true,
  });
  assert.equal(longSession.sessionDelta, 8);
  assert.equal(longSession.nextBankDelta, 3);
  assert.equal(longSession.formattedBankBalance, '+3 min');

  const uncompensated = calculateMinuteBankDelta({
    contractedMinutes: 50,
    actualMinutes: 58,
    previousBankDelta: -5,
    applyToBank: false,
  });
  assert.equal(uncompensated.sessionDelta, 8);
  assert.equal(uncompensated.nextBankDelta, -5);
});

test('domino effect executes 4-way update atomically and prevents duplicate billing on replay', () => {
  const anaSession = {
    ...SEED_CLINICAL_SESSIONS[0],
    status: 'em_andamento' as const,
    proof: {
      channelLogId: 'E2E-LOG-999111',
      startedAtLabel: '14:00',
      patientCheckoutConfirmed: false,
    },
  };
  const anaAccount = SEED_PATIENT_SESSION_ACCOUNTS[0];

  const firstRun = executeSessionDominoEffect({
    session: anaSession,
    outcome: 'concluida',
    actualDurationMinutes: 58,
    compensateMinuteBank: true,
    professionalPrivateNotes: 'Evolução consistente no controle de telas.',
    patientSessionNotes: 'Dormi melhor esta semana.',
    account: anaAccount,
    financials: SEED_FINANCIALS,
    patientTasks: SEED_TASKS,
    policy: SEED_SESSION_POLICY,
    nowTimeLabel: '14:58',
    nowDateLabel: '04 Dez 2026',
  });

  assert.equal(firstRun.applied, true);
  assert.equal(firstRun.updatedSession.status, 'concluida');
  assert.equal(firstRun.updatedSession.billingProcessed, true);
  assert.equal(firstRun.updatedSession.timelineEntryCreated, true);
  // 1. Package credit decremented 3 -> 2 and minute bank +8 min
  assert.equal(firstRun.updatedAccount.packageRemainingCredits, 2);
  assert.equal(firstRun.updatedAccount.minuteBankDelta, 8);
  // 2. Financial ledger gained exactly 1 entry
  assert.equal(firstRun.nextFinancials.length, SEED_FINANCIALS.length + 1);
  // 3. Timeline entry created
  assert.ok(firstRun.newTimelineEntry);
  assert.equal(firstRun.newTimelineEntry?.minuteDelta, 8);
  // 4. Prior completed tasks archived and next week mission prompt flagged
  assert.equal(firstRun.archivedTaskTitles.length, 1);
  assert.equal(firstRun.shouldPromptNextWeekMissions, true);
  assert.equal(
    firstRun.nextTasks.find((t) => t.id === 'task-journal-gratitude')?.archived,
    true,
  );

  // Idempotency replay guard: calling again on updatedSession must NOT duplicate billing or timeline
  const replayRun = executeSessionDominoEffect({
    session: firstRun.updatedSession,
    outcome: 'concluida',
    actualDurationMinutes: 58,
    compensateMinuteBank: true,
    professionalPrivateNotes: 'Duplicate attempt',
    patientSessionNotes: '',
    account: firstRun.updatedAccount,
    financials: firstRun.nextFinancials,
    patientTasks: firstRun.nextTasks,
    policy: SEED_SESSION_POLICY,
    nowTimeLabel: '14:59',
    nowDateLabel: '04 Dez 2026',
  });

  assert.equal(replayRun.applied, false);
  assert.equal(replayRun.newTimelineEntry, null);
  assert.equal(replayRun.nextFinancials.length, firstRun.nextFinancials.length);
  assert.equal(replayRun.updatedAccount.packageRemainingCredits, 2);
});

test('domino effect on No-Show (<24h) for avulsa patient creates active Contas a Receber entry', () => {
  const lucasSession = SEED_CLINICAL_SESSIONS.find((s) => s.id === 'sess-lucas-today')!;
  const lucasAccount = SEED_PATIENT_SESSION_ACCOUNTS.find((a) => a.patientId === 'pat-lucas')!;

  const noShowResult = executeSessionDominoEffect({
    session: lucasSession,
    outcome: 'falta',
    actualDurationMinutes: 0,
    compensateMinuteBank: false,
    professionalPrivateNotes: 'Falta sem aviso com 3h de antecedência.',
    patientSessionNotes: '',
    account: lucasAccount,
    financials: SEED_FINANCIALS,
    patientTasks: [],
    policy: SEED_SESSION_POLICY,
    nowTimeLabel: '15:45',
    nowDateLabel: '04 Dez 2026',
  });

  assert.equal(noShowResult.applied, true);
  assert.equal(noShowResult.updatedSession.status, 'falta');
  assert.equal(noShowResult.nextFinancials[0].status, 'pendente');
  assert.ok(noShowResult.nextFinancials[0].receiptCode.startsWith('NOSHOW-'));
  assert.equal(noShowResult.shouldPromptNextWeekMissions, false);
});

test('productivity metrics compute attendance rate, modality share, and monthly hours', () => {
  const metrics = computeSessionProductivityMetrics({
    sessions: SEED_CLINICAL_SESSIONS,
    accounts: SEED_PATIENT_SESSION_ACCOUNTS,
  });

  assert.equal(metrics.completedCount, 2);
  assert.equal(metrics.noShowCount, 1);
  assert.equal(metrics.attendanceRatePct, 67);
  assert.equal(metrics.monthlyMinutesDelivered, 95);
  assert.equal(metrics.monthlyHoursFormatted, '1h 35m');
  assert.equal(metrics.onlineCount, 4);
  assert.equal(metrics.presencialCount, 2);
  assert.equal(metrics.patientDemandBreakdown.length, 3);
});

test('domino effect on No-Show (<24h) for package patient consumes 1 credit and records Termo de Ciência in timeline', () => {
  const sofiaSession = SEED_CLINICAL_SESSIONS.find((s) => s.id === 'sess-sofia-today')!;
  const sofiaAccount = SEED_PATIENT_SESSION_ACCOUNTS.find((a) => a.patientId === 'pat-sofia')!;

  const noShowResult = executeSessionDominoEffect({
    session: sofiaSession,
    outcome: 'falta',
    actualDurationMinutes: 0,
    compensateMinuteBank: false,
    professionalPrivateNotes: '',
    patientSessionNotes: '',
    account: sofiaAccount,
    financials: SEED_FINANCIALS,
    patientTasks: [],
    policy: SEED_SESSION_POLICY,
    nowTimeLabel: '17:15',
    nowDateLabel: '04 Dez 2026',
  });

  assert.equal(noShowResult.applied, true);
  assert.equal(noShowResult.updatedSession.status, 'falta');
  assert.equal(noShowResult.updatedAccount.packageRemainingCredits, sofiaAccount.packageRemainingCredits - 1);
  assert.equal(noShowResult.nextFinancials[0].status, 'pago');
  assert.equal(noShowResult.nextFinancials[0].originEvent, 'falta_consumida');
  assert.equal(noShowResult.nextFinancials[0].fiscalStatus, 'pronto_emitir');
  assert.match(
    noShowResult.newTimelineEntry?.professionalPrivateNotes ?? '',
    /Ausência não avisada \(consumida conforme Termo de Ciência\)/,
  );
});
