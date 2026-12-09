import type {
  MoodEntry,
  PatientNotification,
  PatientSummary,
} from "../../packages/core/src/types";

export const SEED_PATIENT: PatientSummary = {
  id: 'pat-ana',
  name: 'Ana Clara',
  age: 29,
  avatarUrl: '/src/assets/images/avatar_patient_ana_1796389610613.jpg',
  focusAreas: ['Ansiedade', 'Qualidade do Sono', 'Autocompaixão', 'Foco no Trabalho'],
  streakDays: 12,
  totalXp: 420,
  sleepAvgLabel: '7h 20min',
  stressLabel: 'Moderado',
  nextSessionLabel: 'Hoje, 14:00 · Dra. Camila',
};

export const SEED_ROSTER_PATIENTS: PatientSummary[] = [
  SEED_PATIENT,
  {
    id: 'pat-lucas',
    name: 'Lucas Almeida',
    age: 34,
    avatarUrl: '/src/assets/images/avatar_patient_lucas_1796389611736.jpg',
    focusAreas: ['Regulação de Estresse', 'Higiene do Sono', 'Limites no Trabalho'],
    streakDays: 6,
    totalXp: 210,
    sleepAvgLabel: '5h 45min',
    stressLabel: 'Elevado',
    nextSessionLabel: 'Hoje, 15:30 · Dra. Camila',
  },
  {
    id: 'pat-sofia',
    name: 'Sofia Mendes',
    age: 26,
    focusAreas: ['Autoconhecimento', 'Equilíbrio Emocional'],
    streakDays: 9,
    totalXp: 315,
    sleepAvgLabel: '7h 50min',
    stressLabel: 'Baixo',
    nextSessionLabel: 'Hoje, 17:00 · Consultório',
  },
];

export const SEED_MOOD_HISTORY: MoodEntry[] = [
  { id: 'm1', dateLabel: '28 Nov', dayNumber: 28, dayShort: 'Sáb', mood: 'calmo', sleepHours: 7.5, stressLevel: 4 },
  { id: 'm2', dateLabel: '29 Nov', dayNumber: 29, dayShort: 'Dom', mood: 'feliz', sleepHours: 8.1, stressLevel: 3 },
  { id: 'm3', dateLabel: '30 Nov', dayNumber: 30, dayShort: 'Seg', mood: 'ansioso', sleepHours: 6.4, stressLevel: 7 },
  { id: 'm4', dateLabel: '01 Dez', dayNumber: 1, dayShort: 'Ter', mood: 'cansado', sleepHours: 6.8, stressLevel: 6 },
  { id: 'm5', dateLabel: '02 Dez', dayNumber: 2, dayShort: 'Qua', mood: 'calmo', sleepHours: 7.2, stressLevel: 4 },
  { id: 'm6', dateLabel: '03 Dez', dayNumber: 3, dayShort: 'Qui', mood: 'feliz', sleepHours: 7.4, stressLevel: 3 },
  { id: 'm7', dateLabel: '04 Dez', dayNumber: 4, dayShort: 'Sex', mood: 'feliz', sleepHours: 7.3, stressLevel: 4 },
];

export const SEED_SECONDARY_MOODS: Record<string, MoodEntry[]> = {
  'pat-lucas': [
    { id: 'lm1', dateLabel: '28 Nov', dayNumber: 28, dayShort: 'Sáb', mood: 'cansado', sleepHours: 6.5, stressLevel: 5 },
    { id: 'lm2', dateLabel: '29 Nov', dayNumber: 29, dayShort: 'Dom', mood: 'calmo', sleepHours: 6.8, stressLevel: 4 },
    { id: 'lm3', dateLabel: '30 Nov', dayNumber: 30, dayShort: 'Seg', mood: 'ansioso', sleepHours: 5.9, stressLevel: 7 },
    { id: 'lm4', dateLabel: '01 Dez', dayNumber: 1, dayShort: 'Ter', mood: 'irritado', sleepHours: 6.0, stressLevel: 7 },
    { id: 'lm5', dateLabel: '02 Dez', dayNumber: 2, dayShort: 'Qua', mood: 'ansioso', sleepHours: 6.1, stressLevel: 8 },
    { id: 'lm6', dateLabel: '03 Dez', dayNumber: 3, dayShort: 'Qui', mood: 'cansado', sleepHours: 5.7, stressLevel: 8 },
    { id: 'lm7', dateLabel: '04 Dez', dayNumber: 4, dayShort: 'Sex', mood: 'cansado', sleepHours: 5.8, stressLevel: 7 },
  ],
  'pat-sofia': [
    { id: 'sm1', dateLabel: '28 Nov', dayNumber: 28, dayShort: 'Sáb', mood: 'feliz', sleepHours: 8.0, stressLevel: 2 },
    { id: 'sm2', dateLabel: '29 Nov', dayNumber: 29, dayShort: 'Dom', mood: 'feliz', sleepHours: 8.2, stressLevel: 2 },
    { id: 'sm3', dateLabel: '30 Nov', dayNumber: 30, dayShort: 'Seg', mood: 'calmo', sleepHours: 7.6, stressLevel: 3 },
    { id: 'sm4', dateLabel: '01 Dez', dayNumber: 1, dayShort: 'Ter', mood: 'calmo', sleepHours: 7.5, stressLevel: 4 },
    { id: 'sm5', dateLabel: '02 Dez', dayNumber: 2, dayShort: 'Qua', mood: 'feliz', sleepHours: 7.9, stressLevel: 3 },
    { id: 'sm6', dateLabel: '03 Dez', dayNumber: 3, dayShort: 'Qui', mood: 'calmo', sleepHours: 7.8, stressLevel: 3 },
    { id: 'sm7', dateLabel: '04 Dez', dayNumber: 4, dayShort: 'Sex', mood: 'feliz', sleepHours: 8.0, stressLevel: 2 },
  ],
};

export const SEED_PATIENT_NOTIFICATIONS: PatientNotification[] = [
  {
    id: 'notif-1',
    title: 'Nova etapa de anamnese',
    message: 'Dra. Camila Mendes enviou uma nova etapa de anamnese para você',
    timeLabel: 'Hoje, 10:15',
    read: false,
    kind: 'anamnesis_request',
    relatedRequestId: 'req-anam-1',
  },
];
