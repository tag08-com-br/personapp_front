import type {
  ClinicalSessionRecord,
  ClinicalTimelineEntry,
  FinancialGatePolicy,
  FinancialSessionRecord,
  PatientSessionAccount,
  PatientTask,
  SessionModality,
  SessionPolicyConfig,
  SessionStatus,
} from './types';

export const SESSION_STATE_TRANSITIONS: Record<SessionStatus, SessionStatus[]> = {
  agendada: ['confirmada', 'falta'],
  confirmada: ['em_andamento', 'falta'],
  em_andamento: ['concluida'],
  concluida: [],
  falta: [],
};

export function canTransitionSessionStatus(
  from: SessionStatus,
  to: SessionStatus,
): boolean {
  return SESSION_STATE_TRANSITIONS[from].includes(to);
}

export function getSessionModalityLabel(modality: SessionModality): string {
  if (modality === 'online_video') return 'Online · Vídeo Criptografado';
  if (modality === 'online_audio') return 'Online · Áudio (Ligação no App)';
  return 'Presencial · Consultório';
}

export function getSessionStatusLabel(status: SessionStatus): string {
  switch (status) {
    case 'agendada':
      return 'Agendada';
    case 'confirmada':
      return 'Confirmada';
    case 'em_andamento':
      return 'Em Andamento';
    case 'concluida':
      return 'Concluída';
    case 'falta':
      return 'Falta / Consumida';
  }
}

export interface CancellationEvaluation {
  isLate: boolean;
  consumesCredit: boolean;
  keepsChargeActive: boolean;
  nextStatus: SessionStatus;
  summary: string;
}

export function evaluateCancellationPolicy(params: {
  hoursUntilSession: number;
  windowHours: number;
}): CancellationEvaluation {
  const isLate = params.hoursUntilSession < params.windowHours;
  if (isLate) {
    return {
      isLate: true,
      consumesCredit: true,
      keepsChargeActive: true,
      nextStatus: 'falta',
      summary: `Cancelamento/falta fora da janela de ${params.windowHours}h (${params.hoursUntilSession}h antes). Slot não revendido: sessão marcada como Falta / Consumida e cobrança mantida ativa.`,
    };
  }
  return {
    isLate: false,
    consumesCredit: false,
    keepsChargeActive: false,
    nextStatus: 'agendada',
    summary: `Cancelamento gratuito dentro da janela de ${params.windowHours}h (${params.hoursUntilSession}h antes). Horário liberado sem consumo de crédito.`,
  };
}

export interface FinancialGatekeeperResult {
  allowed: boolean;
  decision: 'clear' | 'blocked' | 'warning_override';
  canManualOverride: boolean;
  overdueAmount: number;
  pendingAmount: number;
  hasPackageCredits: boolean;
  summary: string;
}

export function evaluateFinancialGatekeeper(params: {
  account: PatientSessionAccount | undefined;
  financials: FinancialSessionRecord[];
  policy: FinancialGatePolicy;
}): FinancialGatekeeperResult {
  const patientId = params.account?.patientId;
  const patientFinancials = patientId
    ? params.financials.filter((f) => f.patientId === patientId)
    : [];

  const overdueAmount = patientFinancials
    .filter((f) => f.status === 'atrasado')
    .reduce((sum, f) => sum + f.amount, 0);

  const pendingAmount = patientFinancials
    .filter((f) => f.status === 'pendente')
    .reduce((sum, f) => sum + f.amount, 0);

  const hasPackageCredits =
    params.account?.billingMode === 'pacote' && params.account.packageRemainingCredits > 0;

  const hasBlockingDebt = overdueAmount > 0 || (!hasPackageCredits && pendingAmount > 0 && params.account?.billingMode === 'pacote');

  if (!hasBlockingDebt) {
    if (hasPackageCredits && params.account) {
      return {
        allowed: true,
        decision: 'clear',
        canManualOverride: false,
        overdueAmount: 0,
        pendingAmount,
        hasPackageCredits: true,
        summary: `Pacote ativo (${params.account.packageRemainingCredits}/${params.account.packageTotalCredits} créditos disponíveis). Sala liberada.`,
      };
    }
    return {
      allowed: true,
      decision: 'clear',
      canManualOverride: false,
      overdueAmount: 0,
      pendingAmount,
      hasPackageCredits: false,
      summary: 'Sessão avulsa regular — faturamento será gerado automaticamente ao encerrar.',
    };
  }

  const formattedDebt = overdueAmount > 0
    ? `R$ ${overdueAmount.toFixed(2).replace('.', ',')}`
    : `R$ ${pendingAmount.toFixed(2).replace('.', ',')}`;

  if (params.policy === 'bloqueio_automatico') {
    return {
      allowed: false,
      decision: 'blocked',
      canManualOverride: false,
      overdueAmount,
      pendingAmount,
      hasPackageCredits,
      summary: `Bloqueio automático ativo: pendência financeira de ${formattedDebt}. Regularize no Financeiro para liberar a sala.`,
    };
  }

  return {
    allowed: true,
    decision: 'warning_override',
    canManualOverride: true,
    overdueAmount,
    pendingAmount,
    hasPackageCredits,
    summary: `Alerta financeiro (${formattedDebt} em aberto): política permite liberação manual pelo profissional antes de iniciar.`,
  };
}

export interface MinuteBankCalculation {
  sessionDelta: number;
  nextBankDelta: number;
  formattedSessionDelta: string;
  formattedBankBalance: string;
}

export function formatSignedMinutes(minutes: number): string {
  if (minutes === 0) return '0 min';
  return minutes > 0 ? `+${minutes} min` : `${minutes} min`;
}

export function calculateMinuteBankDelta(params: {
  contractedMinutes: number;
  actualMinutes: number;
  previousBankDelta: number;
  applyToBank: boolean;
}): MinuteBankCalculation {
  const sessionDelta = params.actualMinutes - params.contractedMinutes;
  const nextBankDelta = params.applyToBank
    ? params.previousBankDelta + sessionDelta
    : params.previousBankDelta;

  return {
    sessionDelta,
    nextBankDelta,
    formattedSessionDelta: formatSignedMinutes(sessionDelta),
    formattedBankBalance: formatSignedMinutes(nextBankDelta),
  };
}

export interface SessionDominoEffectInput {
  session: ClinicalSessionRecord;
  outcome: 'concluida' | 'falta';
  actualDurationMinutes: number;
  compensateMinuteBank: boolean;
  professionalPrivateNotes: string;
  patientSessionNotes: string;
  sharedNotebookHighlights?: string;
  account: PatientSessionAccount;
  financials: FinancialSessionRecord[];
  patientTasks: PatientTask[];
  policy: SessionPolicyConfig;
  nowTimeLabel: string;
  nowDateLabel: string;
}

export interface SessionDominoEffectResult {
  applied: boolean;
  reason?: string;
  updatedSession: ClinicalSessionRecord;
  updatedAccount: PatientSessionAccount;
  newTimelineEntry: ClinicalTimelineEntry | null;
  nextFinancials: FinancialSessionRecord[];
  nextTasks: PatientTask[];
  billingSummary: string;
  archivedTaskTitles: string[];
  shouldPromptNextWeekMissions: boolean;
}

export function executeSessionDominoEffect(
  input: SessionDominoEffectInput,
): SessionDominoEffectResult {
  // Strict idempotency & state machine guard: never duplicate billing or timeline entries
  if (input.session.billingProcessed || input.session.timelineEntryCreated) {
    return {
      applied: false,
      reason: 'Sessão já processada pelo Motor de Sessões (proteção contra duplicidade).',
      updatedSession: input.session,
      updatedAccount: input.account,
      newTimelineEntry: null,
      nextFinancials: input.financials,
      nextTasks: input.patientTasks,
      billingSummary: 'Já processado anteriormente',
      archivedTaskTitles: input.session.archivedTaskTitles ?? [],
      shouldPromptNextWeekMissions: false,
    };
  }

  if (!canTransitionSessionStatus(input.session.status, input.outcome)) {
    return {
      applied: false,
      reason: `Transição inválida de "${input.session.status}" para "${input.outcome}".`,
      updatedSession: input.session,
      updatedAccount: input.account,
      newTimelineEntry: null,
      nextFinancials: input.financials,
      nextTasks: input.patientTasks,
      billingSummary: 'Transição não permitida',
      archivedTaskTitles: [],
      shouldPromptNextWeekMissions: false,
    };
  }

  const actualMinutes = input.outcome === 'falta' ? 0 : Math.max(1, Math.round(input.actualDurationMinutes));

  // 1. Minute Bank Calculation
  const minuteCalc =
    input.outcome === 'concluida'
      ? calculateMinuteBankDelta({
          contractedMinutes: input.session.contractedMinutes,
          actualMinutes,
          previousBankDelta: input.account.minuteBankDelta,
          applyToBank: input.compensateMinuteBank,
        })
      : {
          sessionDelta: 0,
          nextBankDelta: input.account.minuteBankDelta,
          formattedSessionDelta: '0 min',
          formattedBankBalance: formatSignedMinutes(input.account.minuteBankDelta),
        };

  // 2. Financial Domino (Package credit debit OR Avulsa Accounts Receivable)
  let nextAccount: PatientSessionAccount = {
    ...input.account,
    minuteBankDelta: minuteCalc.nextBankDelta,
  };
  let nextFinancials = [...input.financials];
  let billingSummary = '';

  const receiptNum = 110 + input.financials.length;
  const modalityFinLabel =
    input.session.modality === 'presencial' ? 'Presencial' : 'Videochamada';

  if (input.account.billingMode === 'pacote' && input.account.packageRemainingCredits > 0) {
    nextAccount = {
      ...nextAccount,
      packageRemainingCredits: Math.max(0, input.account.packageRemainingCredits - 1),
    };
    billingSummary =
      input.outcome === 'falta'
        ? `1 crédito consumido por falta/cancelamento (<${input.policy.cancellationWindowHours}h) · Restam ${nextAccount.packageRemainingCredits}/${nextAccount.packageTotalCredits}`
        : `1 crédito baixado do pacote (${nextAccount.packageName ?? 'Pacote Mensal'}) · Restam ${nextAccount.packageRemainingCredits}/${nextAccount.packageTotalCredits}`;

    const packageRecord: FinancialSessionRecord = {
      id: `fin-eng-${Date.now()}`,
      patientId: input.session.patientId,
      patientName: input.session.patientName,
      dateLabel: input.nowDateLabel,
      timeLabel: input.session.timeLabel,
      modality: modalityFinLabel,
      amount: input.account.sessionPrice,
      paidAmount: input.account.sessionPrice,
      paidAtLabel: input.nowDateLabel,
      status: 'pago',
      receiptCode: `PCT-2026-${receiptNum}`,
      paymentMethod: 'pix_direto',
      installments: 1,
      gatewayFeeAmount: 0,
      netReceivedAmount: input.account.sessionPrice,
      costCenter: 'pacotes',
      fiscalStatus: 'pronto_emitir',
      sessionId: input.session.id,
      originEvent: input.outcome === 'falta' ? 'falta_consumida' : 'sessao_concluida',
    };
    nextFinancials = [packageRecord, ...nextFinancials];
  } else {
    const newReceivable: FinancialSessionRecord = {
      id: `fin-eng-${Date.now()}`,
      patientId: input.session.patientId,
      patientName: input.session.patientName,
      dateLabel: input.nowDateLabel,
      timeLabel: input.session.timeLabel,
      modality: modalityFinLabel,
      amount: input.account.sessionPrice,
      paidAmount: 0,
      status: 'pendente',
      receiptCode:
        input.outcome === 'falta' ? `NOSHOW-${receiptNum}` : `REC-2026-${receiptNum}`,
      paymentMethod: 'pix_direto',
      installments: 1,
      gatewayFeeAmount: 0,
      netReceivedAmount: input.account.sessionPrice,
      costCenter: input.session.modality === 'presencial' ? 'presencial' : 'online',
      fiscalStatus: 'pendente_pagamento',
      sessionId: input.session.id,
      originEvent: input.outcome === 'falta' ? 'falta_consumida' : 'sessao_concluida',
    };
    nextFinancials = [newReceivable, ...nextFinancials];
    billingSummary =
      input.outcome === 'falta'
        ? `Cobrança mantida ativa em Contas a Receber (${newReceivable.receiptCode}) por falta fora da janela de ${input.policy.cancellationWindowHours}h`
        : `Lançamento gerado em Contas a Receber (${newReceivable.receiptCode}) · R$ ${input.account.sessionPrice.toFixed(2).replace('.', ',')}`;
  }

  // 3. Therapeutic Activity Cycle Domino (Archive previous week tasks on completed session)
  const openTasksBefore = input.patientTasks.filter((t) => !t.archived);
  const openActivitiesSummary = openTasksBefore.map(
    (t) => `${t.title} (${t.status === 'concluida' ? 'Concluída' : 'Aberta'})`,
  );

  let archivedTaskTitles: string[] = [];
  let nextTasks = input.patientTasks;
  if (input.outcome === 'concluida') {
    archivedTaskTitles = openTasksBefore
      .filter((t) => t.status === 'concluida')
      .map((t) => t.title);
    nextTasks = input.patientTasks.map((t) =>
      !t.archived && t.status === 'concluida' ? { ...t, archived: true } : t,
    );
  }

  // 4. Proof & Clinical Timeline Domino
  const isOnline = input.session.modality !== 'presencial';
  const channelLogId = isOnline
    ? input.session.proof.channelLogId ?? `E2E-LOG-${Date.now().toString().slice(-6)}`
    : undefined;

  const proofSummary =
    input.outcome === 'falta'
      ? `Ausência não avisada (consumida conforme Termo de Ciência · janela <${input.policy.cancellationWindowHours}h)`
      : isOnline
        ? `Log criptografado ${channelLogId} (${actualMinutes} min) · Aguardando check-out de 1 clique do paciente`
        : `Atendimento presencial (${actualMinutes} min) · Aguardando check-out bilateral do paciente`;

  const newTimelineEntry: ClinicalTimelineEntry = {
    id: `tl-${Date.now()}`,
    sessionId: input.session.id,
    patientId: input.session.patientId,
    dateLabel: input.nowDateLabel,
    timeLabel: input.session.timeLabel,
    modality: input.session.modality,
    outcome: input.outcome,
    contractedMinutes: input.session.contractedMinutes,
    actualDurationMinutes: actualMinutes,
    minuteDelta: minuteCalc.sessionDelta,
    professionalPrivateNotes:
      input.outcome === 'falta'
        ? input.professionalPrivateNotes.trim() &&
          !input.professionalPrivateNotes.includes('Cancelamento/falta fora da janela')
          ? `Ausência não avisada (consumida conforme Termo de Ciência) · ${input.professionalPrivateNotes.trim()}`
          : 'Ausência não avisada (consumida conforme Termo de Ciência).'
        : input.professionalPrivateNotes.trim() ||
          'Sessão encerrada com evolução registrada.',
    patientNotes:
      input.patientSessionNotes.trim() ||
      input.sharedNotebookHighlights?.trim() ||
      'Sem anotações adicionais registradas pelo paciente nesta sessão.',
    openActivitiesSummary,
    billingSummary,
    proofSummary,
    patientCheckoutConfirmed: false,
  };

  const updatedSession: ClinicalSessionRecord = {
    ...input.session,
    status: input.outcome,
    actualDurationMinutes: actualMinutes,
    minuteDeltaApplied: input.compensateMinuteBank ? minuteCalc.sessionDelta : 0,
    compensateMinuteBank: input.compensateMinuteBank,
    billingProcessed: true,
    timelineEntryCreated: true,
    professionalPrivateNotes: input.professionalPrivateNotes,
    patientSessionNotes: input.patientSessionNotes,
    sharedNotebookHighlights: input.sharedNotebookHighlights,
    archivedTaskTitles,
    proof: {
      ...input.session.proof,
      channelLogId,
      endedAtLabel: input.nowTimeLabel,
      patientCheckoutConfirmed: false,
    },
  };

  return {
    applied: true,
    updatedSession,
    updatedAccount: nextAccount,
    newTimelineEntry,
    nextFinancials,
    nextTasks,
    billingSummary,
    archivedTaskTitles,
    shouldPromptNextWeekMissions: input.outcome === 'concluida',
  };
}

export interface SessionProductivityMetrics {
  totalFinishedOrNoShow: number;
  completedCount: number;
  noShowCount: number;
  attendanceRatePct: number;
  onlineCount: number;
  presencialCount: number;
  onlineSharePct: number;
  presencialSharePct: number;
  monthlyMinutesDelivered: number;
  monthlyHoursFormatted: string;
  patientDemandBreakdown: Array<{
    patientId: string;
    patientName: string;
    sessionsCount: number;
    minuteBankDelta: number;
    clinicalWeight: 'Baixo' | 'Moderado' | 'Alto';
    remainingCredits: number;
    billingMode: 'pacote' | 'avulsa';
  }>;
}

export function computeSessionProductivityMetrics(params: {
  sessions: ClinicalSessionRecord[];
  accounts: PatientSessionAccount[];
}): SessionProductivityMetrics {
  const closedSessions = params.sessions.filter(
    (s) => s.status === 'concluida' || s.status === 'falta',
  );
  const completedSessions = closedSessions.filter((s) => s.status === 'concluida');
  const noShowSessions = closedSessions.filter((s) => s.status === 'falta');

  const totalFinishedOrNoShow = closedSessions.length;
  const attendanceRatePct =
    totalFinishedOrNoShow === 0
      ? 100
      : Math.round((completedSessions.length / totalFinishedOrNoShow) * 100);

  const onlineCount = params.sessions.filter((s) => s.modality !== 'presencial').length;
  const presencialCount = params.sessions.filter((s) => s.modality === 'presencial').length;
  const totalScheduled = Math.max(1, params.sessions.length);

  const monthlyMinutesDelivered = completedSessions.reduce(
    (sum, s) => sum + (s.actualDurationMinutes ?? s.contractedMinutes),
    0,
  );
  const hours = Math.floor(monthlyMinutesDelivered / 60);
  const remMins = monthlyMinutesDelivered % 60;
  const monthlyHoursFormatted = `${hours}h ${String(remMins).padStart(2, '0')}m`;

  const patientDemandBreakdown = params.accounts.map((acc) => {
    const sessionsCount = params.sessions.filter((s) => s.patientId === acc.patientId).length;
    return {
      patientId: acc.patientId,
      patientName: acc.patientName,
      sessionsCount,
      minuteBankDelta: acc.minuteBankDelta,
      clinicalWeight: acc.clinicalWeight,
      remainingCredits: acc.packageRemainingCredits,
      billingMode: acc.billingMode,
    };
  });

  return {
    totalFinishedOrNoShow,
    completedCount: completedSessions.length,
    noShowCount: noShowSessions.length,
    attendanceRatePct,
    onlineCount,
    presencialCount,
    onlineSharePct: Math.round((onlineCount / totalScheduled) * 100),
    presencialSharePct: Math.round((presencialCount / totalScheduled) * 100),
    monthlyMinutesDelivered,
    monthlyHoursFormatted,
    patientDemandBreakdown,
  };
}
