import type {
  AnamnesisRequest,
  ClinicalAlert,
  ClinicalSessionRecord,
  FinancialGatePolicy,
  FinancialSessionRecord,
  MoodEntry,
  PatientSessionAccount,
  PatientSummary,
  PatientTask,
  ScheduledSlot,
  SmartChatThread,
  SosSupportSignal,
} from '@/src/entities';
import {
  calculateHiddenChatTimeImpact,
  evaluateFinancialGatekeeper,
  formatConsumedMinutesLabel,
} from '@/packages/core/src/index';

export interface ErpCrmKpisSummary {
  netRealizedAfterTax: number;
  provisionedReceivables: number;
  taxProvisionVault: number;
  effectiveTaxRatePct: number;
  taxShareOfNetPct: number;
  occupancyRatePct: number;
  totalSessionsInCycle: number;
  completedOrConfirmedCount: number;
  noShowCount: number;
  packageCreditsConsumed: number;
  packageCreditsTotal: number;
  averageEngagementPct: number;
  totalTasksCompleted: number;
  totalTasksActive: number;
  trackedPatientsCount: number;
}

export interface AgendaContextBadge {
  label: string;
  tone: 'positive' | 'warning' | 'danger' | 'lavender' | 'neutral';
}

export interface AgendaSlotContext {
  financialBadge: AgendaContextBadge;
  activityBadge: AgendaContextBadge | null;
  anamnesisBadge: AgendaContextBadge | null;
  hasFinancialBlocker: boolean;
}

export type CrmRadarSeverity = 'alta' | 'media' | 'normal';
export type CrmRadarCategory =
  | 'alerta_sos'
  | 'clinico'
  | 'pacote_financeiro'
  | 'consumo_chat';
export type CrmRadarActionType = 'open_record' | 'open_chat' | 'adjust_package';

export interface CrmRadarItem {
  id: string;
  patientId: string;
  patientName: string;
  severity: CrmRadarSeverity;
  category: CrmRadarCategory;
  categoryLabel: string;
  title: string;
  detail: string;
  metricTag: string;
  actionType: CrmRadarActionType;
  actionLabel: string;
}

function roundCurrency(value: number): number {
  return Math.round(value * 100) / 100;
}

export function formatBrlShort(value: number): string {
  return `R$ ${value.toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function calculateErpCrmKpis(params: {
  grossPaidRevenue: number;
  netAfterGatewayFees: number;
  taxProvisionVault: number;
  effectiveTaxRatePct: number;
  futureReceivablesAmount: number;
  overdueAmount: number;
  sessions: ClinicalSessionRecord[];
  accounts: PatientSessionAccount[];
  primaryPatientId: string;
  primaryTasks: PatientTask[];
  secondaryTasks: PatientTask[];
}): ErpCrmKpisSummary {
  const netRealizedAfterTax = roundCurrency(
    Math.max(0, params.netAfterGatewayFees - params.taxProvisionVault),
  );
  const provisionedReceivables = roundCurrency(
    params.futureReceivablesAmount + params.overdueAmount,
  );
  const taxShareOfNetPct =
    params.grossPaidRevenue > 0
      ? Math.min(100, Math.round((params.taxProvisionVault / params.grossPaidRevenue) * 100))
      : 0;

  const totalSessionsInCycle = params.sessions.length;
  const noShowCount = params.sessions.filter((s) => s.status === 'falta').length;
  const completedOrConfirmedCount = params.sessions.filter(
    (s) => s.status === 'concluida' || s.status === 'em_andamento' || s.status === 'confirmada',
  ).length;
  const occupancyRatePct =
    totalSessionsInCycle > 0
      ? Math.round(((totalSessionsInCycle - noShowCount) / totalSessionsInCycle) * 100)
      : 0;

  const packageAccounts = params.accounts.filter(
    (a) => a.billingMode === 'pacote' && a.packageTotalCredits > 0,
  );
  const packageCreditsTotal = packageAccounts.reduce((sum, a) => sum + a.packageTotalCredits, 0);
  const packageCreditsConsumed = packageAccounts.reduce(
    (sum, a) => sum + Math.max(0, a.packageTotalCredits - a.packageRemainingCredits),
    0,
  );

  // Aggregate gamified activity engagement across all patients (excluding archived tasks)
  const tasksByPatient = new Map<string, PatientTask[]>();
  const activePrimary = params.primaryTasks.filter((t) => !t.archived);
  if (activePrimary.length > 0) {
    tasksByPatient.set(params.primaryPatientId, activePrimary);
  }
  for (const task of params.secondaryTasks) {
    if (task.archived) continue;
    const pid = task.patientId ?? 'secondary';
    const existing = tasksByPatient.get(pid) ?? [];
    existing.push(task);
    tasksByPatient.set(pid, existing);
  }

  let totalTasksActive = 0;
  let totalTasksCompleted = 0;
  const patientPercentages: number[] = [];

  for (const patientTasks of tasksByPatient.values()) {
    const completed = patientTasks.filter((t) => t.status === 'concluida').length;
    totalTasksActive += patientTasks.length;
    totalTasksCompleted += completed;
    if (patientTasks.length > 0) {
      patientPercentages.push((completed / patientTasks.length) * 100);
    }
  }

  const averageEngagementPct =
    patientPercentages.length > 0
      ? Math.round(
          patientPercentages.reduce((sum, pct) => sum + pct, 0) / patientPercentages.length,
        )
      : 0;

  return {
    netRealizedAfterTax,
    provisionedReceivables,
    taxProvisionVault: roundCurrency(params.taxProvisionVault),
    effectiveTaxRatePct: params.effectiveTaxRatePct,
    taxShareOfNetPct,
    occupancyRatePct,
    totalSessionsInCycle,
    completedOrConfirmedCount,
    noShowCount,
    packageCreditsConsumed,
    packageCreditsTotal,
    averageEngagementPct,
    totalTasksCompleted,
    totalTasksActive,
    trackedPatientsCount: tasksByPatient.size,
  };
}

export function buildAgendaSlotContext(params: {
  slot: ScheduledSlot;
  session?: ClinicalSessionRecord;
  account?: PatientSessionAccount;
  financials: FinancialSessionRecord[];
  primaryPatientId: string;
  primaryTasks: PatientTask[];
  secondaryTasks: PatientTask[];
  anamnesisRequests: AnamnesisRequest[];
  financialGatePolicy: FinancialGatePolicy;
}): AgendaSlotContext {
  const gate = evaluateFinancialGatekeeper({
    account: params.account,
    financials: params.financials,
    policy: params.financialGatePolicy,
  });

  let financialBadge: AgendaContextBadge;
  const hasFinancialBlocker =
    gate.overdueAmount > 0 &&
    (!params.session || params.session.status === 'confirmada' || params.session.status === 'agendada');

  if (gate.overdueAmount > 0) {
    financialBadge = {
      label: `Pendência Financeira · ${formatBrlShort(gate.overdueAmount)}`,
      tone: 'danger',
    };
  } else if (
    params.account?.billingMode === 'pacote' &&
    params.account.packageTotalCredits > 0
  ) {
    const remaining = params.account.packageRemainingCredits;
    const total = params.account.packageTotalCredits;
    financialBadge = {
      label: `Pacote Ativo: ${remaining}/${total}`,
      tone: remaining <= 1 ? 'warning' : 'positive',
    };
  } else if (gate.pendingAmount > 0) {
    financialBadge = {
      label: `Fatura Pendente · ${formatBrlShort(gate.pendingAmount)}`,
      tone: 'warning',
    };
  } else {
    financialBadge = {
      label: 'Avulsa · Em dia',
      tone: 'neutral',
    };
  }

  const patientTasks = (
    params.slot.patientId === params.primaryPatientId
      ? params.primaryTasks
      : params.secondaryTasks.filter((t) => t.patientId === params.slot.patientId)
  ).filter((t) => !t.archived);

  let activityBadge: AgendaContextBadge | null = null;
  if (patientTasks.length > 0) {
    const doneCount = patientTasks.filter((t) => t.status === 'concluida').length;
    activityBadge = {
      label: `${doneCount}/${patientTasks.length} tarefas concluídas`,
      tone: doneCount === patientTasks.length ? 'positive' : 'lavender',
    };
  }

  const hasPendingAnamnesis = params.anamnesisRequests.some(
    (req) => req.patientId === params.slot.patientId && req.status === 'pendente',
  );

  const anamnesisBadge: AgendaContextBadge | null = hasPendingAnamnesis
    ? {
        label: 'Anamnese pendente',
        tone: 'warning',
      }
    : null;

  return {
    financialBadge,
    activityBadge,
    anamnesisBadge,
    hasFinancialBlocker,
  };
}

export function buildCrmPriorityRadar(params: {
  primaryPatient: PatientSummary;
  rosterPatients: PatientSummary[];
  accounts: PatientSessionAccount[];
  financials: FinancialSessionRecord[];
  smartChatThreads: SmartChatThread[];
  alerts: ClinicalAlert[];
  moodHistory: MoodEntry[];
  secondaryMoods: Record<string, MoodEntry[]>;
  anamnesisRequests: AnamnesisRequest[];
  sosSignals?: SosSupportSignal[];
}): CrmRadarItem[] {
  const items: CrmRadarItem[] = [];
  const patientNameMap = new Map<string, string>();
  patientNameMap.set(params.primaryPatient.id, params.primaryPatient.name);
  for (const p of params.rosterPatients) {
    patientNameMap.set(p.id, p.name);
  }

  // 0. Ethical SOS Opt-in Signals -> Top Priority
  for (const signal of params.sosSignals ?? []) {
    if (signal.status !== 'enviado') continue;
    const patientName = patientNameMap.get(signal.patientId) ?? signal.patientName;
    items.push({
      id: `radar-sos-${signal.id}`,
      patientId: signal.patientId,
      patientName,
      severity: 'alta',
      category: 'alerta_sos',
      categoryLabel: 'Sinalização Ética (SOS)',
      title: 'Paciente enviou sinalização ética de apoio',
      detail: signal.noteSummary
        ? `"${signal.noteSummary}" · ${signal.quietHoursActive ? 'Registrado fora do horário comercial.' : 'Aguardando acolhimento.'}`
        : `${patientName} acionou o apoio ético (${signal.createdAtLabel}). ${signal.quietHoursActive ? 'Registrado fora do horário comercial.' : 'Verifique o prontuário quando possível.'}`,
      metricTag: signal.createdAtLabel,
      actionType: 'open_record',
      actionLabel: 'Abrir Prontuário',
    });
  }

  // 1. Off-session chat consumption alerts -> [Ajustar Pacote]
  for (const thread of params.smartChatThreads) {
    const impact = calculateHiddenChatTimeImpact({
      consumedMinutes: thread.monthlyConsumedMinutes,
      sessionDurationMinutes: thread.standardSessionMinutes,
      sessionPrice: thread.sessionPrice,
    });
    if (impact.consumptionTier === 'alto') {
      const durationLabel = formatConsumedMinutesLabel(thread.monthlyConsumedMinutes);
      const patientName = patientNameMap.get(thread.patientId) ?? thread.patientName;
      items.push({
        id: `radar-chat-${thread.patientId}`,
        patientId: thread.patientId,
        patientName,
        severity: 'alta',
        category: 'consumo_chat',
        categoryLabel: 'Consumo de Chat',
        title: `Limite de atenção fora de sessão excedido`,
        detail: `${patientName} acumulou ${durationLabel} no chat este mês (${impact.equivalentExtraSessions.toFixed(1).replace('.', ',')}x sessão · est. ${formatBrlShort(impact.estimatedFinancialImpact)}).`,
        metricTag: `${durationLabel} / mês`,
        actionType: 'adjust_package',
        actionLabel: 'Ajustar Pacote',
      });
    }
  }

  // 2. Clinical alerts (high stress / low sleep / pending anamnesis) -> [Abrir Prontuário]
  const canonicalIds = Array.from(patientNameMap.keys());
  for (const patientId of canonicalIds) {
    const patientName = patientNameMap.get(patientId) ?? 'Paciente';
    const moods =
      patientId === params.primaryPatient.id
        ? params.moodHistory
        : (params.secondaryMoods[patientId] ?? []);
    const latestMood = moods[moods.length - 1];
    const pendingAnamnesis = params.anamnesisRequests.find(
      (req) => req.patientId === patientId && req.status === 'pendente',
    );

    if (latestMood && (latestMood.stressLevel >= 7 || latestMood.sleepHours < 6)) {
      items.push({
        id: `radar-clinical-mood-${patientId}`,
        patientId,
        patientName,
        severity: 'alta',
        category: 'clinico',
        categoryLabel: 'Alerta Clínico',
        title: `Estresse elevado e sono abaixo do ideal`,
        detail: `Último check-in registrou estresse ${latestMood.stressLevel}/10 e ${latestMood.sleepHours.toFixed(1).replace('.', ',')}h de sono. Revise o plano antes da sessão.`,
        metricTag: `Estresse ${latestMood.stressLevel}/10`,
        actionType: 'open_record',
        actionLabel: 'Abrir Prontuário',
      });
    } else if (pendingAnamnesis) {
      items.push({
        id: `radar-clinical-anamnesis-${patientId}`,
        patientId,
        patientName,
        severity: 'media',
        category: 'clinico',
        categoryLabel: 'Alerta Clínico',
        title: `Anamnese direcionada aguardando resposta`,
        detail: `"${pendingAnamnesis.title}" ainda não foi respondida (${pendingAnamnesis.dueLabel}).`,
        metricTag: 'Anamnese pendente',
        actionType: 'open_record',
        actionLabel: 'Abrir Prontuário',
      });
    }
  }

  // 3. Financial / Package renewal alerts -> [Abrir Mensagens]
  for (const patientId of canonicalIds) {
    const patientName = patientNameMap.get(patientId) ?? 'Paciente';
    const overdueTotal = roundCurrency(
      params.financials
        .filter((f) => f.patientId === patientId && f.status === 'atrasado')
        .reduce((sum, f) => sum + f.amount, 0),
    );
    const account = params.accounts.find((a) => a.patientId === patientId);

    if (overdueTotal > 0) {
      items.push({
        id: `radar-fin-overdue-${patientId}`,
        patientId,
        patientName,
        severity: 'alta',
        category: 'pacote_financeiro',
        categoryLabel: 'Pacote & Cobrança',
        title: `Pendência financeira bloqueia sala`,
        detail: `Há ${formatBrlShort(overdueTotal)} em aberto para ${patientName}. Envie um lembrete acolhedor pelo chat antes do atendimento.`,
        metricTag: formatBrlShort(overdueTotal),
        actionType: 'open_chat',
        actionLabel: 'Abrir Mensagens',
      });
    } else if (
      account &&
      account.billingMode === 'pacote' &&
      account.packageTotalCredits > 0 &&
      account.packageRemainingCredits <= 2
    ) {
      items.push({
        id: `radar-fin-renewal-${patientId}`,
        patientId,
        patientName,
        severity: account.packageRemainingCredits <= 1 ? 'alta' : 'media',
        category: 'pacote_financeiro',
        categoryLabel: 'Renovação de Pacote',
        title: `Pacote próximo da renovação (${account.packageRemainingCredits}/${account.packageTotalCredits})`,
        detail: `${account.packageName ?? 'Pacote ativo'} de ${patientName} tem ${account.packageRemainingCredits} crédito(s) restante(s)${account.nextRenewalDateLabel ? ` · prev. ${account.nextRenewalDateLabel}` : ''}.`,
        metricTag: `${account.packageRemainingCredits}/${account.packageTotalCredits} créditos`,
        actionType: 'open_chat',
        actionLabel: 'Abrir Mensagens',
      });
    }
  }

  // Fallback unread clinical alert if radar is sparse
  if (items.length < 3) {
    const unreadAlert = params.alerts.find((a) => !a.read);
    if (unreadAlert && !items.some((i) => i.patientId === unreadAlert.patientId && i.category === 'clinico')) {
      items.push({
        id: `radar-alert-${unreadAlert.id}`,
        patientId: unreadAlert.patientId,
        patientName: unreadAlert.patientName,
        severity: 'normal',
        category: 'clinico',
        categoryLabel: 'Atualização Clínica',
        title: unreadAlert.title,
        detail: unreadAlert.detail,
        metricTag: unreadAlert.timeAgo,
        actionType: 'open_record',
        actionLabel: 'Abrir Prontuário',
      });
    }
  }

  const severityRank: Record<CrmRadarSeverity, number> = {
    alta: 0,
    media: 1,
    normal: 2,
  };
  const categoryRank: Record<CrmRadarCategory, number> = {
    alerta_sos: -1,
    consumo_chat: 0,
    pacote_financeiro: 1,
    clinico: 2,
  };

  return items
    .sort((a, b) => {
      const sevDiff = severityRank[a.severity] - severityRank[b.severity];
      if (sevDiff !== 0) return sevDiff;
      return categoryRank[a.category] - categoryRank[b.category];
    })
    .slice(0, 5);
}
