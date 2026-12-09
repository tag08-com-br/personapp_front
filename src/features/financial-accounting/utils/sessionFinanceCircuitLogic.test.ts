import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SEED_CLINIC_EXPENSES,
  SEED_CLINICAL_SESSIONS,
  SEED_FINANCIALS,
  SEED_FISCAL_DOCUMENTS,
  SEED_PATIENT,
  SEED_PATIENT_SESSION_ACCOUNTS,
  SEED_SESSION_POLICY,
  SEED_TASKS,
  SEED_TAX_PROFILE,
  buildFiscalDocumentForRecord,
  calculateFinancialHealthReport,
  executeSessionDominoEffect,
} from '../../../../packages/core/src/index';
import {
  buildPatientWalletAttendanceAndIrpf,
  buildRealizedCashflowTransactions,
  getCanonicalPatientCpf,
} from './sessionFinanceCircuitLogic';

test('buildRealizedCashflowTransactions computes gross, gateway fee, tax provision, and real net for newly finished session', () => {
  const anaSession = {
    ...SEED_CLINICAL_SESSIONS[0],
    status: 'em_andamento' as const,
  };
  const anaAccount = SEED_PATIENT_SESSION_ACCOUNTS[0];

  const domino = executeSessionDominoEffect({
    session: anaSession,
    outcome: 'concluida',
    actualDurationMinutes: 58,
    compensateMinuteBank: true,
    professionalPrivateNotes: 'Evolução positiva.',
    patientSessionNotes: '',
    account: anaAccount,
    financials: SEED_FINANCIALS,
    patientTasks: SEED_TASKS,
    policy: SEED_SESSION_POLICY,
    nowTimeLabel: '14:58',
    nowDateLabel: '04 Dez 2026',
  });

  assert.equal(domino.applied, true);

  const health = calculateFinancialHealthReport({
    financials: domino.nextFinancials,
    expenses: SEED_CLINIC_EXPENSES,
    taxProfile: SEED_TAX_PROFILE,
  });

  const rows = buildRealizedCashflowTransactions({
    financials: domino.nextFinancials,
    taxProfile: SEED_TAX_PROFILE,
    effectiveTaxRatePct: health.effectiveTaxRatePct,
  });

  const latest = rows[0];
  assert.equal(latest.record.patientId, 'pat-ana');
  assert.equal(latest.originLabel, 'Sessão concluída');
  assert.equal(latest.patientCpf, '389.412.708-19');
  assert.equal(latest.grossAmount, 240);
  assert.equal(latest.gatewayFeeAmount, 0);
  // PJ Simples 6%: 240 * 0.06 = 14.40 -> 240 - 14.40 = 225.60
  assert.equal(latest.taxProvisionAmount, 14.4);
  assert.equal(latest.realNetAmount, 225.6);
});

test('buildPatientWalletAttendanceAndIrpf generates official attendance certificate and updates IRPF deductible total without double-counting after NFS-e issuance', () => {
  const beforeSummary = buildPatientWalletAttendanceAndIrpf({
    patientId: SEED_PATIENT.id,
    patientName: SEED_PATIENT.name,
    professionalRegistry: SEED_TAX_PROFILE.registryCode,
    professionalTaxId: SEED_TAX_PROFILE.cnpjOrCpf,
    fiscalDocuments: SEED_FISCAL_DOCUMENTS,
    financials: SEED_FINANCIALS,
    sessions: SEED_CLINICAL_SESSIONS,
  });

  const anaSession = {
    ...SEED_CLINICAL_SESSIONS[0],
    status: 'em_andamento' as const,
  };
  const anaAccount = SEED_PATIENT_SESSION_ACCOUNTS[0];

  const domino = executeSessionDominoEffect({
    session: anaSession,
    outcome: 'concluida',
    actualDurationMinutes: 58,
    compensateMinuteBank: true,
    professionalPrivateNotes: 'Sessão encerrada.',
    patientSessionNotes: '',
    account: anaAccount,
    financials: SEED_FINANCIALS,
    patientTasks: SEED_TASKS,
    policy: SEED_SESSION_POLICY,
    nowTimeLabel: '14:58',
    nowDateLabel: '04 Dez 2026',
  });

  const nextSessions = SEED_CLINICAL_SESSIONS.map((s) =>
    s.id === anaSession.id ? domino.updatedSession : s,
  );

  // Immediately after concluding session (before NFS-e is manually emitted)
  const afterFinishSummary = buildPatientWalletAttendanceAndIrpf({
    patientId: SEED_PATIENT.id,
    patientName: SEED_PATIENT.name,
    professionalRegistry: SEED_TAX_PROFILE.registryCode,
    professionalTaxId: SEED_TAX_PROFILE.cnpjOrCpf,
    fiscalDocuments: SEED_FISCAL_DOCUMENTS,
    financials: domino.nextFinancials,
    sessions: nextSessions,
    recentSessionIds: [anaSession.id],
  });

  assert.equal(
    afterFinishSummary.attendanceCertificates.length,
    beforeSummary.attendanceCertificates.length + 1,
  );
  assert.equal(afterFinishSummary.attendanceCertificates[0].durationMinutes, 58);
  assert.equal(afterFinishSummary.attendanceCertificates[0].fiscalStatus, 'aguardando_nfse');
  assert.equal(
    afterFinishSummary.totalDeductibleUpdated,
    Math.round((beforeSummary.totalDeductibleUpdated + 240) * 100) / 100,
  );

  // After professional emits NFS-e for that exact record, deductible total must NOT double-count!
  const newFinRecord = domino.nextFinancials[0];
  const emit = buildFiscalDocumentForRecord({
    record: newFinRecord,
    existingDocs: SEED_FISCAL_DOCUMENTS,
    taxProfile: SEED_TAX_PROFILE,
    professionalName: 'Dra. Camila Mendes',
    patientCpf: getCanonicalPatientCpf('pat-ana'),
    relatedSession: domino.updatedSession,
    issuedAtLabel: '04 Dez 2026',
  });
  assert.equal(emit.created, true);
  assert.ok(emit.document);

  const afterEmitSummary = buildPatientWalletAttendanceAndIrpf({
    patientId: SEED_PATIENT.id,
    patientName: SEED_PATIENT.name,
    professionalRegistry: SEED_TAX_PROFILE.registryCode,
    professionalTaxId: SEED_TAX_PROFILE.cnpjOrCpf,
    fiscalDocuments: [emit.document, ...SEED_FISCAL_DOCUMENTS],
    financials: domino.nextFinancials,
    sessions: nextSessions,
  });

  assert.equal(afterEmitSummary.totalDeductibleUpdated, afterFinishSummary.totalDeductibleUpdated);
  assert.equal(afterEmitSummary.attendanceCertificates[0].fiscalStatus, 'emitido');
  assert.equal(afterEmitSummary.attendanceCertificates[0].fiscalNumberCode, emit.document.numberCode);
});
