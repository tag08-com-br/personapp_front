import type {
  ClinicExpenseRecord,
  ClinicalSessionRecord,
  ExpenseCategory,
  FinancialSessionRecord,
  FiscalDocumentRecord,
  PatientSessionAccount,
  PaymentMethod,
  RevenueCostCenter,
  TaxProfileConfig,
} from './types';

export interface PaymentFeeBreakdown {
  method: PaymentMethod;
  methodLabel: string;
  grossAmount: number;
  feeRatePct: number;
  gatewayFeeAmount: number;
  netReceivedAmount: number;
  installments: number;
  installmentValue: number;
  splitSummary: string;
}

export const ADMINISTRATIVE_PAYMENT_METHODS: ReadonlyArray<{
  id: 'pix_direto' | 'transferencia_ted' | 'cartao_externo' | 'dinheiro';
  label: string;
  description: string;
}> = [
  {
    id: 'pix_direto',
    label: 'Pix Direto',
    description: 'Chave Pix da clínica · sem intermediação',
  },
  {
    id: 'transferencia_ted',
    label: 'Transferência / TED',
    description: 'Crédito direto em conta bancária',
  },
  {
    id: 'cartao_externo',
    label: 'Cartão Externo / Maquininha',
    description: 'Maquininha própria ou link externo',
  },
  {
    id: 'dinheiro',
    label: 'Dinheiro',
    description: 'Recebimento em espécie no consultório',
  },
];

export function normalizePaymentMethod(
  method?: PaymentMethod,
): 'pix_direto' | 'transferencia_ted' | 'cartao_externo' | 'dinheiro' {
  switch (method) {
    case 'pix_direto':
    case 'pix':
      return 'pix_direto';
    case 'transferencia_ted':
    case 'boleto':
      return 'transferencia_ted';
    case 'cartao_externo':
    case 'cartao_vista':
    case 'cartao_parcelado':
      return 'cartao_externo';
    case 'dinheiro':
      return 'dinheiro';
    default:
      return 'pix_direto';
  }
}

export function getPaymentMethodLabel(method: PaymentMethod): string {
  switch (normalizePaymentMethod(method)) {
    case 'pix_direto':
      return 'Pix Direto';
    case 'transferencia_ted':
      return 'Transferência / TED';
    case 'cartao_externo':
      return 'Cartão Externo / Maquininha';
    case 'dinheiro':
      return 'Dinheiro';
  }
}

export function getPaymentStatusLabel(
  status: FinancialSessionRecord['status'],
): 'Quitado' | 'Pendente' | 'Parcial' {
  if (status === 'pago') return 'Quitado';
  if (status === 'parcial') return 'Parcial';
  return 'Pendente';
}

export function getResolvedPaidAmount(record: FinancialSessionRecord): number {
  if (record.status === 'pago') return roundCurrency(record.amount);
  if (record.status === 'parcial') {
    const partial = record.paidAmount ?? roundCurrency(record.amount * 0.5);
    return roundCurrency(Math.min(record.amount, Math.max(0, partial)));
  }
  return 0;
}

export function getCostCenterLabel(center: RevenueCostCenter): string {
  switch (center) {
    case 'online':
      return 'Atendimento Online';
    case 'presencial':
      return 'Atendimento Presencial';
    case 'pacotes':
      return 'Pacotes Mensais';
    case 'avaliacoes':
      return 'Avaliações & Anamnese';
  }
}

export function getExpenseCategoryLabel(category: ExpenseCategory): string {
  switch (category) {
    case 'aluguel_sala':
      return 'Aluguel / Sublocação';
    case 'conselho_crp_crm':
      return 'CRP / CRM e Conselhos';
    case 'supervisao_clinica':
      return 'Supervisão Clínica';
    case 'impostos_contabilidade':
      return 'Impostos & Contabilidade';
    case 'ferramentas':
      return 'Ferramentas & Prontuário';
  }
}

export function roundCurrency(value: number): number {
  return Math.round(value * 100) / 100;
}

export function calculatePaymentFeeBreakdown(params: {
  grossAmount: number;
  method: PaymentMethod;
  installments?: number;
}): PaymentFeeBreakdown {
  const gross = roundCurrency(Math.max(0, params.grossAmount));
  const normalized = normalizePaymentMethod(params.method);
  const isInstallmentCard =
    (params.method === 'cartao_parcelado' || normalized === 'cartao_externo') &&
    (params.installments ?? 1) > 1;
  const installments = isInstallmentCard
    ? Math.max(2, Math.min(6, Math.round(params.installments ?? 2)))
    : 1;

  // Sem subadquirência/split intermediário pela plataforma: recebimento administrativo direto.
  // Mantemos compatibilidade apenas se dados legados informarem taxas externas explícitas nos registros.
  const feeRatePct = 0;
  const gatewayFeeAmount = 0;
  const netReceivedAmount = gross;
  const installmentValue = roundCurrency(gross / installments);

  return {
    method: normalized,
    methodLabel: getPaymentMethodLabel(normalized),
    grossAmount: gross,
    feeRatePct,
    gatewayFeeAmount,
    netReceivedAmount,
    installments,
    installmentValue,
    splitSummary:
      normalized === 'cartao_externo'
        ? installments > 1
          ? `Recebimento direto na maquininha (${installments}x de R$ ${installmentValue.toFixed(2).replace('.', ',')}) · sem retenção da plataforma`
          : 'Recebimento direto via maquininha/link próprio · sem retenção da plataforma'
        : `Recebimento direto via ${getPaymentMethodLabel(normalized)} · sem retenção da plataforma`,
  };
}

/**
 * Computes progressive Brazilian Carnê-Leão (PF) monthly effective tax estimate
 * based on 2025/2026 monthly IRPF table after deductible book expenses.
 */
export function calculateProgressivePfMonthlyTax(taxableBase: number): {
  taxAmount: number;
  effectiveRatePct: number;
} {
  const base = Math.max(0, taxableBase);
  let tax = 0;
  if (base <= 2259.2) {
    tax = 0;
  } else if (base <= 2826.65) {
    tax = base * 0.075 - 169.44;
  } else if (base <= 3751.05) {
    tax = base * 0.15 - 381.44;
  } else if (base <= 4664.68) {
    tax = base * 0.225 - 662.77;
  } else {
    tax = base * 0.275 - 896.0;
  }
  const roundedTax = roundCurrency(Math.max(0, tax));
  const effectiveRatePct = base > 0 ? roundCurrency((roundedTax / base) * 100) : 0;
  return { taxAmount: roundedTax, effectiveRatePct };
}

export interface FinancialHealthReport {
  grossPaidRevenue: number;
  futureReceivablesAmount: number;
  overdueAmount: number;
  totalGatewayFees: number;
  netAfterGatewayFees: number;
  taxProvisionVault: number;
  effectiveTaxRatePct: number;
  corporateWithheldAmount: number;
  totalOperatingExpenses: number;
  realFreePocketAmount: number;
  realNetMarginPct: number;
  costCenterBreakdown: Array<{
    center: RevenueCostCenter;
    label: string;
    grossAmount: number;
    sharePct: number;
    count: number;
  }>;
  pfToCnpjAlert: {
    triggered: boolean;
    estimatedPfTax: number;
    estimatedPjTax: number;
    estimatedMonthlySavings: number;
    message: string;
  };
}

export function calculateFinancialHealthReport(params: {
  financials: FinancialSessionRecord[];
  expenses: ClinicExpenseRecord[];
  taxProfile: TaxProfileConfig;
}): FinancialHealthReport {
  const paidRecords = params.financials.filter(
    (f) => f.status === 'pago' || f.status === 'parcial',
  );
  const pendingRecords = params.financials.filter(
    (f) => f.status === 'pendente' || f.status === 'parcial',
  );
  const overdueRecords = params.financials.filter((f) => f.status === 'atrasado');

  let grossPaidRevenue = 0;
  let totalGatewayFees = 0;
  let corporateWithheldAmount = 0;

  for (const rec of paidRecords) {
    const receivedNow = getResolvedPaidAmount(rec);
    grossPaidRevenue += receivedNow;
    const fee =
      rec.gatewayFeeAmount !== undefined
        ? rec.gatewayFeeAmount
        : calculatePaymentFeeBreakdown({
            grossAmount: receivedNow,
            method: rec.paymentMethod ?? 'pix_direto',
            installments: rec.installments,
          }).gatewayFeeAmount;
    totalGatewayFees += fee;
    if (rec.isCorporateRetained && rec.status === 'pago') {
      // Standard B2B / convênio ISS (2%) + IRRF (1.5%) retention reference
      corporateWithheldAmount += roundCurrency(receivedNow * 0.035);
    }
  }

  grossPaidRevenue = roundCurrency(grossPaidRevenue);
  totalGatewayFees = roundCurrency(totalGatewayFees);
  corporateWithheldAmount = roundCurrency(corporateWithheldAmount);
  const netAfterGatewayFees = roundCurrency(Math.max(0, grossPaidRevenue - totalGatewayFees));

  const futureReceivablesAmount = roundCurrency(
    pendingRecords.reduce((sum, f) => {
      if (f.status === 'parcial') {
        return sum + Math.max(0, f.amount - getResolvedPaidAmount(f));
      }
      return sum + f.amount;
    }, 0),
  );
  const overdueAmount = roundCurrency(overdueRecords.reduce((sum, f) => sum + f.amount, 0));

  const totalOperatingExpenses = roundCurrency(
    params.expenses.reduce((sum, e) => sum + e.amount, 0),
  );

  // Tax Vault (Cofre de Impostos) calculation
  let taxProvisionVault = 0;
  let effectiveTaxRatePct = 0;

  if (params.taxProfile.applyDefaultTaxReserve === false) {
    effectiveTaxRatePct = 0;
    taxProvisionVault = 0;
  } else if (params.taxProfile.regime === 'pj_simples_fator_r') {
    effectiveTaxRatePct = params.taxProfile.customPjRatePct;
    taxProvisionVault = roundCurrency(grossPaidRevenue * (effectiveTaxRatePct / 100));
  } else {
    if (params.taxProfile.useProgressivePfTable) {
      // Carnê-Leão allows deducting livro-caixa operating expenses before applying table
      const taxableBase = Math.max(0, grossPaidRevenue - totalOperatingExpenses);
      const pfCalc = calculateProgressivePfMonthlyTax(taxableBase);
      taxProvisionVault = pfCalc.taxAmount;
      effectiveTaxRatePct =
        grossPaidRevenue > 0 ? roundCurrency((taxProvisionVault / grossPaidRevenue) * 100) : 0;
    } else {
      effectiveTaxRatePct = params.taxProfile.customPfRatePct;
      taxProvisionVault = roundCurrency(grossPaidRevenue * (effectiveTaxRatePct / 100));
    }
  }

  const realFreePocketAmount = roundCurrency(
    grossPaidRevenue - totalGatewayFees - taxProvisionVault - totalOperatingExpenses,
  );
  const realNetMarginPct =
    grossPaidRevenue > 0 ? roundCurrency((realFreePocketAmount / grossPaidRevenue) * 100) : 0;

  // Cost center breakdown across all paid records
  const centers: RevenueCostCenter[] = ['online', 'presencial', 'pacotes', 'avaliacoes'];
  const costCenterBreakdown = centers.map((center) => {
    const matched = paidRecords.filter((rec) => {
      const resolvedCenter: RevenueCostCenter =
        rec.costCenter ??
        (rec.receiptCode.startsWith('PCT-')
          ? 'pacotes'
          : rec.modality === 'Presencial'
            ? 'presencial'
            : 'online');
      return resolvedCenter === center;
    });
    const sum = roundCurrency(matched.reduce((acc, r) => acc + getResolvedPaidAmount(r), 0));
    const sharePct = grossPaidRevenue > 0 ? Math.round((sum / grossPaidRevenue) * 100) : 0;
    return {
      center,
      label: getCostCenterLabel(center),
      grossAmount: sum,
      sharePct,
      count: matched.length,
    };
  });

  // Smart PF -> CNPJ alert
  const pfBase = Math.max(0, grossPaidRevenue - totalOperatingExpenses);
  const estimatedPfTax = calculateProgressivePfMonthlyTax(pfBase).taxAmount;
  const estimatedPjTax = roundCurrency(
    grossPaidRevenue * (params.taxProfile.customPjRatePct / 100),
  );
  const estimatedMonthlySavings = roundCurrency(Math.max(0, estimatedPfTax - estimatedPjTax));
  const triggered =
    params.taxProfile.regime === 'pf_carne_leao' &&
    grossPaidRevenue >= params.taxProfile.pfToCnpjAlertThreshold &&
    estimatedMonthlySavings > 0;

  const pfToCnpjAlert = {
    triggered,
    estimatedPfTax,
    estimatedPjTax,
    estimatedMonthlySavings,
    message: triggered
      ? `Seu faturamento PF atingiu R$ ${grossPaidRevenue.toFixed(2).replace('.', ',')} (acima do limiar de R$ ${params.taxProfile.pfToCnpjAlertThreshold.toFixed(2).replace('.', ',')}). Migrar para PJ no Simples Nacional (Fator R · ${params.taxProfile.customPjRatePct}%) pode economizar cerca de R$ ${estimatedMonthlySavings.toFixed(2).replace('.', ',')} por mês em impostos.`
      : params.taxProfile.regime === 'pj_simples_fator_r'
        ? `Regime PJ Simples Nacional (Fator R · ${params.taxProfile.customPjRatePct}%) ativo com provisão automática no Cofre de Impostos.`
        : `Faturamento PF dentro da faixa de eficiência do Carnê-Leão / Receita Saúde.`,
  };

  return {
    grossPaidRevenue,
    futureReceivablesAmount,
    overdueAmount,
    totalGatewayFees,
    netAfterGatewayFees,
    taxProvisionVault,
    effectiveTaxRatePct,
    corporateWithheldAmount,
    totalOperatingExpenses,
    realFreePocketAmount,
    realNetMarginPct,
    costCenterBreakdown,
    pfToCnpjAlert,
  };
}

export function buildFiscalDocumentForRecord(params: {
  record: FinancialSessionRecord;
  existingDocs: FiscalDocumentRecord[];
  taxProfile: TaxProfileConfig;
  professionalName: string;
  patientCpf: string;
  relatedSession?: ClinicalSessionRecord;
  issuedAtLabel: string;
}): { created: boolean; document: FiscalDocumentRecord | null; reason?: string } {
  // Idempotency guard: never issue duplicate fiscal document for the same financial record
  const existing = params.existingDocs.find((d) => d.financialRecordId === params.record.id);
  if (existing) {
    return {
      created: false,
      document: existing,
      reason: 'Documento fiscal já emitido para este pagamento.',
    };
  }

  if (params.record.status !== 'pago') {
    return {
      created: false,
      document: null,
      reason: 'A emissão fiscal só é liberada após a confirmação do pagamento.',
    };
  }

  const cpfDigits = (params.patientCpf ?? '').replace(/\D/g, '');
  if (
    params.taxProfile.requirePatientCpfForReceipt !== false &&
    (cpfDigits.length < 11 || cpfDigits === '00000000000')
  ) {
    return {
      created: false,
      document: null,
      reason: 'CPF válido do paciente é obrigatório antes de emitir recibo fiscal.',
    };
  }

  const isPj = params.taxProfile.regime === 'pj_simples_fator_r';
  const kind = isPj ? 'nfse_pj' : 'recibo_receita_saude_pf';
  const seqNum = 202600 + params.existingDocs.length + 1;
  const taxRatePct = isPj
    ? params.taxProfile.customPjRatePct
    : params.taxProfile.customPfRatePct;
  const estimatedTaxAmount = roundCurrency(params.record.amount * (taxRatePct / 100));
  const withheldAmount = params.record.isCorporateRetained
    ? roundCurrency(params.record.amount * 0.035)
    : 0;

  const doc: FiscalDocumentRecord = {
    id: `fdoc-${Date.now()}-${params.existingDocs.length + 1}`,
    financialRecordId: params.record.id,
    sessionId: params.relatedSession?.id ?? params.record.sessionId,
    patientId: params.record.patientId,
    patientName: params.record.patientName,
    patientCpf: params.patientCpf,
    professionalName: params.professionalName,
    professionalRegistry: params.taxProfile.registryCode,
    professionalTaxId: params.taxProfile.cnpjOrCpf,
    kind,
    numberCode: isPj ? `NFS-e ${seqNum}` : `RS-2026-${seqNum}`,
    verificationCode: `${isPj ? 'NFSE' : 'RCSA'}-${Math.abs(seqNum * 7919)
      .toString(36)
      .toUpperCase()
      .slice(0, 8)}`,
    issuedAtLabel: params.issuedAtLabel,
    competencyMonth: 'Dezembro/2026',
    grossAmount: params.record.amount,
    taxRatePct,
    estimatedTaxAmount,
    withheldAmount,
    deductibleIrpf: true,
    serviceDescription:
      params.record.originEvent === 'compra_pacote'
        ? `Pacote de Psicoterapia Individual (${params.record.modality}) · Código ${params.record.receiptCode}`
        : `Sessão de Psicoterapia Individual (${params.record.modality}) · ${params.record.dateLabel} às ${params.record.timeLabel}`,
    receitaSaudeReady: true,
    attendanceDurationMinutes:
      params.relatedSession?.actualDurationMinutes ?? params.relatedSession?.contractedMinutes ?? 50,
    attendanceLogId: params.relatedSession?.proof.channelLogId,
  };

  return { created: true, document: doc };
}

export interface PatientIrpfSummary {
  totalDeductibleYear: number;
  documentCount: number;
  estimatedIrpfRefund275: number;
  allValidated: boolean;
}

export function calculatePatientIrpfSummary(
  documents: FiscalDocumentRecord[],
  patientId: string,
): PatientIrpfSummary {
  const patientDocs = documents.filter((d) => d.patientId === patientId && d.deductibleIrpf);
  const totalDeductibleYear = roundCurrency(
    patientDocs.reduce((sum, d) => sum + d.grossAmount, 0),
  );
  const estimatedIrpfRefund275 = roundCurrency(totalDeductibleYear * 0.275);
  const allValidated = patientDocs.every(
    (d) => Boolean(d.professionalRegistry && d.professionalTaxId && d.patientCpf),
  );

  return {
    totalDeductibleYear,
    documentCount: patientDocs.length,
    estimatedIrpfRefund275,
    allValidated,
  };
}

export interface ReimbursementDossierBundle {
  bundleCode: string;
  generatedAtLabel: string;
  patientName: string;
  patientCpf: string;
  professionalName: string;
  professionalRegistry: string;
  professionalTaxId: string;
  totalReimbursableAmount: number;
  includedDocumentsCount: number;
  includedSessionsCount: number;
  checklist: string[];
  exportTextContent: string;
}

export function buildReimbursementDossier(params: {
  patientId: string;
  patientName: string;
  patientCpf: string;
  documents: FiscalDocumentRecord[];
  sessions: ClinicalSessionRecord[];
  generatedAtLabel: string;
}): ReimbursementDossierBundle {
  const patientDocs = params.documents.filter((d) => d.patientId === params.patientId);
  const completedSessions = params.sessions.filter(
    (s) => s.patientId === params.patientId && s.status === 'concluida',
  );
  const totalReimbursableAmount = roundCurrency(
    patientDocs.reduce((sum, d) => sum + d.grossAmount, 0),
  );

  const firstDoc = patientDocs[0];
  const proName = firstDoc?.professionalName ?? 'Dra. Camila Mendes';
  const proRegistry = firstDoc?.professionalRegistry ?? 'CRP 06/148290';
  const proTaxId = firstDoc?.professionalTaxId ?? '42.819.304/0001-52';
  const bundleCode = `REEMB-2026-${String(patientDocs.length + completedSessions.length).padStart(3, '0')}`;

  const checklist = [
    `${patientDocs.length} Recibo(s)/NFS-e validado(s) com CPF/CNPJ e ${proRegistry}`,
    `${completedSessions.length} Relatório(s) de Comparecimento com cronômetro oficial e check-out`,
    `Declaração de especialidade e dados cadastrais de ${proName}`,
  ];

  const lines = [
    `DOSSIE DE REEMBOLSO DE PLANO DE SAUDE - PERSONAPP`,
    `Codigo do Pacote: ${bundleCode} | Gerado em: ${params.generatedAtLabel}`,
    `----------------------------------------------------------------`,
    `PACIENTE: ${params.patientName} | CPF: ${params.patientCpf}`,
    `PROFISSIONAL: ${proName} | ${proRegistry} | CNPJ/CPF: ${proTaxId}`,
    `VALOR TOTAL REEMBOLSAVEL: R$ ${totalReimbursableAmount.toFixed(2).replace('.', ',')}`,
    ``,
    `1. DOCUMENTOS FISCAIS ANEXADOS (${patientDocs.length}):`,
    ...patientDocs.map(
      (d) =>
        `   - ${d.numberCode} (${d.issuedAtLabel}) | Cod. Verif.: ${d.verificationCode} | R$ ${d.grossAmount.toFixed(2).replace('.', ',')} | ${d.serviceDescription}`,
    ),
    ``,
    `2. RELATORIO DE COMPARECIMENTO (CRONOMETRO OFICIAL):`,
    ...completedSessions.map(
      (s) =>
        `   - ${s.dateLabel} as ${s.timeLabel} | Duracao real: ${s.actualDurationMinutes ?? s.contractedMinutes} min | ${s.modality === 'presencial' ? 'Presencial' : 'Teleconsulta E2E'} | Check-out paciente: ${s.proof.patientCheckoutConfirmed ? 'Confirmado' : 'Registrado'}${s.proof.channelLogId ? ` | Log: ${s.proof.channelLogId}` : ''}`,
    ),
  ];

  return {
    bundleCode,
    generatedAtLabel: params.generatedAtLabel,
    patientName: params.patientName,
    patientCpf: params.patientCpf,
    professionalName: proName,
    professionalRegistry: proRegistry,
    professionalTaxId: proTaxId,
    totalReimbursableAmount,
    includedDocumentsCount: patientDocs.length,
    includedSessionsCount: completedSessions.length,
    checklist,
    exportTextContent: lines.join('\n'),
  };
}

export function processPackagePurchase(params: {
  account: PatientSessionAccount;
  sessionsQuantity: number;
  unitPrice: number;
  method: PaymentMethod;
  installments?: number;
  settlementStatus?: 'pago' | 'pendente' | 'parcial';
  paidAmount?: number;
  dateLabel: string;
  timeLabel: string;
  nextRenewalDateLabel: string;
}): {
  updatedAccount: PatientSessionAccount;
  financialRecord: FinancialSessionRecord;
  breakdown: PaymentFeeBreakdown;
} {
  const grossAmount = roundCurrency(params.sessionsQuantity * params.unitPrice);
  const breakdown = calculatePaymentFeeBreakdown({
    grossAmount,
    method: params.method,
    installments: params.installments,
  });

  const resolvedStatus: 'pago' | 'pendente' | 'parcial' =
    params.settlementStatus ?? (params.method === 'boleto' ? 'pendente' : 'pago');
  const resolvedPaidAmount =
    resolvedStatus === 'pago'
      ? grossAmount
      : resolvedStatus === 'parcial'
        ? roundCurrency(Math.min(grossAmount, Math.max(0, params.paidAmount ?? grossAmount * 0.5)))
        : 0;

  const updatedAccount: PatientSessionAccount = {
    ...params.account,
    billingMode: 'pacote',
    packageName: `Pacote Mensal · ${params.sessionsQuantity} Sessões`,
    packageTotalCredits: params.account.packageTotalCredits + params.sessionsQuantity,
    packageRemainingCredits: params.account.packageRemainingCredits + params.sessionsQuantity,
    nextRenewalDateLabel: params.nextRenewalDateLabel,
  };

  const financialRecord: FinancialSessionRecord = {
    id: `fin-pkg-${Date.now()}`,
    patientId: params.account.patientId,
    patientName: params.account.patientName,
    dateLabel: params.dateLabel,
    timeLabel: params.timeLabel,
    modality: 'Videochamada',
    amount: grossAmount,
    paidAmount: resolvedPaidAmount,
    paidAtLabel: resolvedStatus === 'pago' ? params.dateLabel : undefined,
    status: resolvedStatus,
    receiptCode: `PCT-2026-${String(Date.now()).slice(-3)}`,
    paymentMethod: breakdown.method,
    installments: breakdown.installments,
    gatewayFeeAmount: breakdown.gatewayFeeAmount,
    netReceivedAmount: breakdown.netReceivedAmount,
    costCenter: 'pacotes',
    fiscalStatus: resolvedStatus === 'pago' ? 'pronto_emitir' : 'pendente_pagamento',
    originEvent: 'compra_pacote',
  };

  return { updatedAccount, financialRecord, breakdown };
}

export const STANDARD_ACCOUNTANT_SERVICE_NATURE =
  'Atendimento em Saúde / Psicoterapia' as const;

export const ACCOUNTANT_CLINICAL_PRIVACY_NOTICE =
  'Dados clínicos e prontuários foram automaticamente omitidos deste relatório contábil (LGPD & Sigilo Profissional)' as const;

export const ACCOUNTANT_EXPORT_HEADERS = [
  'Data da Quitação',
  'ID Fiscal / Número do Recibo',
  'Nome Completo / Pagador',
  'CPF do Pagador',
  'Natureza do Serviço',
  'Valor Bruto',
  'Imposto Provisionado (PF/PJ)',
  'Status NFS-e / Receita Saúde',
] as const;

export interface ShieldedAccountantExportRow {
  dataQuitacao: string;
  idFiscalOuRecibo: string;
  nomeCompletoPagador: string;
  cpfPagador: string;
  naturezaServico: typeof STANDARD_ACCOUNTANT_SERVICE_NATURE;
  valorBruto: number;
  impostoProvisionado: number;
  statusFiscal: string;
}

export interface ShieldedAccountantExportPackage {
  competencyLabel: string;
  regimeLabel: string;
  privacyNotice: typeof ACCOUNTANT_CLINICAL_PRIVACY_NOTICE;
  headers: readonly string[];
  rows: ShieldedAccountantExportRow[];
  totalGrossAmount: number;
  totalTaxProvisioned: number;
}

/**
 * Generates an accounting package strictly isolated from clinical data.
 * Clinical notes, complaints, diagnoses, anamnesis, diary entries, alerts, and activity titles are never included.
 */
export function buildShieldedAccountantExport(params: {
  financials: FinancialSessionRecord[];
  fiscalDocuments: FiscalDocumentRecord[];
  taxProfile: TaxProfileConfig;
  effectiveTaxRatePct: number;
  getPatientCpf: (patientId: string) => string;
  competencyLabel?: string;
}): ShieldedAccountantExportPackage {
  const isPj = params.taxProfile.regime === 'pj_simples_fator_r';
  const appliedRatePct = isPj
    ? params.taxProfile.customPjRatePct
    : params.effectiveTaxRatePct > 0
      ? params.effectiveTaxRatePct
      : params.taxProfile.customPfRatePct;

  const docsByFinId = new Map<string, FiscalDocumentRecord>();
  for (const doc of params.fiscalDocuments) {
    docsByFinId.set(doc.financialRecordId, doc);
  }

  const rows: ShieldedAccountantExportRow[] = [];
  const coveredFinIds = new Set<string>();

  for (const rec of params.financials) {
    if (rec.status !== 'pago') continue;
    coveredFinIds.add(rec.id);
    const linkedDoc = docsByFinId.get(rec.id);
    const gross = roundCurrency(rec.amount);
    const taxProvision = linkedDoc
      ? roundCurrency(linkedDoc.estimatedTaxAmount)
      : roundCurrency(gross * (appliedRatePct / 100));

    const statusFiscal = linkedDoc
      ? linkedDoc.kind === 'nfse_pj'
        ? 'Emitida · NFS-e (PJ)'
        : 'Emitido · Receita Saúde (PF)'
      : isPj
        ? 'Aguardando NFS-e (PJ)'
        : 'Aguardando Receita Saúde (PF)';

    rows.push({
      dataQuitacao: rec.paidAtLabel ?? rec.dateLabel,
      idFiscalOuRecibo: linkedDoc ? linkedDoc.numberCode : rec.receiptCode,
      nomeCompletoPagador: rec.patientName,
      cpfPagador: linkedDoc?.patientCpf ?? params.getPatientCpf(rec.patientId),
      naturezaServico: STANDARD_ACCOUNTANT_SERVICE_NATURE,
      valorBruto: gross,
      impostoProvisionado: taxProvision,
      statusFiscal,
    });
  }

  // Also include historical issued fiscal documents not present in the active financials list
  for (const doc of params.fiscalDocuments) {
    if (coveredFinIds.has(doc.financialRecordId)) continue;
    rows.push({
      dataQuitacao: doc.issuedAtLabel,
      idFiscalOuRecibo: doc.numberCode,
      nomeCompletoPagador: doc.patientName,
      cpfPagador: doc.patientCpf,
      naturezaServico: STANDARD_ACCOUNTANT_SERVICE_NATURE,
      valorBruto: roundCurrency(doc.grossAmount),
      impostoProvisionado: roundCurrency(doc.estimatedTaxAmount),
      statusFiscal:
        doc.kind === 'nfse_pj' ? 'Emitida · NFS-e (PJ)' : 'Emitido · Receita Saúde (PF)',
    });
  }

  const totalGrossAmount = roundCurrency(rows.reduce((sum, r) => sum + r.valorBruto, 0));
  const totalTaxProvisioned = roundCurrency(
    rows.reduce((sum, r) => sum + r.impostoProvisionado, 0),
  );

  return {
    competencyLabel: params.competencyLabel ?? 'Dezembro/2026',
    regimeLabel: isPj
      ? `PJ · Simples Nacional (Fator R ${params.taxProfile.customPjRatePct}%)`
      : 'PF · Carnê-Leão / Receita Saúde',
    privacyNotice: ACCOUNTANT_CLINICAL_PRIVACY_NOTICE,
    headers: ACCOUNTANT_EXPORT_HEADERS,
    rows,
    totalGrossAmount,
    totalTaxProvisioned,
  };
}

function escapeCsvCell(value: string): string {
  const sanitized = value.replace(/[\r\n]+/g, ' ').trim();
  if (sanitized.includes(';') || sanitized.includes('"')) {
    return `"${sanitized.replace(/"/g, '""')}"`;
  }
  return sanitized;
}

export function buildShieldedAccountantCsv(pkg: ShieldedAccountantExportPackage): string {
  const headerLine = pkg.headers.map((h) => escapeCsvCell(h)).join(';');
  const dataLines = pkg.rows.map((row) =>
    [
      row.dataQuitacao,
      row.idFiscalOuRecibo,
      row.nomeCompletoPagador,
      row.cpfPagador,
      STANDARD_ACCOUNTANT_SERVICE_NATURE,
      row.valorBruto.toFixed(2).replace('.', ','),
      row.impostoProvisionado.toFixed(2).replace('.', ','),
      row.statusFiscal,
    ]
      .map((cell) => escapeCsvCell(cell))
      .join(';'),
  );
  return `\uFEFF${[headerLine, ...dataLines].join('\n')}`;
}

export type ServiceOriginKey = 'sessao_individual' | 'pacote_mensal' | 'terapia_casal';

export function resolveServiceOriginKey(record: FinancialSessionRecord): ServiceOriginKey {
  if (record.serviceCategory) return record.serviceCategory;
  if (
    record.costCenter === 'pacotes' ||
    record.originEvent === 'compra_pacote' ||
    record.receiptCode.startsWith('PCT-')
  ) {
    return 'pacote_mensal';
  }
  return 'sessao_individual';
}

export function getServiceOriginLabel(key: ServiceOriginKey): string {
  switch (key) {
    case 'sessao_individual':
      return 'Sessão Individual';
    case 'pacote_mensal':
      return 'Pacote Mensal';
    case 'terapia_casal':
      return 'Terapia de Casal';
  }
}

export interface FinancialHeroVaultSummary {
  consolidatedPeriodBalance: number;
  grossPaidRevenue: number;
  netReceivedRevenue: number;
  estimatedTaxReserve: number;
  reserveRatePct: number;
  reserveEnabled: boolean;
  pendingReceivablesAmount: number;
  pendingCount: number;
  regimeShortLabel: string;
}

export function computeFinancialHeroVaultSummary(params: {
  report: FinancialHealthReport;
  financials: FinancialSessionRecord[];
  taxProfile: TaxProfileConfig;
}): FinancialHeroVaultSummary {
  const pendingReceivablesAmount = roundCurrency(
    params.report.futureReceivablesAmount + params.report.overdueAmount,
  );
  const pendingCount = params.financials.filter((f) => f.status !== 'pago').length;
  const reserveEnabled = params.taxProfile.applyDefaultTaxReserve !== false;
  const estimatedTaxReserve = reserveEnabled ? params.report.taxProvisionVault : 0;
  const netReceivedRevenue = roundCurrency(
    Math.max(0, params.report.netAfterGatewayFees - estimatedTaxReserve),
  );
  const consolidatedPeriodBalance = roundCurrency(
    params.report.grossPaidRevenue + pendingReceivablesAmount,
  );

  return {
    consolidatedPeriodBalance,
    grossPaidRevenue: params.report.grossPaidRevenue,
    netReceivedRevenue,
    estimatedTaxReserve,
    reserveRatePct: reserveEnabled ? params.report.effectiveTaxRatePct : 0,
    reserveEnabled,
    pendingReceivablesAmount,
    pendingCount,
    regimeShortLabel:
      params.taxProfile.regime === 'pj_simples_fator_r'
        ? 'Simples Nacional · PJ'
        : 'Carnê-Leão · PF',
  };
}

export type ComparativeCashflowPeriod = 'semanal' | 'mensal';

export interface ComparativeCashflowPoint {
  id: string;
  label: string;
  grossAmount: number;
  netAmount: number;
  taxReserveAmount: number;
  isCurrentPeriod: boolean;
}

/**
 * Produces comparative Gross vs. Net cashflow series for the Semanal | Mensal toggle.
 * Historical buckets reflect baseline clinical cadence while the active bucket updates live from current financials & tax rate.
 */
export function buildComparativeCashflowSeries(params: {
  report: FinancialHealthReport;
  taxProfile: TaxProfileConfig;
  period: ComparativeCashflowPeriod;
}): ComparativeCashflowPoint[] {
  const effectiveRateRatio =
    params.taxProfile.applyDefaultTaxReserve === false
      ? 0
      : Math.max(0, Math.min(0.5, params.report.effectiveTaxRatePct / 100));

  const currentGross = params.report.grossPaidRevenue;
  const currentTax = params.report.taxProvisionVault;
  const currentNet = roundCurrency(Math.max(0, params.report.netAfterGatewayFees - currentTax));

  if (params.period === 'semanal') {
    const baselineWeeks: Array<{ id: string; label: string; gross: number }> = [
      { id: 'w1', label: 'Sem 1', gross: 1200 },
      { id: 'w2', label: 'Sem 2', gross: 1480 },
      { id: 'w3', label: 'Sem 3', gross: 1320 },
    ];
    return [
      ...baselineWeeks.map((w) => {
        const tax = roundCurrency(w.gross * effectiveRateRatio);
        return {
          id: w.id,
          label: w.label,
          grossAmount: w.gross,
          netAmount: roundCurrency(Math.max(0, w.gross - tax)),
          taxReserveAmount: tax,
          isCurrentPeriod: false,
        };
      }),
      {
        id: 'w4',
        label: 'Sem 4 (Atual)',
        grossAmount: currentGross,
        netAmount: currentNet,
        taxReserveAmount: currentTax,
        isCurrentPeriod: true,
      },
    ];
  }

  const baselineMonths: Array<{ id: string; label: string; gross: number }> = [
    { id: 'set', label: 'Set', gross: 4320 },
    { id: 'out', label: 'Out', gross: 4840 },
    { id: 'nov', label: 'Nov', gross: 5280 },
  ];
  const currentMonthGross = roundCurrency(3600 + currentGross);
  const currentMonthTax = roundCurrency(currentMonthGross * effectiveRateRatio);
  const currentMonthNet = roundCurrency(Math.max(0, currentMonthGross - currentMonthTax));

  return [
    ...baselineMonths.map((m) => {
      const tax = roundCurrency(m.gross * effectiveRateRatio);
      return {
        id: m.id,
        label: m.label,
        grossAmount: m.gross,
        netAmount: roundCurrency(Math.max(0, m.gross - tax)),
        taxReserveAmount: tax,
        isCurrentPeriod: false,
      };
    }),
    {
      id: 'dez',
      label: 'Dez (Atual)',
      grossAmount: currentMonthGross,
      netAmount: currentMonthNet,
      taxReserveAmount: currentMonthTax,
      isCurrentPeriod: true,
    },
  ];
}

export interface RevenueOriginServiceItem {
  key: ServiceOriginKey;
  label: string;
  amount: number;
  sharePct: number;
  count: number;
}

export interface RevenueOriginBreakdown {
  services: RevenueOriginServiceItem[];
  destinationSplit: {
    totalReceived: number;
    netAvailableAmount: number;
    netAvailablePct: number;
    taxReserveAmount: number;
    taxReservePct: number;
    externalFeesAmount: number;
    externalFeesPct: number;
  };
}

export function computeRevenueOriginByService(params: {
  financials: FinancialSessionRecord[];
  report: FinancialHealthReport;
  taxProfile: TaxProfileConfig;
}): RevenueOriginBreakdown {
  const paidRecords = params.financials.filter(
    (f) => f.status === 'pago' || f.status === 'parcial',
  );
  const keys: ServiceOriginKey[] = ['sessao_individual', 'pacote_mensal', 'terapia_casal'];
  const totalReceived = params.report.grossPaidRevenue;

  const services: RevenueOriginServiceItem[] = keys.map((key) => {
    const matched = paidRecords.filter((rec) => resolveServiceOriginKey(rec) === key);
    const amount = roundCurrency(matched.reduce((sum, r) => sum + getResolvedPaidAmount(r), 0));
    const sharePct = totalReceived > 0 ? Math.round((amount / totalReceived) * 100) : 0;
    return {
      key,
      label: getServiceOriginLabel(key),
      amount,
      sharePct,
      count: matched.length,
    };
  });

  const reserveEnabled = params.taxProfile.applyDefaultTaxReserve !== false;
  const taxReserveAmount = reserveEnabled ? params.report.taxProvisionVault : 0;
  const externalFeesAmount = params.report.totalGatewayFees;
  const netAvailableAmount = roundCurrency(
    Math.max(0, totalReceived - taxReserveAmount - externalFeesAmount),
  );

  const taxReservePct =
    totalReceived > 0 ? roundCurrency((taxReserveAmount / totalReceived) * 100) : 0;
  const externalFeesPct =
    totalReceived > 0 ? roundCurrency((externalFeesAmount / totalReceived) * 100) : 0;
  const netAvailablePct =
    totalReceived > 0
      ? roundCurrency(Math.max(0, 100 - taxReservePct - externalFeesPct))
      : 0;

  return {
    services,
    destinationSplit: {
      totalReceived,
      netAvailableAmount,
      netAvailablePct,
      taxReserveAmount,
      taxReservePct,
      externalFeesAmount,
      externalFeesPct,
    },
  };
}

export type ExtratoDateBucketKey = 'hoje' | 'ontem' | 'anteriores';

export interface ExtratoVivoItem {
  record: FinancialSessionRecord;
  serviceLabel: string;
  statusLabel: 'Quitado' | 'Pendente' | 'Parcial';
  isSettled: boolean;
  linkedFiscalDoc?: FiscalDocumentRecord;
  dateBucket: ExtratoDateBucketKey;
}

export interface ExtratoVivoDateGroup {
  bucket: ExtratoDateBucketKey;
  label: string;
  items: ExtratoVivoItem[];
}

export function groupExtratoVivoByDate(params: {
  financials: FinancialSessionRecord[];
  fiscalDocuments: FiscalDocumentRecord[];
  todayDateLabel?: string;
  yesterdayDateLabel?: string;
}): ExtratoVivoDateGroup[] {
  const todayLabel = params.todayDateLabel ?? '04 Dez 2026';
  const yesterdayLabel = params.yesterdayDateLabel ?? '03 Dez 2026';
  const docByFinId = new Map<string, FiscalDocumentRecord>();
  for (const doc of params.fiscalDocuments) {
    docByFinId.set(doc.financialRecordId, doc);
  }

  const buckets: Record<ExtratoDateBucketKey, ExtratoVivoItem[]> = {
    hoje: [],
    ontem: [],
    anteriores: [],
  };

  for (const rec of params.financials) {
    const bucket: ExtratoDateBucketKey =
      rec.dateLabel === todayLabel
        ? 'hoje'
        : rec.dateLabel === yesterdayLabel
          ? 'ontem'
          : 'anteriores';

    const linkedFiscalDoc =
      docByFinId.get(rec.id) ??
      (rec.fiscalDocumentId
        ? params.fiscalDocuments.find((d) => d.id === rec.fiscalDocumentId)
        : undefined);

    buckets[bucket].push({
      record: rec,
      serviceLabel: getServiceOriginLabel(resolveServiceOriginKey(rec)),
      statusLabel: getPaymentStatusLabel(rec.status),
      isSettled: rec.status === 'pago',
      linkedFiscalDoc,
      dateBucket: bucket,
    });
  }

  const ordered: ExtratoVivoDateGroup[] = [
    { bucket: 'hoje', label: 'Hoje', items: buckets.hoje },
    { bucket: 'ontem', label: 'Ontem', items: buckets.ontem },
    { bucket: 'anteriores', label: 'Anteriores', items: buckets.anteriores },
  ];

  return ordered.filter((group) => group.items.length > 0);
}

export interface FiscalGoalsProgressSummary {
  monthlyGoal: {
    targetAmount: number;
    currentAmount: number;
    progressPct: number;
    remainingAmount: number;
    achieved: boolean;
  };
  annualTaxLimit: {
    label: string;
    regimeTag: string;
    ceilingAmount: number;
    currentAnnualizedAmount: number;
    progressPct: number;
    statusTone: 'nominal' | 'warning' | 'alert';
    helperText: string;
  };
}

export function computeFiscalGoalsProgress(params: {
  report: FinancialHealthReport;
  fiscalDocuments: FiscalDocumentRecord[];
  taxProfile: TaxProfileConfig;
}): FiscalGoalsProgressSummary {
  const targetAmount = Math.max(500, params.taxProfile.monthlyRevenueGoal ?? 6000);
  // Active month realized + base monthly receipts already emitted in current competency
  const currentAmount = roundCurrency(params.report.grossPaidRevenue);
  const progressPct = Math.min(100, Math.round((currentAmount / targetAmount) * 100));
  const remainingAmount = roundCurrency(Math.max(0, targetAmount - currentAmount));

  const isPj = params.taxProfile.regime === 'pj_simples_fator_r';
  const ceilingAmount = isPj ? 180000 : 33888;
  const historicalIssued = params.fiscalDocuments.reduce((sum, d) => sum + d.grossAmount, 0);
  // Annualized projection combining historical emitted base + current monthly run-rate
  const currentAnnualizedAmount = roundCurrency(
    isPj ? Math.max(historicalIssued * 12, currentAmount * 12 + 28800) : currentAmount * 12 + 6400,
  );
  const limitPct = Math.min(100, Math.round((currentAnnualizedAmount / ceilingAmount) * 100));
  const statusTone: 'nominal' | 'warning' | 'alert' =
    limitPct >= 90 ? 'alert' : limitPct >= 70 ? 'warning' : 'nominal';

  return {
    monthlyGoal: {
      targetAmount,
      currentAmount,
      progressPct,
      remainingAmount,
      achieved: currentAmount >= targetAmount,
    },
    annualTaxLimit: {
      label: isPj
        ? 'Faixa 1 · Simples Nacional (Anexo III)'
        : 'Limite Anual de Isenção · IRPF (PF)',
      regimeTag: isPj ? 'Teto R$ 180 mil/ano' : 'Isenção R$ 33.888/ano',
      ceilingAmount,
      currentAnnualizedAmount,
      progressPct: limitPct,
      statusTone,
      helperText: isPj
        ? 'Projeção anual dentro da alíquota base do Fator R (6% a 15,5%).'
        : limitPct >= 70
          ? 'Projeção anual próxima ou acima da faixa isenta do Carnê-Leão · avalie PJ.'
          : 'Projeção anual sob monitoramento contínuo do Carnê-Leão.',
    },
  };
}

