import type {
  ActivityQuickTemplate,
  AnamnesisAnswer,
  AnamnesisQuestion,
  AnamnesisSubmission,
  ClinicalDocument,
  ClinicalNote,
  ClinicalScaleEntry,
  PatientSummary,
  PatientTask,
} from './types';
import type { VisibleClinicalSnapshot } from './personappLogic';

export const CLINICAL_GOALS_CATALOG: string[] = [
  'Regulação da Ansiedade',
  'Higiene do Sono',
  'Autocompaixão & Limites',
  'Manejo do Estresse',
  'Acompanhamento Psiquiátrico',
];

export const ACTIVITY_QUICK_TEMPLATES: ActivityQuickTemplate[] = [
  {
    id: 'tpl-rpd',
    label: 'Registro de Pensamentos (RPD)',
    shortTag: 'TCC · 3 passos',
    clinicalGoal: 'Regulação da Ansiedade',
    title: 'Registro de Pensamentos Automáticos (RPD)',
    description:
      'Identifique o pensamento que gerou desconforto, avalie a intensidade e construa uma visão mais equilibrada.',
    tone: 'lavender',
    xpReward: 60,
    blocks: [
      {
        type: 'flippable_card',
        title: 'Carta 1 · Situação e Pensamento',
        prompt: 'O que aconteceu hoje que disparou um pensamento automático incômodo?',
        backTitle: 'Lente da Evidência (TCC)',
        backGuidance:
          'Separe o fato concreto da interpretação. Que evidência real contradiz o pior cenário?',
        buddyHint: 'Observar o pensamento de fora já tira metade da força dele.',
      },
      {
        type: 'emotional_slider',
        title: 'Termômetro de Intensidade',
        prompt: 'De 1 a 10, qual o nível de ansiedade ou tensão percebido neste momento?',
        minLabel: '1 · Tranquilo',
        maxLabel: '10 · Muito intenso',
        buddyHint: 'Nomear e medir a emoção traz clareza sem julgamento.',
      },
      {
        type: 'free_expression',
        title: 'Pensamento Alternativo Mais Equilibrado',
        prompt: 'Escreva, grave um áudio curto ou anexe uma foto com uma perspectiva mais justa e gentil.',
        buddyHint: 'Você pode usar voz se estiver mais leve que digitar.',
        allowAudio: true,
        allowPhoto: true,
        allowText: true,
      },
    ],
  },
  {
    id: 'tpl-sleep-checkin',
    label: 'Check-in de Sono',
    shortTag: 'Rotina · 3 passos',
    clinicalGoal: 'Higiene do Sono',
    title: 'Check-in de Higiene do Sono',
    description:
      'Acompanhe sua qualidade de descanso e micro-hábitos noturnos em menos de 2 minutos.',
    tone: 'lime',
    xpReward: 40,
    blocks: [
      {
        type: 'emotional_slider',
        title: 'Energia ao Despertar',
        prompt: 'De 1 a 10, quanto você sentiu que o sono desta noite restaurou sua energia?',
        minLabel: '1 · Exausto(a)',
        maxLabel: '10 · Restaurado(a)',
        buddyHint: 'Cada registro ajuda a calibrar seu ritmo de descanso.',
      },
      {
        type: 'quick_quiz',
        title: 'Desligamento de Telas',
        prompt: 'Você conseguiu reduzir ou desligar telas 30 minutos antes de dormir?',
        options: ['Sim, consegui desligar antes', 'Parcialmente', 'Não consegui ontem'],
        buddyHint: 'Sem cobrança — observar o padrão já é progresso.',
      },
      {
        type: 'flippable_card',
        title: 'Carta de Desaceleração Noturna',
        prompt: 'Toque para virar a carta e escolher um micro-hábito gentil para hoje à noite.',
        backTitle: 'Ritual de 5 Minutos',
        backGuidance:
          'Diminua as luzes 20 min antes de deitar e anote 1 pendência para amanhã fora da cama.',
        buddyHint: 'Pequenos rituais repetidos criam segurança para o cérebro dormir.',
      },
    ],
  },
  {
    id: 'tpl-breathing',
    label: 'Respiração Guiada 4-7-8',
    shortTag: 'Regulação · 3 passos',
    clinicalGoal: 'Regulação da Ansiedade',
    title: 'Pausa de Respiração Guiada 4-7-8',
    description:
      'Exercício sensorial de 3 minutos para desacelerar batimentos e aliviar ativação fisiológica.',
    tone: 'sky',
    xpReward: 35,
    blocks: [
      {
        type: 'emotional_slider',
        title: 'Check-in Pré-Respiração',
        prompt: 'Como está o ritmo interno do seu corpo antes da pausa?',
        minLabel: '1 · Calmo',
        maxLabel: '10 · Muito acelerado',
        buddyHint: 'Comece apenas notando o ar entrar e sair.',
      },
      {
        type: 'breathing_guide',
        title: 'Cadência 4-7-8',
        prompt: 'Inspire por 4s, segure suavemente por 7s e solte devagar por 8s.',
        durationSeconds: 180,
        buddyHint: 'Solte os ombros e relaxe o maxilar a cada expiração.',
      },
      {
        type: 'flippable_card',
        title: 'Ancoragem Pós-Pausa',
        prompt: 'Vire a carta para registrar 1 sensação corporal mais leve após respirar.',
        backTitle: 'Sinal de Segurança',
        backGuidance:
          'Mesmo 1 ponto a menos na tensão mostra ao sistema nervoso que você pode desacelerar.',
        buddyHint: 'Você cuidou do seu ritmo agora.',
      },
    ],
  },
];

export interface StandardizedScaleDefinition {
  key: 'gad_checkin' | 'mood_energy_checkin';
  title: string;
  subtitle: string;
  maxScore: number;
  xpReward: number;
  questions: AnamnesisQuestion[];
}

export const STANDARDIZED_SCALE_DEFINITIONS: StandardizedScaleDefinition[] = [
  {
    key: 'gad_checkin',
    title: 'Check-in Semanal de Ansiedade (Escala Breve)',
    subtitle: 'Rastreio visual evolutivo de sintomas de ansiedade na última semana (0 a 21 pts)',
    maxScore: 21,
    xpReward: 45,
    questions: [
      {
        id: 'scale-gad-1',
        prompt: 'Nos últimos 7 dias, com que frequência você se sentiu nervoso(a), ansioso(a) ou no limite?',
        helperText: 'Avalie de 1 (quase nunca) a 10 (quase todos os dias).',
        type: 'scale',
        required: true,
        minLabel: '1 · Quase nunca',
        maxLabel: '10 · Quase todo dia',
      },
      {
        id: 'scale-gad-2',
        prompt: 'Com que frequência teve dificuldade para controlar preocupações ou relaxar?',
        helperText: 'Não há certo ou errado — essa medida ajuda a acompanhar sua evolução.',
        type: 'scale',
        required: true,
        minLabel: '1 · Leve / raro',
        maxLabel: '10 · Muito frequente',
      },
      {
        id: 'scale-gad-3',
        prompt: 'Houve algum gatilho específico que impactou seu bem-estar nesta semana? (Opcional)',
        type: 'text',
        required: false,
      },
    ],
  },
  {
    key: 'mood_energy_checkin',
    title: 'Check-in Semanal de Humor & Energia',
    subtitle: 'Acompanhamento de disposição, sono e vitalidade semanal (0 a 21 pts)',
    maxScore: 21,
    xpReward: 45,
    questions: [
      {
        id: 'scale-mood-1',
        prompt: 'Como você avalia sua sensação de cansaço ou baixa energia na última semana?',
        helperText: 'Quanto maior a nota, maior o cansaço percebido.',
        type: 'scale',
        required: true,
        minLabel: '1 · Boa energia',
        maxLabel: '10 · Muito esgotamento',
      },
      {
        id: 'scale-mood-2',
        prompt: 'Como esteve seu interesse ou prazer nas atividades cotidianas?',
        helperText: 'Avalie o grau de dificuldade para sentir prazer/engajamento.',
        type: 'scale',
        required: true,
        minLabel: '1 · Muito engajado(a)',
        maxLabel: '10 · Bastante difícil',
      },
      {
        id: 'scale-mood-3',
        prompt: 'Alguma conquista ou ajuste que ajudou seu humor nos últimos dias? (Opcional)',
        type: 'text',
        required: false,
      },
    ],
  },
];

export const SEED_CLINICAL_SCALES: ClinicalScaleEntry[] = [
  {
    id: 'sc-ana-1',
    patientId: 'pat-ana',
    scaleKey: 'gad_checkin',
    scaleTitle: 'Check-in Semanal de Ansiedade',
    dateLabel: '14 Nov',
    score: 14,
    maxScore: 21,
    severityLabel: 'Moderado',
    source: 'paciente',
    note: 'Semana de entregas acumuladas e sono abaixo de 6h30.',
  },
  {
    id: 'sc-ana-2',
    patientId: 'pat-ana',
    scaleKey: 'gad_checkin',
    scaleTitle: 'Check-in Semanal de Ansiedade',
    dateLabel: '21 Nov',
    score: 11,
    maxScore: 21,
    severityLabel: 'Moderado',
    source: 'paciente',
    note: 'Início das pausas de respiração 4-7-8 no meio da tarde.',
  },
  {
    id: 'sc-ana-3',
    patientId: 'pat-ana',
    scaleKey: 'gad_checkin',
    scaleTitle: 'Check-in Semanal de Ansiedade',
    dateLabel: '28 Nov',
    score: 8,
    maxScore: 21,
    severityLabel: 'Leve',
    source: 'paciente',
    note: 'Melhora consistente após ritual de desligamento às 21h30.',
  },
  {
    id: 'sc-lucas-1',
    patientId: 'pat-lucas',
    scaleKey: 'gad_checkin',
    scaleTitle: 'Check-in Semanal de Ansiedade',
    dateLabel: '20 Nov',
    score: 16,
    maxScore: 21,
    severityLabel: 'Elevado',
    source: 'profissional',
    note: 'Sobrecarga ocupacional e privação parcial de sono.',
  },
  {
    id: 'sc-lucas-2',
    patientId: 'pat-lucas',
    scaleKey: 'gad_checkin',
    scaleTitle: 'Check-in Semanal de Ansiedade',
    dateLabel: '28 Nov',
    score: 14,
    maxScore: 21,
    severityLabel: 'Moderado',
    source: 'paciente',
    note: 'Pequena queda após incluir pausas de 10 min entre blocos.',
  },
  {
    id: 'sc-sofia-1',
    patientId: 'pat-sofia',
    scaleKey: 'mood_energy_checkin',
    scaleTitle: 'Check-in Semanal de Humor & Energia',
    dateLabel: '29 Nov',
    score: 5,
    maxScore: 21,
    severityLabel: 'Leve',
    source: 'paciente',
    note: 'Rotina estável e boa vitalidade diurna.',
  },
];

// Dedicated tasks assigned by secondary active specialist (Dr. Rafael Costa · Psiquiatra)
// Kept separate from SEED_TASKS so existing unit tests on SEED_TASKS remain 100% intact.
export const SEED_PARTNER_TASKS: PatientTask[] = [
  {
    id: 'task-rafael-med-check',
    patientId: 'pat-ana',
    numberLabel: '01',
    title: 'Check-in Circadiano e Medicação',
    subtitle: 'Acompanhamento psiquiátrico integrado',
    description:
      'Registre horário de tomada e percepção de energia matinal para ajustarmos seu plano com precisão.',
    kind: 'quiz',
    tone: 'sky',
    status: 'pendente',
    dueLabel: 'Para esta semana',
    xpReward: 40,
    assignedById: 'pro-rafael',
    assignedByName: 'Dr. Rafael Costa',
    clinicalGoal: 'Acompanhamento Psiquiátrico',
    blocks: [
      {
        id: 'raf-b1',
        type: 'quick_quiz',
        title: 'Regularidade da Rotina',
        prompt: 'Você manteve o horário combinado da sua rotina matinal nos últimos 5 dias?',
        buddyHint: 'Registrar sem perfeccionismo ajuda Dr. Rafael a ajustar sua conduta.',
        options: ['Sim, todos os dias', 'Na maioria dos dias (3–4)', 'Oscilou bastante'],
      },
      {
        id: 'raf-b2',
        type: 'emotional_slider',
        title: 'Qualidade da Energia Matinal',
        prompt: 'De 1 a 10, como esteve sua disposição nas primeiras 2 horas após acordar?',
        minLabel: '1 · Sonolência intensa',
        maxLabel: '10 · Disposição plena',
        buddyHint: 'Observe seu ritmo biológico com curiosidade.',
      },
      {
        id: 'raf-b3',
        type: 'free_expression',
        title: 'Observações para a Consulta Médica',
        prompt: 'Anote qualquer efeito percebido, dúvida ou ajuste que queira levar ao Dr. Rafael.',
        buddyHint: 'Leve seus pontos organizados para aproveitar melhor a consulta.',
        allowAudio: true,
        allowPhoto: false,
        allowText: true,
      },
    ],
  },
  {
    id: 'task-rafael-sleep-log',
    patientId: 'pat-ana',
    numberLabel: '02',
    title: 'Mapa de Latência do Sono',
    subtitle: 'Higiene circadiana · Psiquiatria',
    description:
      'Observe quanto tempo levou para pegar no sono e despertares noturnos nesta semana.',
    kind: 'checklist',
    tone: 'lavender',
    status: 'concluida',
    dueLabel: 'Concluída',
    xpReward: 45,
    assignedById: 'pro-rafael',
    assignedByName: 'Dr. Rafael Costa',
    clinicalGoal: 'Higiene do Sono',
    completedAt: '01 Dez, 08:30',
  },
];

export function inferTaskClinicalGoal(task: PatientTask): string {
  if (task.clinicalGoal && task.clinicalGoal.trim()) {
    return task.clinicalGoal.trim();
  }
  const haystack = `${task.title} ${task.subtitle} ${task.description}`.toLowerCase();
  if (haystack.includes('sono') || haystack.includes('noturn') || haystack.includes('circadian')) {
    return 'Higiene do Sono';
  }
  if (
    haystack.includes('ansiedad') ||
    haystack.includes('cognitiv') ||
    haystack.includes('respir') ||
    haystack.includes('rpd')
  ) {
    return 'Regulação da Ansiedade';
  }
  if (haystack.includes('estresse') || haystack.includes('sobrecarga')) {
    return 'Manejo do Estresse';
  }
  return 'Autocompaixão & Limites';
}

export interface GoalGroupedTasks {
  goal: string;
  tasks: PatientTask[];
  completedCount: number;
  totalCount: number;
}

export function groupTasksByClinicalGoal(tasks: PatientTask[]): GoalGroupedTasks[] {
  const map = new Map<string, PatientTask[]>();
  for (const t of tasks) {
    const goal = inferTaskClinicalGoal(t);
    const list = map.get(goal) ?? [];
    list.push(t);
    map.set(goal, list);
  }
  return Array.from(map.entries()).map(([goal, groupTasks]) => ({
    goal,
    tasks: groupTasks,
    completedCount: groupTasks.filter((t) => t.status === 'concluida').length,
    totalCount: groupTasks.length,
  }));
}

export function computeScaleScoreFromAnswers(
  answers: AnamnesisAnswer[],
  maxScore = 21,
): { score: number; severityLabel: 'Leve' | 'Moderado' | 'Elevado'; note?: string } {
  const numericValues = answers
    .map((a) => (typeof a.value === 'number' ? a.value : null))
    .filter((n): n is number => n !== null);
  const textNote = answers.find((a) => typeof a.value === 'string' && a.value.trim().length > 0);

  const avgOutOfTen =
    numericValues.length > 0
      ? numericValues.reduce((sum, n) => sum + n, 0) / numericValues.length
      : 5;
  const score = Math.max(0, Math.min(maxScore, Math.round((avgOutOfTen / 10) * maxScore)));

  const ratio = maxScore > 0 ? score / maxScore : 0;
  const severityLabel: 'Leve' | 'Moderado' | 'Elevado' =
    ratio <= 0.42 ? 'Leve' : ratio <= 0.7 ? 'Moderado' : 'Elevado';

  return {
    score,
    severityLabel,
    note: textNote ? String(textNote.value).trim() : undefined,
  };
}

export function buildAttendanceDeclarationDocument(params: {
  patient: PatientSummary;
  professionalName: string;
  professionalRegistry: string;
  sessionsCompletedCount: number;
  dateLabel: string;
}): ClinicalDocument {
  return {
    id: `doc-decl-${Date.now()}`,
    patientId: params.patient.id,
    title: `Declaração de Acompanhamento Clínico — ${params.patient.name}`,
    category: 'Atestado / Declaração',
    dateLabel: params.dateLabel,
    sizeLabel: '142 KB',
    issuedByName: params.professionalName,
    issuedByRegistry: params.professionalRegistry,
    contentSummary: `Declaro, para os devidos fins, que ${params.patient.name} encontra-se em acompanhamento clínico regular sob meus cuidados (${params.professionalName} · ${params.professionalRegistry}), com ${Math.max(1, params.sessionsCompletedCount)} sessão(ões) registrada(s) no ciclo atual. Documento estritamente clínico, sem informações financeiras ou fiscais (IF-04).`,
    authorizedScopesIncluded: ['Vínculo terapêutico ativo', 'Frequência de acompanhamento'],
  };
}

export function buildTransferOfCarePackage(params: {
  patient: PatientSummary;
  professionalName: string;
  professionalRegistry: string;
  clinicalData: VisibleClinicalSnapshot;
  notes: ClinicalNote[];
  scales: ClinicalScaleEntry[];
  tasks: PatientTask[];
  anamnesisHistory: AnamnesisSubmission[];
  dateLabel: string;
}): ClinicalDocument {
  const included: string[] = ['Identificação clínica e focos terapêuticos'];
  const omitted: string[] = [];
  const summaryParts: string[] = [
    `Resumo de Transferência de Cuidado emitido por ${params.professionalName} (${params.professionalRegistry}) para continuidade assistencial de ${params.patient.name}.`,
    `Focos principais: ${params.patient.focusAreas.join(', ')}.`,
  ];

  if (!params.clinicalData.moodRestricted) {
    included.push('Tendência de humor e check-ins');
    summaryParts.push(
      `Check-ins recentes: média de sono ${params.patient.sleepAvgLabel}, estresse ${params.patient.stressLabel}.`,
    );
  } else {
    omitted.push('Histórico de humor (privado por consentimento LGPD)');
  }

  if (!params.clinicalData.activitiesRestricted) {
    included.push('Metas terapêuticas e adesão');
    const doneCount = params.tasks.filter((t) => t.status === 'concluida').length;
    summaryParts.push(
      `Plano terapêutico: ${doneCount}/${params.tasks.length} atividade(s) concluída(s).`,
    );
  } else {
    omitted.push('Atividades terapêuticas (privado por consentimento LGPD)');
  }

  if (!params.clinicalData.anamnesisRestricted && params.anamnesisHistory.length > 0) {
    included.push('Síntese de anamnese estruturada');
    summaryParts.push(
      `Anamnese estruturada registrada (${params.anamnesisHistory.length} versão(ões)).`,
    );
  } else if (params.clinicalData.anamnesisRestricted) {
    omitted.push('Anamnese clínica (privado por consentimento LGPD)');
  }

  if (params.scales.length > 0) {
    const latest = params.scales[params.scales.length - 1];
    included.push('Evolução de escalas padronizadas');
    summaryParts.push(
      `Última escala (${latest.scaleTitle}): ${latest.score}/${latest.maxScore} (${latest.severityLabel}).`,
    );
  }

  if (params.notes.length > 0) {
    included.push(`Síntese de evolução clínica (${params.notes.length} registro(s))`);
  }

  // Strict IF-04 separation notice: never include payment amounts or fiscal receipts
  summaryParts.push(
    'Separação IF-04: Nenhum dado financeiro, valor de honorários ou recibo fiscal foi incluído neste pacote clínico.',
  );

  return {
    id: `doc-toc-${Date.now()}`,
    patientId: params.patient.id,
    title: `Resumo Clínico para Transferência de Cuidado — ${params.patient.name}`,
    category: 'Transferência de Cuidado',
    dateLabel: params.dateLabel,
    sizeLabel: '318 KB',
    issuedByName: params.professionalName,
    issuedByRegistry: params.professionalRegistry,
    contentSummary: summaryParts.join(' '),
    authorizedScopesIncluded: included,
    omittedScopesNotice: omitted,
  };
}

export interface PackageUsagePulse {
  usedSessions: number;
  totalSessions: number;
  remainingSessions: number;
  usagePct: number;
  compactLabel: string;
  subtitleLabel: string;
  isPackage: boolean;
}

export function computePackageUsagePulse(params: {
  account?: {
    billingMode: 'pacote' | 'avulsa';
    packageTotalCredits: number;
    packageRemainingCredits: number;
  };
  completedSessionsCount: number;
}): PackageUsagePulse {
  const acc = params.account;
  if (acc && acc.billingMode === 'pacote' && acc.packageTotalCredits > 0) {
    const total = acc.packageTotalCredits;
    const remaining = Math.max(0, Math.min(total, acc.packageRemainingCredits));
    const used = Math.max(0, total - remaining);
    const usagePct = Math.round((used / total) * 100);
    return {
      usedSessions: used,
      totalSessions: total,
      remainingSessions: remaining,
      usagePct,
      compactLabel: `${used}/${total} sessões`,
      subtitleLabel: `${remaining} restante(s) no pacote`,
      isPackage: true,
    };
  }

  const completed = Math.max(0, params.completedSessionsCount);
  const cycleTarget = 4;
  const cycleUsed = Math.min(cycleTarget, completed);
  return {
    usedSessions: cycleUsed,
    totalSessions: cycleTarget,
    remainingSessions: Math.max(0, cycleTarget - cycleUsed),
    usagePct: Math.round((cycleUsed / cycleTarget) * 100),
    compactLabel: `${completed} avulsa(s)`,
    subtitleLabel: 'Modalidade avulsa',
    isPackage: false,
  };
}

export interface WeeklyRhythmPill {
  dayShort: string;
  state: 'completed' | 'today' | 'scheduled';
}

export function computeWeeklyPlanRhythm(params: {
  tasks: PatientTask[];
  streakDays: number;
}): {
  days: WeeklyRhythmPill[];
  completedDaysCount: number;
  summaryLabel: string;
} {
  const labels = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
  const doneTasks = params.tasks.filter((t) => t.status === 'concluida').length;
  const activeCount = Math.max(
    1,
    Math.min(5, doneTasks + (params.streakDays >= 4 ? 2 : 1)),
  );
  // Today is index 4 (Sex, 04 Dez 2026)
  const todayIdx = 4;

  const days: WeeklyRhythmPill[] = labels.map((dayShort, idx) => {
    if (idx < activeCount && idx < todayIdx) {
      return { dayShort, state: 'completed' };
    }
    if (idx === todayIdx) {
      return { dayShort, state: 'today' };
    }
    return { dayShort, state: 'scheduled' };
  });

  const completedDaysCount = days.filter((d) => d.state === 'completed').length;
  return {
    days,
    completedDaysCount,
    summaryLabel: `Ritmo semanal · ${completedDaysCount}/5 dias ativos`,
  };
}

export interface TaskMicroStepProgress {
  completedSteps: number;
  totalSteps: number;
  goalLabel: string;
  stepsLabel: string;
  frequencyLabel: string;
  isDone: boolean;
}

export function computeTaskMicroStepProgress(task: PatientTask): TaskMicroStepProgress {
  const goalLabel = inferTaskClinicalGoal(task);
  const checklistTotal = task.checklist?.length ?? 0;
  const blocksTotal = task.blocks?.length ?? 0;
  const totalSteps = Math.max(2, checklistTotal > 0 ? checklistTotal : blocksTotal > 0 ? blocksTotal : 3);

  let completedSteps = 0;
  if (task.status === 'concluida') {
    completedSteps = totalSteps;
  } else if (checklistTotal > 0 && task.checklist) {
    completedSteps = task.checklist.filter((item) => item.done).length;
  } else if (task.status === 'em_andamento') {
    completedSteps = Math.max(1, Math.floor(totalSteps / 2));
  }

  return {
    completedSteps,
    totalSteps,
    goalLabel,
    stepsLabel: `${completedSteps}/${totalSteps} etapas`,
    frequencyLabel: task.completedAt ? `Concluída · ${task.completedAt}` : task.dueLabel,
    isDone: task.status === 'concluida',
  };
}

export interface ProfessionalHorizonSummary {
  todaySessionsCount: number;
  b3aPendingCount: number;
  headline: string;
  detailLine: string;
}

export function computeProfessionalHorizonPulse(params: {
  sessions: Array<{ dateLabel: string; status: string }>;
  unreadAlertsCount: number;
  pendingSosCount: number;
  pendingReschedulesCount: number;
  overdueFinancialsCount: number;
  todayDateLabel?: string;
}): ProfessionalHorizonSummary {
  const todayLabel = params.todayDateLabel ?? '04 Dez 2026';
  const todaySessionsCount = params.sessions.filter(
    (s) => s.dateLabel === todayLabel && s.status !== 'falta',
  ).length;
  const b3aPendingCount =
    params.unreadAlertsCount +
    params.pendingSosCount +
    params.pendingReschedulesCount +
    params.overdueFinancialsCount;

  const sessionWord = todaySessionsCount === 1 ? 'sessão agendada' : 'sessões agendadas';
  const pendingWord = b3aPendingCount === 1 ? 'pendência B3-A' : 'pendências B3-A';

  return {
    todaySessionsCount,
    b3aPendingCount,
    headline: `Hoje: ${todaySessionsCount} ${sessionWord}`,
    detailLine:
      b3aPendingCount > 0
        ? `${b3aPendingCount} ${pendingWord} para revisar`
        : 'Nenhuma pendência B3-A em aberto',
  };
}

export interface PatientTrailHorizonSummary {
  nextSessionLabel: string;
  activeGoalsCount: number;
  completedTasksCount: number;
  totalTasksCount: number;
  summaryLine: string;
}

export function computePatientTrailHorizon(params: {
  nextSessionLabel: string;
  tasks: PatientTask[];
}): PatientTrailHorizonSummary {
  const groups = groupTasksByClinicalGoal(params.tasks);
  const activeGoalsCount = groups.filter((g) => g.completedCount < g.totalCount).length;
  const completedTasksCount = params.tasks.filter((t) => t.status === 'concluida').length;
  const totalTasksCount = params.tasks.length;
  const effectiveGoals = activeGoalsCount > 0 ? activeGoalsCount : groups.length;

  return {
    nextSessionLabel: params.nextSessionLabel,
    activeGoalsCount: effectiveGoals,
    completedTasksCount,
    totalTasksCount,
    summaryLine: `${params.nextSessionLabel} · ${effectiveGoals} ${effectiveGoals === 1 ? 'meta ativa' : 'metas ativas'} na semana`,
  };
}

export type JourneyMilestoneKind = 'journey_start' | 'scale_review' | 'goal_achieved';

export interface JourneyMilestoneItem {
  id: string;
  kind: JourneyMilestoneKind;
  dateLabel: string;
  title: string;
  subtitle: string;
  badgeLabel: string;
}

export function buildClinicalJourneyMilestones(params: {
  patientName: string;
  scales: ClinicalScaleEntry[];
  tasks: PatientTask[];
}): JourneyMilestoneItem[] {
  const milestones: JourneyMilestoneItem[] = [];

  // Latest scale review milestone
  if (params.scales.length > 0) {
    const latest = params.scales[params.scales.length - 1];
    const first = params.scales[0];
    const delta = first.score - latest.score;
    milestones.push({
      id: `ms-scale-${latest.id}`,
      kind: 'scale_review',
      dateLabel: `${latest.dateLabel} 2026`,
      title: `Revisão de Escala · ${latest.scaleTitle}`,
      subtitle:
        delta > 0
          ? `Pontuação ${latest.score}/${latest.maxScore} (${latest.severityLabel}) · redução de ${delta} pts desde o início.`
          : `Pontuação ${latest.score}/${latest.maxScore} (${latest.severityLabel}) registrada na curva evolutiva.`,
      badgeLabel: 'Revisão de Escala',
    });
  }

  // Achieved clinical goal milestone
  const groups = groupTasksByClinicalGoal(params.tasks);
  const completedGoal = groups.find((g) => g.totalCount > 0 && g.completedCount === g.totalCount);
  if (completedGoal) {
    milestones.push({
      id: `ms-goal-${completedGoal.goal}`,
      kind: 'goal_achieved',
      dateLabel: '01 Dez 2026',
      title: `Meta Atingida · ${completedGoal.goal}`,
      subtitle: `${completedGoal.completedCount}/${completedGoal.totalCount} atividades concluídas por ${params.patientName} neste ciclo.`,
      badgeLabel: 'Meta Atingida',
    });
  }

  // Journey start milestone
  milestones.push({
    id: 'ms-journey-start',
    kind: 'journey_start',
    dateLabel: 'Out 2026',
    title: 'Início do Acompanhamento Clínico',
    subtitle: `Vínculo terapêutico ativado, anamnese inicial concluída e contrato LGPD estabelecido com ${params.patientName}.`,
    badgeLabel: 'Início da Jornada',
  });

  return milestones;
}

