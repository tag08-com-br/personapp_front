import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SEED_AGENDA_SLOTS,
  SEED_ALERTS,
  SEED_ANAMNESIS_REQUESTS,
  SEED_CLINIC_EXPENSES,
  SEED_CLINICAL_SESSIONS,
  SEED_FINANCIALS,
  SEED_MOOD_HISTORY,
  SEED_PATIENT,
  SEED_PATIENT_SESSION_ACCOUNTS,
  SEED_ROSTER_PATIENTS,
  SEED_SECONDARY_MOODS,
  SEED_SECONDARY_TASKS,
  SEED_SESSION_POLICY,
  SEED_SMART_CHAT_THREADS,
  SEED_TASKS,
  SEED_TAX_PROFILE,
  calculateFinancialHealthReport,
} from '../../../../packages/core/src/index';
import {
  buildAgendaSlotContext,
  buildCrmPriorityRadar,
  calculateErpCrmKpis,
} from './erpCrmCockpitLogic';

test('calculateErpCrmKpis computes net realized after tax, occupancy vs no-show, and cross-patient engagement', () => {
  const health = calculateFinancialHealthReport({
    financials: SEED_FINANCIALS,
    expenses: SEED_CLINIC_EXPENSES,
    taxProfile: SEED_TAX_PROFILE,
  });

  const kpis = calculateErpCrmKpis({
    grossPaidRevenue: health.grossPaidRevenue,
    netAfterGatewayFees: health.netAfterGatewayFees,
    taxProvisionVault: health.taxProvisionVault,
    effectiveTaxRatePct: health.effectiveTaxRatePct,
    futureReceivablesAmount: health.futureReceivablesAmount,
    overdueAmount: health.overdueAmount,
    sessions: SEED_CLINICAL_SESSIONS,
    accounts: SEED_PATIENT_SESSION_ACCOUNTS,
    primaryPatientId: SEED_PATIENT.id,
    primaryTasks: SEED_TASKS,
    secondaryTasks: SEED_SECONDARY_TASKS,
  });

  assert.ok(kpis.netRealizedAfterTax > 0);
  assert.equal(
    kpis.netRealizedAfterTax,
    Math.round(Math.max(0, health.netAfterGatewayFees - health.taxProvisionVault) * 100) / 100,
  );
  assert.ok(kpis.taxShareOfNetPct >= 0 && kpis.taxShareOfNetPct <= 100);
  assert.equal(kpis.totalSessionsInCycle, SEED_CLINICAL_SESSIONS.length);
  assert.ok(kpis.occupancyRatePct > 0 && kpis.occupancyRatePct <= 100);
  assert.ok(kpis.packageCreditsTotal > 0);
  assert.ok(kpis.trackedPatientsCount >= 2);
  assert.ok(kpis.averageEngagementPct >= 0 && kpis.averageEngagementPct <= 100);
});

test('buildAgendaSlotContext surfaces package status, financial blocker, tasks ratio, and pending anamnesis', () => {
  const anaSlot = SEED_AGENDA_SLOTS.find((s) => s.patientId === 'pat-ana');
  const lucasSlot = SEED_AGENDA_SLOTS.find((s) => s.patientId === 'pat-lucas');
  assert.ok(anaSlot, 'Expected canonical slot for pat-ana');
  assert.ok(lucasSlot, 'Expected canonical slot for pat-lucas');

  const anaCtx = buildAgendaSlotContext({
    slot: anaSlot,
    session: SEED_CLINICAL_SESSIONS.find((s) => s.id === anaSlot.sessionId || s.slotId === anaSlot.id),
    account: SEED_PATIENT_SESSION_ACCOUNTS.find((a) => a.patientId === 'pat-ana'),
    financials: SEED_FINANCIALS,
    primaryPatientId: SEED_PATIENT.id,
    primaryTasks: SEED_TASKS,
    secondaryTasks: SEED_SECONDARY_TASKS,
    anamnesisRequests: SEED_ANAMNESIS_REQUESTS,
    financialGatePolicy: SEED_SESSION_POLICY.financialGatePolicy,
  });

  assert.match(anaCtx.financialBadge.label, /Pacote Ativo: \d+\/\d+/);
  assert.equal(anaCtx.hasFinancialBlocker, false);
  assert.ok(anaCtx.activityBadge && /\d+\/\d+ tarefas concluídas/.test(anaCtx.activityBadge.label));
  assert.equal(anaCtx.anamnesisBadge?.label, 'Anamnese pendente');

  const lucasCtx = buildAgendaSlotContext({
    slot: lucasSlot,
    session: SEED_CLINICAL_SESSIONS.find((s) => s.id === lucasSlot.sessionId || s.slotId === lucasSlot.id),
    account: SEED_PATIENT_SESSION_ACCOUNTS.find((a) => a.patientId === 'pat-lucas'),
    financials: SEED_FINANCIALS,
    primaryPatientId: SEED_PATIENT.id,
    primaryTasks: SEED_TASKS,
    secondaryTasks: SEED_SECONDARY_TASKS,
    anamnesisRequests: SEED_ANAMNESIS_REQUESTS,
    financialGatePolicy: SEED_SESSION_POLICY.financialGatePolicy,
  });

  assert.match(lucasCtx.financialBadge.label, /Pendência Financeira/);
  assert.equal(lucasCtx.financialBadge.tone, 'danger');
  assert.equal(lucasCtx.hasFinancialBlocker, true);
});

test('buildCrmPriorityRadar prioritizes high-severity chat consumption, overdue billing, and clinical alerts across canonical patients', () => {
  const radar = buildCrmPriorityRadar({
    primaryPatient: SEED_PATIENT,
    rosterPatients: SEED_ROSTER_PATIENTS,
    accounts: SEED_PATIENT_SESSION_ACCOUNTS,
    financials: SEED_FINANCIALS,
    smartChatThreads: SEED_SMART_CHAT_THREADS,
    alerts: SEED_ALERTS,
    moodHistory: SEED_MOOD_HISTORY,
    secondaryMoods: SEED_SECONDARY_MOODS,
    anamnesisRequests: SEED_ANAMNESIS_REQUESTS,
  });

  assert.ok(radar.length >= 3, 'Should generate at least 3 priority CRM items');

  // Sofia Mendes has 75 min off-session chat -> adjust_package
  const sofiaChatAlert = radar.find(
    (item) => item.patientId === 'pat-sofia' && item.actionType === 'adjust_package',
  );
  assert.ok(sofiaChatAlert, 'Expected adjust_package alert for Sofia Mendes');
  assert.equal(sofiaChatAlert.severity, 'alta');

  // Lucas Almeida has overdue invoice -> open_chat
  const lucasBillingAlert = radar.find(
    (item) => item.patientId === 'pat-lucas' && item.actionType === 'open_chat',
  );
  assert.ok(lucasBillingAlert, 'Expected open_chat alert for Lucas Almeida overdue billing');

  // Clinical alert pointing to open_record must exist
  const clinicalAlert = radar.find((item) => item.actionType === 'open_record');
  assert.ok(clinicalAlert, 'Expected at least one clinical open_record alert');

  // High severity items must come before media/normal
  const rank = { alta: 0, media: 1, normal: 2 };
  for (let i = 1; i < radar.length; i += 1) {
    assert.ok(rank[radar[i - 1].severity] <= rank[radar[i].severity]);
  }
});

test('buildCrmPriorityRadar places ethical SOS opt-in signals at the top of priority radar', () => {
  const radar = buildCrmPriorityRadar({
    primaryPatient: SEED_PATIENT,
    rosterPatients: SEED_ROSTER_PATIENTS,
    accounts: SEED_PATIENT_SESSION_ACCOUNTS,
    financials: SEED_FINANCIALS,
    smartChatThreads: SEED_SMART_CHAT_THREADS,
    alerts: SEED_ALERTS,
    moodHistory: SEED_MOOD_HISTORY,
    secondaryMoods: SEED_SECONDARY_MOODS,
    anamnesisRequests: SEED_ANAMNESIS_REQUESTS,
    sosSignals: [
      {
        id: 'sos-test-1',
        patientId: 'pat-ana',
        patientName: 'Ana Clara',
        professionalId: 'pro-camila',
        professionalName: 'Dra. Camila Mendes',
        createdAtLabel: 'Hoje · 16:40',
        quietHoursActive: false,
        status: 'enviado',
        noteSummary: 'Pico de ansiedade antes da reunião',
      },
    ],
  });

  assert.equal(radar[0].category, 'alerta_sos');
  assert.equal(radar[0].severity, 'alta');
  assert.equal(radar[0].patientId, 'pat-ana');
});
