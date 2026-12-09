import type {
  AnamnesisQuestion,
  AnamnesisRequest,
  AnamnesisSubmission,
  AnamnesisTemplate,
} from "../../packages/core/src/types";

export const BASE_ANAMNESIS_QUESTIONS: AnamnesisQuestion[] = [
  {
    id: 'base-q1',
    prompt: 'O que mais motiva você a iniciar ou continuar seu acompanhamento agora?',
    helperText: 'Escolha todas as áreas que fazem sentido neste momento.',
    type: 'multi_choice',
    required: true,
    options: [
      'Reduzir ansiedade e sobrecarga',
      'Melhorar qualidade do sono',
      'Autoconhecimento e limites saudáveis',
      'Equilíbrio no trabalho ou estudos',
      'Lidar com mudanças recentes',
    ],
  },
  {
    id: 'base-q2',
    prompt: 'Como você avalia sua qualidade de sono na última semana?',
    type: 'single_choice',
    required: true,
    options: [
      'Reparador — acordo com disposição',
      'Irregular — acordo algumas vezes à noite',
      'Leve ou insuficiente — sinto cansaço ao acordar',
      'Tenho dificuldade frequente para adormecer',
    ],
  },
  {
    id: 'base-q3',
    prompt: 'De 1 a 10, qual tem sido seu nível médio de energia emocional nos últimos dias?',
    type: 'scale',
    required: true,
    minLabel: '1 · Muito esgotado(a)',
    maxLabel: '10 · Muito equilibrado(a)',
  },
  {
    id: 'base-q4',
    prompt: 'Você já realizou acompanhamento psicológico ou psiquiátrico anteriormente?',
    type: 'boolean',
    required: true,
  },
  {
    id: 'base-q5',
    prompt: 'Existe alguma rotina, contexto ou preferência que gostaria que seu especialista soubesse logo no início?',
    helperText: 'Opcional — compartilhado apenas com profissionais que você autorizar.',
    type: 'text',
    required: false,
  },
];

export const ANAMNESIS_TEMPLATES: AnamnesisTemplate[] = [
  {
    id: 'tpl-sleep',
    title: 'Rastreio de Sono e Ciclo Circadiano',
    subtitle: 'Investigação de rotina noturna e latência do sono',
    questions: [
      {
        id: 'tpl-s1',
        prompt: 'Em média, quanto tempo você leva para adormecer após se deitar?',
        type: 'single_choice',
        required: true,
        options: ['Menos de 20 min', 'Entre 20 e 45 min', 'Mais de 45 min'],
      },
      {
        id: 'tpl-s2',
        prompt: 'Costuma consumir cafeína ou usar telas após as 18h?',
        type: 'boolean',
        required: true,
      },
      {
        id: 'tpl-s3',
        prompt: 'De 1 a 10, quanto a falta de descanso impactou seu foco hoje?',
        type: 'scale',
        required: true,
        minLabel: '1 · Nenhum impacto',
        maxLabel: '10 · Impacto intenso',
      },
    ],
  },
  {
    id: 'tpl-anxiety',
    title: 'Mapeamento de Gatilhos de Ansiedade',
    subtitle: 'Contextos, sinais físicos e estratégias de regulação',
    questions: [
      {
        id: 'tpl-a1',
        prompt: 'Quais sinais físicos você percebe com mais frequência em momentos de tensão?',
        type: 'multi_choice',
        required: true,
        options: [
          'Aceleração cardíaca',
          'Tensão muscular / ombros',
          'Falta de ar ou aperto no peito',
          'Pensamentos acelerados',
        ],
      },
      {
        id: 'tpl-a2',
        prompt: 'Qual situação recente exigiu mais de você emocionalmente?',
        type: 'text',
        required: true,
      },
    ],
  },
  {
    id: 'tpl-meds',
    title: 'Acompanhamento de Rotina e Bem-Estar Físico',
    subtitle: 'Adaptação clínica e efeitos percebidos na semana',
    questions: [
      {
        id: 'tpl-m1',
        prompt: 'Conseguiu manter os horários combinados para suas pausas e prescrições?',
        type: 'boolean',
        required: true,
      },
      {
        id: 'tpl-m2',
        prompt: 'Descreva brevemente qualquer sintoma físico ou mudança de apetite/disposição.',
        type: 'text',
        required: false,
      },
    ],
  },
];

export const SEED_ANAMNESIS_HISTORY: AnamnesisSubmission[] = [
  {
    id: 'anam-base-v1',
    patientId: 'pat-ana',
    kind: 'base',
    title: 'Anamnese Inicial',
    version: 1,
    completedAtLabel: '14/10/2026',
    answers: [
      {
        questionId: 'base-q1',
        questionPrompt: 'O que mais motiva você a iniciar ou continuar seu acompanhamento agora?',
        value: ['Reduzir ansiedade e sobrecarga', 'Melhorar qualidade do sono'],
      },
      {
        questionId: 'base-q2',
        questionPrompt: 'Como você avalia sua qualidade de sono na última semana?',
        value: 'Irregular — acordo algumas vezes à noite',
      },
      {
        questionId: 'base-q3',
        questionPrompt: 'De 1 a 10, qual tem sido seu nível médio de energia emocional nos últimos dias?',
        value: 6,
      },
      {
        questionId: 'base-q4',
        questionPrompt: 'Você já realizou acompanhamento psicológico ou psiquiátrico anteriormente?',
        value: true,
      },
      {
        questionId: 'base-q5',
        questionPrompt: 'Existe alguma rotina, contexto ou preferência que gostaria que seu especialista soubesse logo no início?',
        value: 'Trabalho em modelo híbrido e sinto picos de pressão às quintas e sextas.',
      },
    ],
  },
  {
    id: 'anam-lucas-v1',
    patientId: 'pat-lucas',
    kind: 'base',
    title: 'Anamnese Inicial',
    version: 1,
    completedAtLabel: '01/11/2026',
    answers: [
      {
        questionId: 'base-q1',
        questionPrompt: 'O que mais motiva você a iniciar ou continuar seu acompanhamento agora?',
        value: ['Equilíbrio no trabalho ou estudos', 'Melhorar qualidade do sono'],
      },
      {
        questionId: 'base-q3',
        questionPrompt: 'De 1 a 10, qual tem sido seu nível médio de energia emocional nos últimos dias?',
        value: 4,
      },
    ],
  },
];

export const SEED_ANAMNESIS_REQUESTS: AnamnesisRequest[] = [
  {
    id: 'req-anam-1',
    patientId: 'pat-ana',
    professionalId: 'pro-camila',
    professionalName: 'Dra. Camila Mendes',
    professionalRole: 'Psicólogo(a)',
    title: 'Mapeamento de Rotina Noturna',
    subtitle: 'Etapa solicitada para calibrar nossa sessão de hoje às 14h',
    createdAtLabel: 'Hoje, 10:15',
    dueLabel: 'Prioritária · Pré-sessão',
    xpReward: 60,
    status: 'pendente',
    questions: ANAMNESIS_TEMPLATES[0].questions,
  },
];
