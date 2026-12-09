import React from 'react';
import { RotateCw } from 'lucide-react';
import { triggerSubtleHaptic } from '../services/mediaCaptureService';

export function FlippableActivityCard({
  title,
  prompt,
  backTitle,
  backGuidance,
  flipped,
  onFlip,
  reflectionNote,
  onChangeReflection,
}: {
  title: string;
  prompt: string;
  backTitle?: string;
  backGuidance?: string;
  flipped: boolean;
  onFlip: (nextFlipped: boolean) => void;
  reflectionNote: string;
  onChangeReflection: (val: string) => void;
}) {
  const handleToggleFlip = () => {
    triggerSubtleHaptic('flip');
    onFlip(!flipped);
  };

  return (
    <div className="space-y-4">
      <div className="relative" style={{ perspective: '1000px' }}>
        <div
          className="relative transition-transform duration-500 ease-out"
          style={{
            transformStyle: 'preserve-3d',
            transform: flipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
            minHeight: '220px',
          }}
        >
          {/* Front Face */}
          <div
            className={`rounded-3xl border border-[#141519]/10 bg-[#EFECFF] p-6 flex flex-col justify-between gap-4 ${
              flipped ? 'pointer-events-none' : ''
            }`}
            style={{
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
              minHeight: '220px',
            }}
          >
            <div className="space-y-2">
              <p className="text-xs font-medium text-[#2D205F]">Carta Interativa · Frente</p>
              <h3 className="font-display font-bold text-xl text-[#141519]">{title}</h3>
              <p className="text-sm text-[#141519]/85 leading-relaxed">{prompt}</p>
            </div>

            <div className="flex items-center justify-between gap-3 pt-2">
              <span className="text-xs text-[#2D205F]/80">
                Toque para descobrir uma perspectiva de apoio
              </span>
              <button
                type="button"
                onClick={handleToggleFlip}
                aria-pressed={flipped}
                className="px-4 py-2.5 rounded-full bg-[#141519] text-white text-xs font-medium inline-flex items-center gap-2 hover:bg-[#2a2c34] transition-colors shrink-0 min-h-[44px]"
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span>Virar carta</span>
              </button>
            </div>
          </div>

          {/* Back Face */}
          <div
            className={`absolute inset-0 rounded-3xl border border-[#141519]/15 bg-[#141519] text-white p-6 flex flex-col justify-between gap-4 ${
              !flipped ? 'pointer-events-none' : ''
            }`}
            style={{
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
              transform: 'rotateY(180deg)',
              minHeight: '220px',
            }}
          >
            <div className="space-y-2">
              <p className="text-xs font-medium text-[#B8F57B]">
                {backTitle || 'Orientação Terapêutica'}
              </p>
              <p className="font-display font-semibold text-base sm:text-lg leading-relaxed text-white">
                {backGuidance ||
                  'Observe essa situação com gentileza: o que você diria a alguém que ama se estivesse no seu lugar?'}
              </p>
            </div>

            <div className="flex items-center justify-between gap-3 pt-2">
              <span className="text-xs text-white/70">Carta virada · Passo acolhido</span>
              <button
                type="button"
                onClick={handleToggleFlip}
                className="px-4 py-2 rounded-full bg-white text-[#141519] text-xs font-medium inline-flex items-center gap-1.5 hover:bg-[#B8F57B] transition-colors shrink-0 min-h-[40px]"
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span>Ver frente</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div>
        <label
          htmlFor={`card-note-${title}`}
          className="block text-xs font-medium text-[#141519] mb-1.5"
        >
          Palavra-chave ou nota rápida (opcional)
        </label>
        <input
          id={`card-note-${title}`}
          type="text"
          value={reflectionNote}
          onChange={(e) => onChangeReflection(e.target.value)}
          placeholder="Ex: Respirei antes de responder e a tensão baixou..."
          className="w-full px-4 py-3 rounded-2xl border border-[#E6E8EF] bg-[#F7F7FA] text-sm text-[#141519] focus:outline-none focus:bg-white focus:border-[#141519]"
        />
      </div>
    </div>
  );
}
