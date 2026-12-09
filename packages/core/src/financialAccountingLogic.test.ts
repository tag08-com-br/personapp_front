import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ACCOUNTANT_CLINICAL_PRIVACY_NOTICE,
  ACCOUNTANT_EXPORT_HEADERS,
  STANDARD_ACCOUNTANT_SERVICE_NATURE,
  buildFiscalDocumentForRecord,
  buildReimbursementDossier,
  buildShieldedAccountantCsv,
  buildShieldedAccountantExport,
  calculateFinancialHealthReport,
  calculatePatientIrpfSummary,
  calculatePaymentFeeBreakdown,
  calculateProgressivePfMonthlyTax,
  getPaymentMethodLabel,
  getPaymentStatusLabel,
  processPackagePurchase,
} from './financialAccountingLogic';
import {
  SEED_CLINIC_EXPENSES,
  SEED_CLINICAL_SESSIONS,
  SEED_FINANCIALS,
  SEED_FISCAL_DOCUMENTS,
  SEED_PATIENT_SESSION_ACCOUNTS,
  SEED_TAX_PROFILE,
} from './seedData';

test('administrative payment methods operate with direct clinic settlement and zero platform split retention', () => {
  const pixDireto = calculatePaymentFeeBreakdown({ grossAmount: 240, method: 'pix_direto' });
  assert.equal(pixDireto.methodLabel, 'Pix Direto');
  assert.equal(pixDireto.gatewayFeeAmount, 0);
  assert.equal(pixDireto.netReceivedAmount, 240);

  const ted = calculatePaymentFeeBreakdown({ grossAmount: 240, method: 'transferencia_ted' });
  assert.equal(ted.methodLabel, 'Transferência / TED');
  assert.equal(ted.gatewayFeeAmount, 0);

  const maquininha = calculatePaymentFeeBreakdown({ grossAmount: 200, method: 'cartao_externo' });
  assert.equal(maquininha.methodLabel, 'Cartão Externo / Maquininha');
  assert.equal(maquininha.gatewayFeeAmount, 0);
  assert.equal(maquininha.netReceivedAmount, 200);

  const dinheiro = calculatePaymentFeeBreakdown({ grossAmount: 280, method: 'dinheiro' });
  assert.equal(dinheiro.methodLabel, 'Dinheiro');
  assert.equal(dinheiro.gatewayFeeAmount, 0);

  // Legacy method aliases normalize gracefully
  assert.equal(getPaymentMethodLabel('cartao_vista'), 'Cartão Externo / Maquininha');
  assert.equal(getPaymentMethodLabel('boleto'), 'Transferência / TED');
});

test('status labels and financial health report accurately track Quitado, Pendente, and Parcial records', () => {
  assert.equal(getPaymentStatusLabel('pago'), 'Quitado');
  assert.equal(getPaymentStatusLabel('pendente'), 'Pendente');
  assert.equal(getPaymentStatusLabel('parcial'), 'Parcial');

  const mixedRecords = [
    {
      id: 'fin-q',
      patientId: 'pat-ana',
      patientName: 'Ana Clara',
      dateLabel: '04 Dez 2026',
      timeLabel: '14:00',
      modality: 'Videochamada' as const,
      amount: 1000,
      paidAmount: 1000,
      status: 'pago' as const,
      receiptCode: 'REC-Q',
      paymentMethod: 'pix_direto' as const,
      gatewayFeeAmount: 0,
      netReceivedAmount: 1000,
      costCenter: 'pacotes' as const,
    },
    {
      id: 'fin-parcial',
      patientId: 'pat-sofia',
      patientName: 'Sofia Mendes',
      dateLabel: '04 Dez 2026',
      timeLabel: '17:00',
      modality: 'Presencial' as const,
      amount: 300,
      paidAmount: 150,
      status: 'parcial' as const,
      receiptCode: 'REC-P',
      paymentMethod: 'dinheiro' as const,
      gatewayFeeAmount: 0,
      netReceivedAmount: 300,
      costCenter: 'presencial' as const,
    },
  ];

  const pjReport = calculateFinancialHealthReport({
    financials: mixedRecords,
    expenses: [],
    taxProfile: { ...SEED_TAX_PROFILE, regime: 'pj_simples_fator_r', customPjRatePct: 6 },
  });

  // 1000 (Quitado) + 150 (Parcial recebido) = 1150 realized; 150 remaining in futureReceivables
  assert.equal(pjReport.grossPaidRevenue, 1150);
  assert.equal(pjReport.futureReceivablesAmount, 150);
  assert.equal(pjReport.totalGatewayFees, 0);
  assert.equal(pjReport.taxProvisionVault, 69); // 6% of 1150
  assert.equal(pjReport.realFreePocketAmount, 1081);

  // PF alert check on R$ 5.000
  const pfReport = calculateFinancialHealthReport({
    financials: [{ ...mixedRecords[0], amount: 5000, paidAmount: 5000 }],
    expenses: [],
    taxProfile: { ...SEED_TAX_PROFILE, regime: 'pf_carne_leao', pfToCnpjAlertThreshold: 4500 },
  });
  assert.equal(pfReport.pfToCnpjAlert.triggered, true);
  assert.ok(pfReport.pfToCnpjAlert.estimatedMonthlySavings > 0);
  assert.ok(calculateProgressivePfMonthlyTax(5000).taxAmount > 300);
});

test('fiscal emission generates NFS-e (PJ) or Receita Saúde (PF) idempotently and blocks unpaid records', () => {
  const unpaidRecord = SEED_FINANCIALS.find((f) => f.status === 'pendente')!;
  const blocked = buildFiscalDocumentForRecord({
    record: unpaidRecord,
    existingDocs: SEED_FISCAL_DOCUMENTS,
    taxProfile: SEED_TAX_PROFILE,
    professionalName: 'Dra. Camila Mendes',
    patientCpf: '384.912.640-18',
    issuedAtLabel: '04 Dez 2026',
  });
  assert.equal(blocked.created, false);
  assert.equal(blocked.document, null);

  const readyPaidRecord = SEED_FINANCIALS.find((f) => f.id === 'fin-2')!;
  const issued = buildFiscalDocumentForRecord({
    record: readyPaidRecord,
    existingDocs: SEED_FISCAL_DOCUMENTS,
    taxProfile: SEED_TAX_PROFILE,
    professionalName: 'Dra. Camila Mendes',
    patientCpf: '412.605.198-40',
    issuedAtLabel: '04 Dez 2026',
  });
  assert.equal(issued.created, true);
  assert.equal(issued.document?.kind, 'nfse_pj');
  assert.equal(issued.document?.deductibleIrpf, true);

  const replay = buildFiscalDocumentForRecord({
    record: readyPaidRecord,
    existingDocs: [...SEED_FISCAL_DOCUMENTS, issued.document!],
    taxProfile: SEED_TAX_PROFILE,
    professionalName: 'Dra. Camila Mendes',
    patientCpf: '412.605.198-40',
    issuedAtLabel: '04 Dez 2026',
  });
  assert.equal(replay.created, false);
});

test('patient IRPF vault totals R$ 2.400 deductible receipts and reimbursement dossier bundles attendance report', () => {
  const irpf = calculatePatientIrpfSummary(SEED_FISCAL_DOCUMENTS, 'pat-ana');
  assert.equal(irpf.totalDeductibleYear, 2400);
  assert.equal(irpf.documentCount, 3);
  assert.equal(irpf.estimatedIrpfRefund275, 660);
  assert.equal(irpf.allValidated, true);

  const dossier = buildReimbursementDossier({
    patientId: 'pat-ana',
    patientName: 'Ana Clara',
    patientCpf: '384.912.640-18',
    documents: SEED_FISCAL_DOCUMENTS,
    sessions: SEED_CLINICAL_SESSIONS,
    generatedAtLabel: '04 Dez 2026',
  });

  assert.equal(dossier.totalReimbursableAmount, 2400);
  assert.equal(dossier.includedDocumentsCount, 3);
  assert.equal(dossier.includedSessionsCount, 1);
  assert.match(dossier.exportTextContent, /E2E-LOG-849210/);
  assert.match(dossier.exportTextContent, /CRP 06\/148290/);
});

test('package purchase adds credits with administrative payment method and supports Quitado/Parcial/Pendente', () => {
  const anaAccount = SEED_PATIENT_SESSION_ACCOUNTS[0];
  const result = processPackagePurchase({
    account: anaAccount,
    sessionsQuantity: 4,
    unitPrice: 240,
    method: 'cartao_externo',
    settlementStatus: 'pago',
    dateLabel: '04 Dez 2026',
    timeLabel: '14:15',
    nextRenewalDateLabel: '04 Fev 2027',
  });

  assert.equal(result.updatedAccount.packageRemainingCredits, anaAccount.packageRemainingCredits + 4);
  assert.equal(result.updatedAccount.nextRenewalDateLabel, '04 Fev 2027');
  assert.equal(result.financialRecord.amount, 960);
  assert.equal(result.financialRecord.status, 'pago');
  assert.equal(result.financialRecord.paymentMethod, 'cartao_externo');
  assert.equal(result.financialRecord.gatewayFeeAmount, 0);
  assert.equal(result.financialRecord.netReceivedAmount, 960);
  assert.equal(result.financialRecord.costCenter, 'pacotes');
  assert.equal(result.financialRecord.fiscalStatus, 'pronto_emitir');
  assert.ok(SEED_CLINIC_EXPENSES.length >= 3);
});

test('shielded accountant export exposes strictly the 8 allowed columns and omits all clinical data', () => {
  const pkg = buildShieldedAccountantExport({
    financials: SEED_FINANCIALS,
    fiscalDocuments: SEED_FISCAL_DOCUMENTS,
    taxProfile: SEED_TAX_PROFILE,
    effectiveTaxRatePct: 6,
    getPatientCpf: (id) =>
      id === 'pat-ana' ? '384.912.640-18' : id === 'pat-lucas' ? '412.605.198-40' : '419.503.228-74',
  });

  assert.equal(pkg.privacyNotice, ACCOUNTANT_CLINICAL_PRIVACY_NOTICE);
  assert.deepEqual(pkg.headers, ACCOUNTANT_EXPORT_HEADERS);
  assert.equal(pkg.headers.length, 8);
  assert.ok(pkg.rows.length >= 2);

  for (const row of pkg.rows) {
    assert.deepEqual(Object.keys(row), [
      'dataQuitacao',
      'idFiscalOuRecibo',
      'nomeCompletoPagador',
      'cpfPagador',
      'naturezaServico',
      'valorBruto',
      'impostoProvisionado',
      'statusFiscal',
    ]);
    assert.equal(row.naturezaServico, STANDARD_ACCOUNTANT_SERVICE_NATURE);
  }

  const csv = buildShieldedAccountantCsv(pkg);
  const headerColumns = csv.replace(/^\uFEFF/, '').split('\n')[0].split(';');
  assert.equal(headerColumns.length, 8);
  assert.deepEqual(headerColumns, [...ACCOUNTANT_EXPORT_HEADERS]);

  // Verify zero clinical terms leak into CSV
  const forbiddenClinicalTerms = [
    'Prontuário',
    'Diagnóstico',
    'Queixa',
    'Ansiedade',
    'Insônia',
    'Diário',
    'Anamnese',
    'Falta <24h',
    'Videochamada',
    'Presencial',
    'Avaliação clínica',
  ];
  for (const term of forbiddenClinicalTerms) {
    assert.equal(
      csv.toLowerCase().includes(term.toLowerCase()),
      false,
      `Accountant CSV must not leak clinical/session detail "${term}"`,
    );
  }
});

test('Sprint D financial intelligence computes Hero Tax Vault, Comparative Series, Service Origin Split, Extrato Vivo grouping, and Fiscal Goals', async () => {
  const {
    buildComparativeCashflowSeries,
    computeFinancialHeroVaultSummary,
    computeFiscalGoalsProgress,
    computeRevenueOriginByService,
    groupExtratoVivoByDate,
  } = await import('./financialAccountingLogic');

  const reportAt15 = calculateFinancialHealthReport({
    financials: SEED_FINANCIALS,
    expenses: SEED_CLINIC_EXPENSES,
    taxProfile: { ...SEED_TAX_PROFILE, regime: 'pj_simples_fator_r', customPjRatePct: 15 },
  });

  const hero = computeFinancialHeroVaultSummary({
    report: reportAt15,
    financials: SEED_FINANCIALS,
    taxProfile: { ...SEED_TAX_PROFILE, regime: 'pj_simples_fator_r', customPjRatePct: 15 },
  });

  assert.equal(hero.grossPaidRevenue, 1800);
  assert.equal(hero.estimatedTaxReserve, 270); // 15% of 1800
  assert.equal(hero.netReceivedRevenue, 1530);
  assert.equal(hero.pendingReceivablesAmount, 760); // 240 + 280 + 240
  assert.equal(hero.pendingCount, 3);

  // Disabling default tax reserve sets tax vault to 0
  const pausedTaxReport = calculateFinancialHealthReport({
    financials: SEED_FINANCIALS,
    expenses: SEED_CLINIC_EXPENSES,
    taxProfile: { ...SEED_TAX_PROFILE, applyDefaultTaxReserve: false },
  });
  assert.equal(pausedTaxReport.taxProvisionVault, 0);
  assert.equal(pausedTaxReport.effectiveTaxRatePct, 0);

  // Comparative series supports both Semanal and Mensal
  const weekly = buildComparativeCashflowSeries({
    report: reportAt15,
    taxProfile: { ...SEED_TAX_PROFILE, customPjRatePct: 15 },
    period: 'semanal',
  });
  const monthly = buildComparativeCashflowSeries({
    report: reportAt15,
    taxProfile: { ...SEED_TAX_PROFILE, customPjRatePct: 15 },
    period: 'mensal',
  });
  assert.equal(weekly.length, 4);
  assert.equal(weekly[3].grossAmount, 1800);
  assert.equal(weekly[3].netAmount, 1530);
  assert.equal(monthly.length, 4);
  assert.ok(monthly[3].grossAmount > monthly[3].netAmount);

  // Service origin breakdown covers Sessão Individual, Pacote Mensal, Terapia de Casal
  const origin = computeRevenueOriginByService({
    financials: SEED_FINANCIALS,
    report: reportAt15,
    taxProfile: { ...SEED_TAX_PROFILE, customPjRatePct: 15 },
  });
  assert.equal(origin.services.length, 3);
  assert.equal(origin.services.find((s) => s.key === 'pacote_mensal')?.amount, 1200);
  assert.equal(origin.services.find((s) => s.key === 'terapia_casal')?.amount, 360);
  assert.equal(origin.services.find((s) => s.key === 'sessao_individual')?.amount, 240);
  assert.equal(origin.destinationSplit.taxReserveAmount, 270);
  assert.equal(origin.destinationSplit.netAvailableAmount, 1530);

  // Extrato Vivo groups into Hoje, Ontem, Anteriores
  const groups = groupExtratoVivoByDate({
    financials: SEED_FINANCIALS,
    fiscalDocuments: SEED_FISCAL_DOCUMENTS,
  });
  assert.deepEqual(
    groups.map((g) => g.label),
    ['Hoje', 'Ontem', 'Anteriores'],
  );
  assert.equal(groups[0].items.length, 3);
  assert.equal(groups[1].items.length, 2);
  assert.equal(groups[2].items.length, 2);

  // Fiscal Goals & CPF guard
  const goals = computeFiscalGoalsProgress({
    report: reportAt15,
    fiscalDocuments: SEED_FISCAL_DOCUMENTS,
    taxProfile: { ...SEED_TAX_PROFILE, monthlyRevenueGoal: 6000 },
  });
  assert.equal(goals.monthlyGoal.targetAmount, 6000);
  assert.equal(goals.monthlyGoal.progressPct, 30);
  assert.equal(goals.annualTaxLimit.ceilingAmount, 180000);

  const blockedMissingCpf = buildFiscalDocumentForRecord({
    record: SEED_FINANCIALS.find((f) => f.id === 'fin-2')!,
    existingDocs: SEED_FISCAL_DOCUMENTS,
    taxProfile: { ...SEED_TAX_PROFILE, requirePatientCpfForReceipt: true },
    professionalName: 'Dra. Camila Mendes',
    patientCpf: '000.000.000-00',
    issuedAtLabel: '04 Dez 2026',
  });
  assert.equal(blockedMissingCpf.created, false);
  assert.match(blockedMissingCpf.reason ?? '', /CPF/i);
});

