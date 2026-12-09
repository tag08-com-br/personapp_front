import { TONE_SURFACES, MOOD_META } from '@/packages/ui-tokens/src/index';
import type { PastelTone } from '@/src/entities';

export { Avatar } from './Avatar';
export { ChunkLoadingFallback } from './ChunkLoadingFallback';
export { FeedbackBanner } from './FeedbackBanner';
export { MoodMascot } from './MoodMascot';
export { ProgressRing } from './ProgressRing';
export { TaskGeometricBadge } from './TaskGeometricBadge';
export { TherapeuticBuddy } from './TherapeuticBuddy';
export { MOOD_META };

export function getToneSurface(tone: PastelTone) {
  return TONE_SURFACES[tone];
}
