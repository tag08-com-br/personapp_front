import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildChatAttachmentMeta,
  buildContextualQuickReplies,
  buildOutOfOfficeAutoReply,
  buildUnreadReplyQueue,
  calculateHiddenChatTimeImpact,
  classifyChatConsumption,
  CONSECUTIVE_PATIENT_MSG_LIMIT,
  countTrailingPatientMessages,
  estimateInteractionMinutes,
  evaluateAntiTextSessionGuardrail,
  filterSmartChatThreadsByTriage,
  filterThreadsForRole,
  formatConsumedMinutesLabel,
  isLongPatientMessage,
  LONG_MESSAGE_CHAR_LIMIT,
  resolveNextSessionForThread,
} from './smartChatLogic';
import {
  SEED_CLINICAL_SESSIONS,
  SEED_PARTNER_CHAT_THREADS,
  SEED_SMART_CHAT_THREADS,
} from './seedData';

test('hidden chat time impact computes 38 min (Lucas) and 75 min (1h15m = 1.5 extra session)', () => {
  const lucas = calculateHiddenChatTimeImpact({
    consumedMinutes: 38,
    sessionDurationMinutes: 50,
    sessionPrice: 240,
  });
  assert.equal(lucas.consumedMinutes, 38);
  assert.equal(lucas.formattedDuration, '38 min');
  assert.equal(lucas.consumptionTier, 'moderado');
  assert.equal(lucas.consumptionLabel, 'Moderado');
  assert.equal(lucas.equivalentExtraSessions, 0.8);
  assert.match(lucas.summaryHeadline, /38 min no mês/);

  const sofia = calculateHiddenChatTimeImpact({
    consumedMinutes: 75,
    sessionDurationMinutes: 50,
    sessionPrice: 240,
  });
  assert.equal(sofia.formattedDuration, '1h15m');
  assert.equal(sofia.consumptionTier, 'alto');
  assert.equal(sofia.consumptionLabel, 'Alto Consumo');
  assert.equal(sofia.equivalentExtraSessions, 1.5);
  assert.equal(sofia.estimatedFinancialImpact, 360);
  assert.equal(
    sofia.summaryHeadline,
    'Tempo fora de sessão: 1h15m no mês | Equivale a 1,5 sessão extra',
  );

  assert.equal(classifyChatConsumption(14).tier, 'baixo');
  assert.equal(formatConsumedMinutesLabel(60), '1h');
});

test('anti-text-session guardrail triggers on >400 char draft OR >3 consecutive patient messages', () => {
  const lucasThread = SEED_SMART_CHAT_THREADS[0];
  // Seeded Lucas Almeida thread has a long message (>400 chars) at the end
  const lastMsg = lucasThread.messages[lucasThread.messages.length - 1];
  assert.equal(isLongPatientMessage(lastMsg), true);
  assert.ok(lastMsg.text.length > LONG_MESSAGE_CHAR_LIMIT);

  // Short draft with 1 trailing patient msg -> no guardrail
  const shortEval = evaluateAntiTextSessionGuardrail({
    draftText: 'Tudo bem, obrigado!',
    messages: lucasThread.messages,
  });
  assert.equal(shortEval.shouldShowGuardrail, false);
  assert.equal(shortEval.reason, 'none');

  // Long draft (>400 chars) -> triggers guardrail
  const longDraft = 'a'.repeat(LONG_MESSAGE_CHAR_LIMIT + 15);
  const longEval = evaluateAntiTextSessionGuardrail({
    draftText: longDraft,
    messages: [],
  });
  assert.equal(longEval.shouldShowGuardrail, true);
  assert.equal(longEval.draftExceedsLimit, true);
  assert.equal(longEval.reason, 'long_draft');

  // 3 consecutive patient messages + typing a 4th -> triggers consecutive guardrail
  const threePatientMsgs = Array.from({ length: CONSECUTIVE_PATIENT_MSG_LIMIT }, (_, idx) => ({
    id: `m-${idx}`,
    threadId: 'thread-pat-lucas',
    senderRole: 'paciente' as const,
    senderName: 'Lucas Almeida',
    text: `Mensagem ${idx + 1}`,
    timestamp: '14:00',
  }));
  assert.equal(countTrailingPatientMessages(threePatientMsgs), 3);

  const fourthDraftEval = evaluateAntiTextSessionGuardrail({
    draftText: 'Mais uma coisa que lembrei agora...',
    messages: threePatientMsgs,
  });
  assert.equal(fourthDraftEval.shouldShowGuardrail, true);
  assert.equal(fourthDraftEval.consecutiveLimitExceeded, true);
  assert.equal(fourthDraftEval.reason, 'consecutive_messages');

  // Auto-reply from system should NOT reset trailing patient message count
  const withAutoReply = [
    ...threePatientMsgs,
    buildOutOfOfficeAutoReply({
      threadId: 'thread-pat-lucas',
      professionalName: 'Dra. Camila Mendes',
      timestamp: '19:10',
    }),
  ];
  assert.equal(countTrailingPatientMessages(withAutoReply), 3);
});

test('out-of-office auto-reply and interaction minute estimation produce valid clinical payloads', () => {
  const autoMsg = buildOutOfOfficeAutoReply({
    threadId: 'thread-pat-lucas',
    professionalName: 'Dra. Camila Mendes',
    timestamp: '20:15',
  });
  assert.equal(autoMsg.isAutoReply, true);
  assert.equal(autoMsg.senderRole, 'sistema');
  assert.match(autoMsg.text, /188 \(CVV\)/);
  assert.match(autoMsg.text, /Fora de Expediente/);

  assert.equal(estimateInteractionMinutes('Ok, combinado!'), 2);
  assert.ok(estimateInteractionMinutes('x'.repeat(600)) >= 5);
});

test('Sprint C: chat triage filters and contextual quick replies work accurately', () => {
  const sharedIds = new Set(['pat-ana']);
  const all = filterSmartChatThreadsByTriage({
    threads: SEED_SMART_CHAT_THREADS,
    filter: 'todas',
    sharedNotePatientIds: sharedIds,
  });
  assert.equal(all.length, SEED_SMART_CHAT_THREADS.length);

  const unread = filterSmartChatThreadsByTriage({
    threads: SEED_SMART_CHAT_THREADS,
    filter: 'nao_lidas',
    sharedNotePatientIds: sharedIds,
  });
  assert.ok(unread.every((t) => t.unreadByProfessional > 0));

  const sharedOnly = filterSmartChatThreadsByTriage({
    threads: SEED_SMART_CHAT_THREADS,
    filter: 'notas_compartilhadas',
    sharedNotePatientIds: sharedIds,
  });
  assert.ok(sharedOnly.every((t) => sharedIds.has(t.patientId)));

  const withNoteReplies = buildContextualQuickReplies({
    hasSharedDiaryNote: true,
    patientName: 'Ana Clara',
  });
  assert.equal(withNoteReplies[0].id, 'qr-received-note');
  assert.match(withNoteReplies[0].fullText, /Ana/);

  const noNoteReplies = buildContextualQuickReplies({
    hasSharedDiaryNote: false,
    patientName: 'Lucas Almeida',
  });
  assert.equal(noNoteReplies[0].id, 'qr-slot-confirmed');
});

test('Sprint E: role-scoped thread filtering, attachment metadata, and next-session context', () => {
  const combinedThreads = [...SEED_SMART_CHAT_THREADS, ...SEED_PARTNER_CHAT_THREADS];

  const proThreads = filterThreadsForRole({
    threads: combinedThreads,
    role: 'profissional',
    professionalId: 'pro-camila',
  });
  assert.equal(proThreads.length, 3);
  assert.ok(proThreads.every((t) => t.professionalId === 'pro-camila'));

  const patThreads = filterThreadsForRole({
    threads: combinedThreads,
    role: 'paciente',
    patientId: 'pat-ana',
  });
  assert.equal(patThreads.length, 2);
  assert.ok(patThreads.some((t) => t.professionalId === 'pro-camila'));
  assert.ok(patThreads.some((t) => t.professionalId === 'pro-rafael'));

  const pdfMeta = buildChatAttachmentMeta({
    fileName: 'Exame_Sono_Dez2026.pdf',
    bytes: 420 * 1024,
    mimeType: 'application/pdf',
  });
  assert.equal(pdfMeta.kind, 'pdf');
  assert.equal(pdfMeta.sizeLabel, '420 KB');

  const imgMeta = buildChatAttachmentMeta({
    fileName: 'anotacao_caderno.png',
    bytes: 1.5 * 1024 * 1024,
    mimeType: 'image/png',
  });
  assert.equal(imgMeta.kind, 'imagem');
  assert.equal(imgMeta.sizeLabel, '1,5 MB');

  const anaNext = resolveNextSessionForThread({
    sessions: SEED_CLINICAL_SESSIONS,
    patientId: 'pat-ana',
  });
  assert.ok(anaNext.session);
  assert.equal(anaNext.modalityLabel, 'Online');

  const queue = buildUnreadReplyQueue({
    threads: proThreads,
    query: 'sofia',
  });
  assert.equal(queue.totalWaitingCount, 2);
  assert.equal(queue.waitingThreads[0].patientId, 'pat-sofia');
  assert.equal(queue.matchingThreads.length, 1);
  assert.equal(queue.matchingThreads[0].patientId, 'pat-sofia');
});
