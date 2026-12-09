import React from 'react';
import type { MoodKey } from '@/src/entities';
import { MoodMascot } from '@/src/shared/ui';
import { triggerSubtleHaptic } from '../services/mediaCaptureService';

function getSliderMoodMeta(value: number): { mood: MoodKey; label: string; bg: string } {
  if (value <= 3) {
    return { mood: 'calmo', label: 'Leve e tranquilo', bg: 'bg-[#EAFAD8]' };
  }
  if (value <= 6) {
    return { mood: 'cansado', label: 'Ritmo moderado', bg: 'bg-[#FFF2E2]' };
  }
  if (value <= 8) {
    return { mood: 'ansioso', label: 'Atenção elevada', bg: 'bg-[#EFECFF]' };
  }
  return { mood: 'irritado', label: 'Alta ativação', bg: 'bg-[#FDEBF2]' };
}

export function EmotionalSlider({
  prompt,
  value,
  onChange,
  minLabel = '1 · Bem leve',
  maxLabel = '10 · Muito intenso',
}: {
  prompt: string;
  value: number;
  onChange: (val: number) => void;
  minLabel?: string;
  maxLabel?: string;
}) {
  const meta = getSliderMoodMeta(value);

  const handleSelect = (nextVal: number) => {
    triggerSubtleHaptic('step');
    onChange(nextVal);
  };

  return (
    <div className="space-y-5">
      <div className={`rounded-3xl p-5 border border-[#141519]/10 ${meta.bg} flex items-center justify-between gap-4`}>
        <div className="space-y-1">
          <p className="text-xs font-medium text-[#646874]">Termômetro Emocional</p>
          <p className="font-display font-bold text-lg text-[#141519]">{prompt}</p>
          <p className="text-xs font-medium text-[#141519]/80">
            Intensidade atual: <strong className="font-mono tabular-nums">{value}/10</strong> · {meta.label}
          </p>
        </div>
        <div className="shrink-0 flex flex-col items-center">
          <MoodMascot mood={meta.mood} size={52} />
        </div>
      </div>

      <div className="space-y-3">
        <input
          type="range"
          min={1}
          max={10}
          step={1}
          aria-label={prompt}
          value={value}
          onChange={(e) => handleSelect(Number(e.target.value))}
          className="w-full accent-[#141519] cursor-pointer h-2.5"
        />

        <div className="grid grid-cols-10 gap-1.5">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => {
            const active = num === value;
            return (
              <button
                key={num}
                type="button"
                onClick={() => handleSelect(num)}
                aria-label={`Intensidade ${num} de 10`}
                aria-pressed={active}
                className={`h-11 rounded-xl font-mono text-xs font-semibold tabular-nums transition-colors ${
                  active
                    ? 'bg-[#141519] text-white'
                    : 'bg-[#F7F7FA] text-[#141519] border border-[#E6E8EF] hover:border-[#141519]/40'
                }`}
              >
                {num}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between text-xs text-[#646874]">
          <span>{minLabel}</span>
          <span>{maxLabel}</span>
        </div>
      </div>
    </div>
  );
}
