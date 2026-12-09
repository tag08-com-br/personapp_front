import React from 'react';
import type { MoodKey } from '@/src/entities';

export function MoodMascot({
  mood,
  size = 40,
  className = '',
}: {
  mood: MoodKey;
  size?: number;
  className?: string;
}) {
  const stroke = '#141519';
  switch (mood) {
    case 'feliz':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true" className={className}>
          <circle cx="24" cy="24" r="21" fill="#B8F57B" />
          <path d="M15 20C15.8 18.2 17.5 18.2 18.3 20" stroke={stroke} strokeWidth="2.5" strokeLinecap="round" />
          <path d="M29.7 20C30.5 18.2 32.2 18.2 33 20" stroke={stroke} strokeWidth="2.5" strokeLinecap="round" />
          <path d="M15 27.5C17.2 32 30.8 32 33 27.5" stroke={stroke} strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      );
    case 'calmo':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true" className={className}>
          <rect x="4" y="4" width="40" height="40" rx="16" fill="#C7B8FF" />
          <path d="M14.5 21.5C16.2 23 18.3 23 20 21.5" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M28 21.5C29.7 23 31.8 23 33.5 21.5" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M19 29.5C21 31.2 27 31.2 29 29.5" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'ansioso':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true" className={className}>
          <path d="M26 3L11 25H23L19 45L37 22H25L26 3Z" fill="#FCE27A" stroke="#FCE27A" strokeWidth="2" strokeLinejoin="round" />
          <circle cx="20.5" cy="21" r="1.9" fill={stroke} />
          <circle cx="27.5" cy="21" r="1.9" fill={stroke} />
          <path d="M19.5 27.5C21.2 26 22.8 26 24 27.5C25.2 29 26.8 29 28.5 27.5" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'cansado':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true" className={className}>
          <path d="M24 5C14 14 7 22 7 30C7 39 14.6 44 24 44C33.4 44 41 39 41 30C41 22 34 14 24 5Z" fill="#B5DCFF" />
          <path d="M15.5 26.5L19.5 28" stroke={stroke} strokeWidth="2.3" strokeLinecap="round" />
          <path d="M32.5 26.5L28.5 28" stroke={stroke} strokeWidth="2.3" strokeLinecap="round" />
          <ellipse cx="24" cy="34.5" rx="3.2" ry="2.2" fill={stroke} />
        </svg>
      );
    case 'irritado':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true" className={className}>
          <rect x="5" y="6" width="38" height="36" rx="10" transform="rotate(-4 24 24)" fill="#FFB37B" />
          <path d="M14 18.5L20 21" stroke={stroke} strokeWidth="2.6" strokeLinecap="round" />
          <path d="M34 18.5L28 21" stroke={stroke} strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="17.5" cy="23.5" r="2" fill={stroke} />
          <circle cx="30.5" cy="23.5" r="2" fill={stroke} />
          <path d="M17.5 32.5C20 29.8 28 29.8 30.5 32.5" stroke={stroke} strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'triste':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true" className={className}>
          <path d="M6 34C6 19.6 14 9 24 9C34 9 42 19.6 42 34C42 38.4 38.4 41 34 41H14C9.6 41 6 38.4 6 34Z" fill="#FBB6D0" />
          <circle cx="18" cy="24" r="2.1" fill={stroke} />
          <circle cx="30" cy="24" r="2.1" fill={stroke} />
          <path d="M18 33C20.5 30 27.5 30 30 33" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
  }
}
