export const PALETTE = {
  canvas: '#F7F7FA',
  surface: '#FFFFFF',
  ink: '#141519',
  inkMuted: '#646874',
  hairline: '#E6E8EF',
  lime: '#B8F57B',
  limeCard: '#D6F9A7',
  limeSoft: '#EAFAD8',
  lavender: '#C7B8FF',
  lavenderCard: '#DCD2FF',
  lavenderSoft: '#EFECFF',
  peach: '#FFD29D',
  peachCard: '#FFE0B8',
  peachSoft: '#FFF2E2',
  sky: '#B5DCFF',
  skyCard: '#CBE7FF',
  skySoft: '#ECF6FF',
  rose: '#FBB6D0',
  roseCard: '#FDD0E2',
  roseSoft: '#FDEBF2',
  butter: '#FCE27A',
} as const;

export type PastelToneToken = 'lime' | 'lavender' | 'peach' | 'sky' | 'rose';
export type MoodTokenKey = 'feliz' | 'calmo' | 'ansioso' | 'cansado' | 'irritado' | 'triste';

export const TONE_SURFACES: Record<
  PastelToneToken,
  { cardBg: string; softBg: string; accentText: string }
> = {
  lime: { cardBg: 'bg-[#D6F9A7]', softBg: 'bg-[#EEFCE0]', accentText: 'text-[#1E4610]' },
  lavender: { cardBg: 'bg-[#DCD2FF]', softBg: 'bg-[#F2EEFF]', accentText: 'text-[#2D205F]' },
  peach: { cardBg: 'bg-[#FFE0B8]', softBg: 'bg-[#FFF3E3]', accentText: 'text-[#5A320A]' },
  sky: { cardBg: 'bg-[#CBE7FF]', softBg: 'bg-[#ECF6FF]', accentText: 'text-[#123D66]' },
  rose: { cardBg: 'bg-[#FDD0E2]', softBg: 'bg-[#FEF0F6]', accentText: 'text-[#611B3B]' },
};

export const MOOD_META: Record<
  MoodTokenKey,
  { label: string; bg: string; softBg: string; shape: string }
> = {
  feliz: { label: 'Feliz', bg: '#B8F57B', softBg: '#EAFAD8', shape: 'circle' },
  calmo: { label: 'Calmo', bg: '#C7B8FF', softBg: '#EFECFF', shape: 'swirl' },
  ansioso: { label: 'Ansioso', bg: '#FCE27A', softBg: '#FFF8D6', shape: 'bolt' },
  cansado: { label: 'Cansado', bg: '#B5DCFF', softBg: '#E8F4FF', shape: 'drop' },
  irritado: { label: 'Irritado', bg: '#FFB37B', softBg: '#FFEDE0', shape: 'square' },
  triste: { label: 'Triste', bg: '#FBB6D0', softBg: '#FDEBF2', shape: 'arch' },
};
