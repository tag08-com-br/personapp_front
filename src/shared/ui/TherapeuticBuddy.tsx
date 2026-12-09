import React from 'react';

export function TherapeuticBuddy({
  size = 86,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg width={size} height={size} viewBox="0 0 110 110" fill="none" aria-hidden="true" className={className}>
      <path d="M25 56C15 54 11 45 14 39" stroke="#141519" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M85 58C94 60 98 52 94 46" stroke="#141519" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M44 82V97M66 82V97" stroke="#141519" strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="41" cy="40" r="18" fill="#B5B0FA" />
      <circle cx="69" cy="40" r="18" fill="#B5B0FA" />
      <circle cx="41" cy="66" r="18" fill="#B5B0FA" />
      <circle cx="69" cy="66" r="18" fill="#B5B0FA" />
      <rect x="34" y="34" width="42" height="38" rx="14" fill="#B5B0FA" />
      <path d="M43 49C44.5 46.5 47.5 46.5 49 49" stroke="#141519" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M61 49C62.5 46.5 65.5 46.5 67 49" stroke="#141519" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M46 57C50 62 60 62 64 57" stroke="#141519" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}
