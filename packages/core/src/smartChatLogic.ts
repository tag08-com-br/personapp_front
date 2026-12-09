import type {
  ChatConsumptionTier,
  ClinicalSessionRecord,
  SmartChatAttachment,
  SmartChatMessage,
  SmartChatThread,
  UserRole,
} from './types';

export const LONG_MESSAGE_CHAR_LIMIT = 400;
export const CONSECUTIVE_PATIENT_MSG_LIMIT = 3;

export function classifyChatConsumption(minutes: number): {
  tier: ChatConsumptionTier;
  label: string;
} {
  if (minutes <= 20) {
    return { tier: 'baixo', label: 'Baixo' };
  }
  if (minutes <= 50) {
    return { tier: 'moderado', label: 'Moderado' };
  }
  return { tier: 'alto', label: 'Alto Consumo' };
}

export function formatConsumedMinutesLabel(minutes: number): string {
  const safeMinutes = Math.max(0, Math.round(minutes));
  if (safeMinutes < 60) {
    return `${safeMinutes} min`;
  }
  const hours = Math.floor(safeMinutes / 60);
  const rem = safeMinutes % 60;
  if (rem === 0) {
    return `${hours}h`;
  }
  return `${hours}h${String(rem).padStart(2, '0')}m`;
}

export interface HiddenChatTimeImpact {
  consumedMinutes: number;
  formattedDuration: string;
  equivalentExtraSessions: number;
  estimatedFinancialImpact: number;
  consumptionTier: ChatConsumptionTier;
  consumptionLabel: string;
  summaryHeadline: string;
}

export function calculateHiddenChatTimeImpact(params: {
  consumedMinutes: number;
  sessionDurationMinutes?: number;
  sessionPrice: number;
}): HiddenChatTimeImpact {
  const safeMinutes = Math.max(0, Math.round(params.consumedMinutes));
  const standardDuration = Math.max(1, params.sessionDurationMinutes ?? 50);
  const rawSessions = safeMinutes / standardDuration;
  const equivalentExtraSessions = Math.round(rawSessions * 10) / 10;
  const estimatedFinancialImpact =
    Math.round(rawSessions * params.sessionPrice * 100) / 100;
  const formattedDuration = formatConsumedMinutesLabel(safeMinutes);
  const { tier, label } = classifyChatConsumption(safeMinutes);

  const formattedSessions = equivalentExtraSessions.toFixed(1).replace('.', ',');

  return {
    consumedMinutes: safeMinutes,
    formattedDuration,
    equivalentExtraSessions,
    estimatedFinancialImpact,
    consumptionTier: tier,
    consumptionLabel: label,
    summaryHeadline: `Tempo fora de sessão: ${formattedDuration} no mês | Equivale a ${formattedSessions} sessão extra`,
  };
}

export function countTrailingPatientMessages(messages: SmartChatMessage[]): number {
  let count = 0;
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const msg = messages[i];
    if (msg.isAutoReply || msg.senderRole === 'sistema') {
      continue;
    }
    if (msg.senderRole === 'paciente') {
      count += 1;
    } else {
      break;
    }
  }
  return count;
}

export interface AntiTextSessionGuardrailEvaluation {
  draftCharCount: number;
  draftExceedsLimit: boolean;
  consecutivePatientMessages: number;
  consecutiveLimitExceeded: boolean;
  shouldShowGuardrail: boolean;
  reason: 'none' | 'long_draft' | 'consecutive_messages' | 'both';
  suggestionCopy: string;
}

export function evaluateAntiTextSessionGuardrail(params: {
  draftText: string;
  messages: SmartChatMessage[];
  charLimit?: number;
  consecutiveLimit?: number;
}): AntiTextSessionGuardrailEvaluation {
  const charLimit = params.charLimit ?? LONG_MESSAGE_CHAR_LIMIT;
  const consecutiveLimit = params.consecutiveLimit ?? CONSECUTIVE_PATIENT_MSG_LIMIT;

  const trimmed = params.draftText.trim();
  const draftCharCount = trimmed.length;
  const draftExceedsLimit = draftCharCount > charLimit;

  const consecutivePatientMessages = countTrailingPatientMessages(params.messages);
  // Trigger when patient has sent > 3 consecutive messages without reply,
  // or already has 3 in a row and is typing a 4th message.
  const consecutiveLimitExceeded =
    consecutivePatientMessages > consecutiveLimit ||
    (consecutivePatientMessages >= consecutiveLimit && draftCharCount > 0);

  let reason: AntiTextSessionGuardrailEvaluation['reason'] = 'none';
  if (draftExceedsLimit && consecutiveLimitExceeded) {
    reason = 'both';
  } else if (draftExceedsLimit) {
    reason = 'long_draft';
  } else if (consecutiveLimitExceeded) {
    reason = 'consecutive_messages';
  }

  return {
    draftCharCount,
    draftExceedsLimit,
    consecutivePatientMessages,
    consecutiveLimitExceeded,
    shouldShowGuardrail: draftExceedsLimit || consecutiveLimitExceeded,
    reason,
    suggestionCopy:
      'Parece que você tem algo importante para aprofundar. Que tal salvar isso como uma nota para a próxima sessão?',
  };
}

export function isLongPatientMessage(
  msg: SmartChatMessage,
  charLimit = LONG_MESSAGE_CHAR_LIMIT,
): boolean {
  return msg.senderRole === 'paciente' && msg.text.trim().length > charLimit;
}

export function buildOutOfOfficeAutoReply(params: {
  threadId: string;
  professionalName: string;
  timestamp: string;
  officeHoursLabel?: string;
  nextReturnLabel?: string;
}): SmartChatMessage {
  const hoursCopy = params.officeHoursLabel ?? 'dias úteis, das 09h às 18h';
  const returnCopy = params.nextReturnLabel ?? 'no próximo dia útil';
  return {
    id: `schat-auto-${Date.now()}`,
    threadId: params.threadId,
    senderRole: 'sistema',
    senderName: `Resposta Automática · ${params.professionalName}`,
    text: `Olá! No momento ${params.professionalName} está em modo Fora de Expediente (atendimento por mensagens: ${hoursCopy}). Sua mensagem foi recebida com segurança e será lida a partir de ${returnCopy}. Em caso de urgência emocional, ligue 188 (CVV).`,
    timestamp: params.timestamp,
    isAutoReply: true,
  };
}

export function estimateInteractionMinutes(text: string): number {
  const length = text.trim().length;
  if (length === 0) return 1;
  const extra = Math.floor(length / 180);
  return Math.min(8, Math.max(2, 2 + extra));
}

export type ChatTriageFilter = 'todas' | 'nao_lidas' | 'notas_compartilhadas';

export function filterSmartChatThreadsByTriage<
  T extends { id: string; patientId: string; patientName: string; packageStatusLabel: string; unreadByProfessional: number },
>(params: {
  threads: T[];
  filter: ChatTriageFilter;
  sharedNotePatientIds: ReadonlySet<string>;
  query?: string;
}): T[] {
  const q = (params.query ?? '').trim().toLowerCase();
  return params.threads.filter((thread) => {
    if (params.filter === 'nao_lidas' && thread.unreadByProfessional <= 0) {
      return false;
    }
    if (
      params.filter === 'notas_compartilhadas' &&
      !params.sharedNotePatientIds.has(thread.patientId)
    ) {
      return false;
    }
    if (!q) return true;
    return (
      thread.patientName.toLowerCase().includes(q) ||
      thread.packageStatusLabel.toLowerCase().includes(q)
    );
  });
}

export interface ContextualQuickReplyOption {
  id: string;
  shortLabel: string;
  fullText: string;
}

export function buildContextualQuickReplies(params: {
  hasSharedDiaryNote: boolean;
  patientName: string;
}): ContextualQuickReplyOption[] {
  const firstName = params.patientName.split(' ')[0] || params.patientName;
  const list: ContextualQuickReplyOption[] = [
    {
      id: 'qr-received-note',
      shortLabel: 'Recebi sua nota, vamos trabalhar na sessão',
      fullText: `Olá, ${firstName}! Recebi sua nota com cuidado e vamos trabalhar esse ponto juntos na nossa próxima sessão.`,
    },
    {
      id: 'qr-slot-confirmed',
      shortLabel: 'Horário confirmado',
      fullText: `Horário confirmado, ${firstName}! Nos vemos na sala segura no combinado.`,
    },
    {
      id: 'qr-activity-ack',
      shortLabel: 'Ótimo registro na atividade',
      fullText: `Vi seu avanço na atividade desta semana, ${firstName}. Excelente consistência — aprofundamos na sessão.`,
    },
  ];

  // Prioritize note-specific reply first if the patient has shared notes
  return params.hasSharedDiaryNote ? list : [list[1], list[0], list[2]];
}

export function filterThreadsForRole(params: {
  threads: SmartChatThread[];
  role: UserRole;
  professionalId?: string;
  patientId?: string;
}): SmartChatThread[] {
  const proId = params.professionalId ?? 'pro-camila';
  const patId = params.patientId ?? 'pat-ana';
  if (params.role === 'profissional') {
    return params.threads.filter(
      (t) => !t.professionalId || t.professionalId === proId,
    );
  }
  return params.threads.filter((t) => t.patientId === patId);
}

export function buildChatAttachmentMeta(params: {
  fileName: string;
  bytes: number;
  mimeType?: string;
  dataUrl?: string;
}): SmartChatAttachment {
  const cleanName = params.fileName.trim() || 'documento-clinico.pdf';
  const lower = cleanName.toLowerCase();
  const mime = (params.mimeType ?? '').toLowerCase();

  let kind: SmartChatAttachment['kind'] = 'documento';
  if (mime.startsWith('image/') || /\.(png|jpe?g|webp|gif)$/.test(lower)) {
    kind = 'imagem';
  } else if (mime === 'application/pdf' || lower.endsWith('.pdf')) {
    kind = 'pdf';
  }

  const safeBytes = Math.max(1024, Math.round(params.bytes));
  const sizeLabel =
    safeBytes >= 1024 * 1024
      ? `${(safeBytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`
      : `${Math.round(safeBytes / 1024)} KB`;

  return {
    name: cleanName,
    sizeLabel,
    kind,
    dataUrl: params.dataUrl,
  };
}

export interface HubNextSessionSnapshot {
  session: ClinicalSessionRecord | null;
  statusLabel: 'Confirmada' | 'Pendente' | 'Em andamento' | 'Sem agenda';
  isConfirmed: boolean;
  modalityLabel: 'Online' | 'Presencial';
}

export function resolveNextSessionForThread(params: {
  sessions: ClinicalSessionRecord[];
  patientId: string;
}): HubNextSessionSnapshot {
  const upcoming = params.sessions.find(
    (s) =>
      s.patientId === params.patientId &&
      (s.status === 'em_andamento' ||
        s.status === 'confirmada' ||
        s.status === 'agendada'),
  );

  if (!upcoming) {
    return {
      session: null,
      statusLabel: 'Sem agenda',
      isConfirmed: false,
      modalityLabel: 'Online',
    };
  }

  const modalityLabel: 'Online' | 'Presencial' =
    upcoming.modality === 'presencial' ? 'Presencial' : 'Online';

  if (upcoming.status === 'em_andamento') {
    return {
      session: upcoming,
      statusLabel: 'Em andamento',
      isConfirmed: true,
      modalityLabel,
    };
  }

  const isConfirmed = upcoming.status === 'confirmada';
  return {
    session: upcoming,
    statusLabel: isConfirmed ? 'Confirmada' : 'Pendente',
    isConfirmed,
    modalityLabel,
  };
}

export interface UnreadReplyQueueResult {
  waitingThreads: SmartChatThread[];
  matchingThreads: SmartChatThread[];
  totalWaitingCount: number;
}

export function buildUnreadReplyQueue(params: {
  threads: SmartChatThread[];
  query?: string;
}): UnreadReplyQueueResult {
  const q = (params.query ?? '').trim().toLowerCase();
  const waitingThreads = params.threads
    .filter((t) => t.unreadByProfessional > 0)
    .sort((a, b) => b.unreadByProfessional - a.unreadByProfessional);

  const matchingThreads = q
    ? params.threads.filter(
        (t) =>
          t.patientName.toLowerCase().includes(q) ||
          t.packageStatusLabel.toLowerCase().includes(q),
      )
    : params.threads;

  return {
    waitingThreads,
    matchingThreads,
    totalWaitingCount: waitingThreads.length,
  };
}



