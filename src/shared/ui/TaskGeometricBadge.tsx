import React from 'react';
import type { PastelTone } from '@/src/entities';

export function TaskGeometricBadge({ tone }: { tone: PastelTone }) {
  const accent =
    tone === 'lime'
      ? '#8CE046'
      : tone === 'lavender'
        ? '#A894F9'
        : tone === 'peach'
          ? '#F6B15C'
          : tone === 'sky'
            ? '#7BC0F9'
            : '#F289B4';

  return (
    <svg width="56" height="56" viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <circle cx="32" cy="32" r="28" fill={accent} fillOpacity="0.45" />
      <circle cx="32" cy="32" r="19" stroke="#141519" strokeWidth="2.4" fill={accent} />
      <circle cx="32" cy="32" r="7" stroke="#141519" strokeWidth="2.4" fill="#FFFFFF" />
    </svg>
  );
}
