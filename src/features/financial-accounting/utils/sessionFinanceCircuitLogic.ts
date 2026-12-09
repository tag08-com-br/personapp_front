import type {
  ClinicalSessionRecord,
  FinancialSessionRecord,
  FiscalDocumentRecord,
  TaxProfileConfig,
} from '@/src/entities';
import {
  calculatePaymentFeeBreakdown,
  getPaymentMethodLabel,
  getResolvedPaidAmount,
  getSessionModalityLabel,
} from '@/packages/core/src/index';

function roundCurrency(value: number): number {
  return Math.round(value * 100) / 100;
}

export function getCanonicalPatientCpf(patientId: string): string {
  if (patientId === 'pat-ana') return '389.412.708-19';
  if (patientId === 'pat-lucas') return '421.809.332-44';
  if (patientId === 'pat-sofia') return '502.194.611-08';
  return '000.000.000-00';
}

export function getOriginEventLabel(record: FinancialSessionRecord): string {
  switch (record.originEvent) {
    case 'sessao_concluida':
      return 'Sessão concluída';
    case 'falta_consumida':
      return 'Falta consumida';
    case 'compra_pacote':
      return 'Compra de pacote';
    case 'avaliacao':
      return 'Avaliação clínica';
    default:
      return record.receiptCode.startsWith('PCT-') ? 'Crédito de pacote' : 'Atendimento avulso';
  }
}

export interface RealizedCashflowTransaction {
  id: string;
  record: FinancialSessionRecord;
  patientCpf: string;
  originLabel: string;
  methodLabel: string;
  grossAmount: number;
  gatewayFeeAmount: number;
  taxRateAppliedPct: number;
  taxProvisionAmount: number;
  realNetAmount: number;
}

/**
 * Builds the realized cashflow breakdown per paid/partial session/package transaction:
 * Valor Recebido -> Taxa (R$ 0,00 em métodos diretos) -> Provisão de Imposto (PF/PJ) -> Líquido Real.
 */
export function buildRealizedCashflowTransactions(params: {
  financials: FinancialSessionRecord[];
  taxProfile: TaxProfileConfig;
  effectiveTaxRatePct: number;
}): RealizedCashflowTransaction[] {
  const ratePct =
    params.taxProfile.regime === 'pj_simples_fator_r'
      ? params.taxProfile.customPjRatePct
      : params.effectiveTaxRatePct > 0
        ? params.effectiveTaxRatePct
        : params.taxProfile.customPfRatePct;

  return params.financials
    .filter((rec) => rec.status === 'pago' || rec.status === 'parcial')
    .map((rec) => {
      const receivedAmount = getResolvedPaidAmount(rec);
      const fallback = calculatePaymentFeeBreakdown({
        grossAmount: receivedAmount,
        method: rec.paymentMethod ?? 'pix_direto',
        installments: rec.installments,
      });
      const gatewayFeeAmount =
        rec.gatewayFeeAmount !== undefined ? rec.gatewayFeeAmount : fallback.gatewayFeeAmount;
      const taxProvisionAmount = roundCurrency(receivedAmount * (ratePct / 100));
      const realNetAmount = roundCurrency(
        Math.max(0, receivedAmount - gatewayFeeAmount - taxProvisionAmount),
      );

      return {
        id: rec.id,
        record: rec,
        patientCpf: getCanonicalPatientCpf(rec.patientId),
        originLabel:
          rec.status === 'parcial'
            ? `${getOriginEventLabel(rec)} · Parcial`
            : getOriginEventLabel(rec),
        methodLabel: getPaymentMethodLabel(rec.paymentMethod ?? 'pix_direto'),
        grossAmount: roundCurrency(receivedAmount),
        gatewayFeeAmount: roundCurrency(gatewayFeeAmount),
        taxRateAppliedPct: roundCurrency(ratePct),
        taxProvisionAmount,
        realNetAmount,
      };
    });
}

export interface AttendanceCertificateItem {
  id: string;
  sessionId: string;
  certificateCode: string;
  dateLabel: string;
  timeLabel: string;
  durationMinutes: number;
  modalityLabel: string;
  professionalName: string;
  professionalRegistry: string;
  professionalTaxId: string;
  patientName: string;
  patientCpf: string;
  amount: number;
  fiscalStatus: 'emitido' | 'aguardando_nfse';
  fiscalNumberCode?: string;
  channelLogId?: string;
  patientCheckoutConfirmed: boolean;
  isRecent: boolean;
  exportText: string;
}

export interface PatientWalletDeductibleSummary {
  issuedFiscalTotal: number;
  pendingFiscalSessionsTotal: number;
  totalDeductibleUpdated: number;
  estimatedIrpfRefund275: number;
  issuedDocumentsCount: number;
  pendingFiscalSessionsCount: number;
  attendanceCertificates: AttendanceCertificateItem[];
}

/**
 * Generates official Attendance Certificates (Comprovantes de Comparecimento) for concluded sessions
 * and computes the patient's updated IRPF deductible total without double-counting once NFS-e is issued.
 */
export function buildPatientWalletAttendanceAndIrpf(params: {
  patientId: string;
  patientName: string;
  professionalRegistry: string;
  professionalTaxId: string;
  fiscalDocuments: FiscalDocumentRecord[];
  financials: FinancialSessionRecord[];
  sessions: ClinicalSessionRecord[];
  recentSessionIds?: string[];
}): PatientWalletDeductibleSummary {
  const patientCpf = getCanonicalPatientCpf(params.patientId);
  const patientDocs = params.fiscalDocuments.filter((d) => d.patientId === params.patientId);
  const issuedFinIds = new Set(patientDocs.map((d) => d.financialRecordId));
  const issuedSessionIds = new Set(
    patientDocs.map((d) => d.sessionId).filter((id): id is string => Boolean(id)),
  );

  const issuedFiscalTotal = roundCurrency(
    patientDocs.reduce((sum, d) => sum + d.grossAmount, 0),
  );

  const patientPaidConcludedUnissued = params.financials.filter(
    (f) =>
      f.patientId === params.patientId &&
      f.status === 'pago' &&
      !issuedFinIds.has(f.id) &&
      (f.originEvent === 'sessao_concluida' || Boolean(f.sessionId)) &&
      (!f.sessionId || !issuedSessionIds.has(f.sessionId)),
  );

  const pendingFiscalSessionsTotal = roundCurrency(
    patientPaidConcludedUnissued.reduce((sum, f) => sum + f.amount, 0),
  );

  const totalDeductibleUpdated = roundCurrency(issuedFiscalTotal + pendingFiscalSessionsTotal);
  const estimatedIrpfRefund275 = roundCurrency(totalDeductibleUpdated * 0.275);

  const recentSet = new Set(params.recentSessionIds ?? []);

  const concludedSessions = params.sessions.filter(
    (s) => s.patientId === params.patientId && s.status === 'concluida',
  );

  const attendanceCertificates: AttendanceCertificateItem[] = concludedSessions.map((session, idx) => {
    const linkedDoc = patientDocs.find((d) => d.sessionId === session.id);
    const linkedFin = params.financials.find((f) => f.sessionId === session.id);
    const amount = linkedDoc?.grossAmount ?? linkedFin?.amount ?? 240;
    const durationMinutes = session.actualDurationMinutes ?? session.contractedMinutes;
    const modalityLabel = getSessionModalityLabel(session.modality);
    const certificateCode = `COMP-2026-${String(concludedSessions.length - idx).padStart(3, '0')}`;
    const fiscalStatus = linkedDoc ? 'emitido' : 'aguardando_nfse';

    const exportText = [
      'PERSONAPP — COMPROVANTE OFICIAL DE COMPARECIMENTO',
      `Codigo: ${certificateCode}`,
      `Paciente: ${params.patientName} | CPF: ${patientCpf}`,
      `Profissional: ${session.professionalName} | ${params.professionalRegistry} | CNPJ/CPF: ${params.professionalTaxId}`,
      `Data e Horario: ${session.dateLabel} as ${session.timeLabel}`,
      `Modalidade: ${modalityLabel} | Duracao Real: ${durationMinutes} min`,
      `Valor Referente: R$ ${amount.toFixed(2).replace('.', ',')}`,
      `Documento Fiscal: ${linkedDoc ? linkedDoc.numberCode : 'Em fila de emissao (NFS-e / Receita Saude)'}`,
      `Auditoria: ${session.proof.channelLogId ?? 'Atendimento Presencial'} | Check-out bilateral: ${session.proof.patientCheckoutConfirmed ? 'Confirmado' : 'Pendente confirmacao'}`,
    ].join('\n');

    return {
      id: `cert-${session.id}`,
      sessionId: session.id,
      certificateCode,
      dateLabel: session.dateLabel,
      timeLabel: session.timeLabel,
      durationMinutes,
      modalityLabel,
      professionalName: session.professionalName,
      professionalRegistry: params.professionalRegistry,
      professionalTaxId: params.professionalTaxId,
      patientName: params.patientName,
      patientCpf,
      amount: roundCurrency(amount),
      fiscalStatus,
      fiscalNumberCode: linkedDoc?.numberCode,
      channelLogId: session.proof.channelLogId,
      patientCheckoutConfirmed: session.proof.patientCheckoutConfirmed,
      isRecent: recentSet.has(session.id) || session.dateLabel === '04 Dez 2026',
      exportText,
    };
  });

  return {
    issuedFiscalTotal,
    pendingFiscalSessionsTotal,
    totalDeductibleUpdated,
    estimatedIrpfRefund275,
    issuedDocumentsCount: patientDocs.length,
    pendingFiscalSessionsCount: patientPaidConcludedUnissued.length,
    attendanceCertificates,
  };
}
