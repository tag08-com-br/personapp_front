import type {
  ConfidentialDiaryNote,
  SosSupportSignal,
  TrustedEmergencyContact,
} from '../../packages/core/src/types';

export const SEED_DIARY_NOTES: ConfidentialDiaryNote[] = [
  {
    id: 'diary-1',
    patientId: 'pat-ana',
    content:
      'Pensamentos antes da reunião das 10h\nHoje acordei com o coração um pouco mais acelerado antes da apresentação, mas fiz 4 minutos de respiração lenta e consegui organizar minhas ideias sem me cobrar perfeição.\nQuero lembrar na sessão como pausar cedo mudou meu dia.',
    mood: 'calmo',
    createdAtIso: '2026-12-05T08:45:00.000Z',
    updatedAtLabel: 'Hoje, 08:45',
    timeBucket: 'hoje',
    sharedWithProfessionalIds: ['pro-camila'],
  },
  {
    id: 'diary-2',
    patientId: 'pat-ana',
    content:
      'Coisas boas que notei hoje\nCaminhei 20 minutos sem olhar o celular no almoço e me senti presente. Esse espaço é só meu para lembrar das pequenas vitórias sem pressão.',
    mood: 'feliz',
    createdAtIso: '2026-12-05T13:10:00.000Z',
    updatedAtLabel: 'Hoje, 13:10',
    timeBucket: 'hoje',
    sharedWithProfessionalIds: [],
  },
  {
    id: 'diary-3',
    patientId: 'pat-ana',
    content:
      'Noite em claro depois do café tarde\nTomei café expresso às 17h30 e percebi a mente mais agitada na hora de deitar. Preciso retomar meu limite de cafeína até as 14h.',
    mood: 'cansado',
    createdAtIso: '2026-12-02T22:20:00.000Z',
    updatedAtLabel: '02 Dez, 22:20',
    timeBucket: 'ultimos_7_dias',
    sharedWithProfessionalIds: [],
  },
  {
    id: 'diary-4',
    patientId: 'pat-ana',
    content:
      'Lista de pequenos limites saudáveis\n1. Fechar o notebook às 19h.\n2. Não responder mensagens de trabalho na cama.\n3. Pedir ajuda antes de acumular prazos.',
    mood: 'calmo',
    createdAtIso: '2026-11-24T19:05:00.000Z',
    updatedAtLabel: '24 Nov',
    timeBucket: 'anteriores',
    sharedWithProfessionalIds: [],
  },
];

export const SEED_TRUSTED_CONTACTS: TrustedEmergencyContact[] = [
  {
    id: 'contact-1',
    name: 'Mariana Clara',
    relation: 'Irmã · Contato de confiança',
    phoneLabel: '(11) 99842-3104',
  },
  {
    id: 'contact-2',
    name: 'Lucas Ferreira',
    relation: 'Amigo próximo',
    phoneLabel: '(11) 98711-0452',
  },
];

export const SEED_SOS_SIGNALS: SosSupportSignal[] = [];
