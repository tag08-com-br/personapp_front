import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ACTIVITY_QUICK_TEMPLATES,
  SEED_CLINICAL_SCALES,
  buildAttendanceDeclarationDocument,
  buildClinicalJourneyMilestones,
  buildTransferOfCarePackage,
  computePackageUsagePulse,
  computePatientTrailHorizon,
  computeProfessionalHorizonPulse,
  computeScaleScoreFromAnswers,
  computeTaskMicroStepProgress,
  computeWeeklyPlanRhythm,
  groupTasksByClinicalGoal,
} from './clinicalJourneyLogic';
import { SEED_NOTES, SEED_PATIENT, SEED_TASKS } from './seedData';
import type { VisibleClinicalSnapshot } from './personappLogic';

test('ACTIVITY_QUICK_TEMPLATES provides reusable 1-click clinical templates with goals and blocks', () => {
  assert.equal(ACTIVITY_QUICK_TEMPLATES.length, 3);
  const rpd = ACTIVITY_QUICK_TEMPLATES.find((t) => t.id === 'tpl-rpd');
  assert.ok(rpd);
  assert.equal(rpd.clinicalGoal, 'Regulação da Ansiedade');
  assert.ok(rpd.blocks.length >= 3);
});

test('groupTasksByClinicalGoal groups tasks cleanly by therapeutic goal', () => {
  const groups = groupTasksByClinicalGoal(SEED_TASKS);
  assert.ok(groups.length >= 2);
  const sleepGroup = groups.find((g) => g.goal === 'Higiene do Sono');
  const anxietyGroup = groups.find((g) => g.goal === 'Regulação da Ansiedade');
  assert.ok(sleepGroup && sleepGroup.totalCount >= 1);
  assert.ok(anxietyGroup && anxietyGroup.totalCount >= 1);
});

test('computeScaleScoreFromAnswers calculates evolutionary score and severity band', () => {
  const lowRes = computeScaleScoreFromAnswers([
    { questionId: 'q1', questionPrompt: 'Ansiedade', value: 2 },
    { questionId: 'q2', questionPrompt: 'Preocupação', value: 3 },
  ]);
  assert.equal(lowRes.severityLabel, 'Leve');
  assert.ok(lowRes.score <= 8);

  const highRes = computeScaleScoreFromAnswers([
    { questionId: 'q1', questionPrompt: 'Ansiedade', value: 9 },
    { questionId: 'q2', questionPrompt: 'Preocupação', value: 8 },
    { questionId: 'q3', questionPrompt: 'Obs', value: 'Semana intensa' },
  ]);
  assert.equal(highRes.severityLabel, 'Elevado');
  assert.equal(highRes.note, 'Semana intensa');
});

test('buildTransferOfCarePackage enforces LGPD scopes and IF-04 financial separation', () => {
  const restrictedSnapshot: VisibleClinicalSnapshot = {
    moodEntries: [],
    moodRestricted: true,
    journalRestricted: true,
    activities: SEED_TASKS,
    activitiesRestricted: false,
    anamnesisRestricted: true,
    sosSafetyAlertOptIn: false,
  };

  const doc = buildTransferOfCarePackage({
    patient: SEED_PATIENT,
    professionalName: 'Dra. Camila Mendes',
    professionalRegistry: 'CRP 06/148290',
    clinicalData: restrictedSnapshot,
    notes: SEED_NOTES.filter((n) => n.patientId === SEED_PATIENT.id),
    scales: SEED_CLINICAL_SCALES.filter((s) => s.patientId === SEED_PATIENT.id),
    tasks: SEED_TASKS,
    anamnesisHistory: [],
    dateLabel: '04 Dez 2026',
  });

  assert.equal(doc.category, 'Transferência de Cuidado');
  assert.ok(doc.omittedScopesNotice?.some((s) => s.includes('humor')));
  assert.ok(doc.omittedScopesNotice?.some((s) => s.includes('Anamnese')));
  assert.ok(doc.contentSummary?.includes('IF-04'));

  const decl = buildAttendanceDeclarationDocument({
    patient: SEED_PATIENT,
    professionalName: 'Dra. Camila Mendes',
    professionalRegistry: 'CRP 06/148290',
    sessionsCompletedCount: 4,
    dateLabel: '04 Dez 2026',
  });
  assert.equal(decl.category, 'Atestado / Declaração');
  assert.ok(decl.contentSummary?.includes('IF-04'));
});

test('Sprint C: package usage pulse, weekly rhythm, and micro-step progress compute accurately', () => {
  const pkg = computePackageUsagePulse({
    account: { billingMode: 'pacote', packageTotalCredits: 4, packageRemainingCredits: 1 },
    completedSessionsCount: 3,
  });
  assert.equal(pkg.usedSessions, 3);
  assert.equal(pkg.totalSessions, 4);
  assert.equal(pkg.usagePct, 75);
  assert.equal(pkg.compactLabel, '3/4 sessões');

  const avulsa = computePackageUsagePulse({
    account: { billingMode: 'avulsa', packageTotalCredits: 0, packageRemainingCredits: 0 },
    completedSessionsCount: 2,
  });
  assert.equal(avulsa.isPackage, false);
  assert.equal(avulsa.compactLabel, '2 avulsa(s)');

  const rhythm = computeWeeklyPlanRhythm({ tasks: SEED_TASKS, streakDays: 5 });
  assert.equal(rhythm.days.length, 7);
  assert.equal(rhythm.days[4].state, 'today');
  assert.ok(rhythm.completedDaysCount >= 1);

  const micro = computeTaskMicroStepProgress(SEED_TASKS[0]);
  assert.ok(micro.totalSteps >= 2);
  assert.match(micro.stepsLabel, /\d+\/\d+ etapas/);
  assert.ok(micro.goalLabel.length > 0);
});

test('Sprint C: horizon summaries and clinical journey milestones synthesize context cleanly', () => {
  const proHorizon = computeProfessionalHorizonPulse({
    sessions: [
      { dateLabel: '04 Dez 2026', status: 'agendada' },
      { dateLabel: '04 Dez 2026', status: 'realizada' },
      { dateLabel: '04 Dez 2026', status: 'falta' },
      { dateLabel: '05 Dez 2026', status: 'agendada' },
    ],
    unreadAlertsCount: 2,
    pendingSosCount: 0,
    pendingReschedulesCount: 1,
    overdueFinancialsCount: 1,
  });
  assert.equal(proHorizon.todaySessionsCount, 2);
  assert.equal(proHorizon.b3aPendingCount, 4);
  assert.equal(proHorizon.headline, 'Hoje: 2 sessões agendadas');
  assert.match(proHorizon.detailLine, /4 pendências B3-A/);

  const patHorizon = computePatientTrailHorizon({
    nextSessionLabel: 'Hoje, 16:00',
    tasks: SEED_TASKS,
  });
  assert.ok(patHorizon.activeGoalsCount >= 1);
  assert.match(patHorizon.summaryLine, /Hoje, 16:00/);

  const milestones = buildClinicalJourneyMilestones({
    patientName: 'Ana Clara',
    scales: SEED_CLINICAL_SCALES.filter((s) => s.patientId === 'pat-ana'),
    tasks: SEED_TASKS,
  });
  assert.ok(milestones.some((m) => m.kind === 'scale_review'));
  assert.ok(milestones.some((m) => m.kind === 'journey_start'));
});
