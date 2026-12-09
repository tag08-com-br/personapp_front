import React from 'react';
import { ArrowRight, ClipboardList, Sparkles } from 'lucide-react';
import type { AnamnesisRequest } from '@/src/entities';

export function PriorityAnamnesisCard({
  requests,
  onStartRequest,
}: {
  requests: AnamnesisRequest[];
  onStartRequest: (req: AnamnesisRequest) => void;
}) {
  if (requests.length === 0) return null;

  return (
    <section aria-label="Missões prioritárias do especialista" className="space-y-3">
      {requests.map((req) => (
        <div
          key={req.id}
          className="bg-[#141519] text-white rounded-3xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 border border-[#141519]"
        >
          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-2xl bg-[#DCD2FF] text-[#141519] flex items-center justify-center shrink-0">
              <ClipboardList className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#B8F57B] font-medium">
                <span>Missão Prioritária</span>
                <span aria-hidden="true">·</span>
                <span>Solicitada por {req.professionalName}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">+{req.xpReward} XP</span>
              </div>
              <h3 className="font-display font-bold text-lg text-white">{req.title}</h3>
              <p className="text-xs sm:text-sm text-white/75">{req.subtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-3 self-end md:self-center shrink-0">
            <span className="text-xs font-mono text-white/70 tabular-nums hidden sm:inline">
              {req.questions.length} perguntas
            </span>
            <button
              type="button"
              onClick={() => onStartRequest(req)}
              className="px-5 py-2.5 rounded-full bg-[#B8F57B] text-[#141519] text-xs font-semibold hover:bg-[#D6F9A7] transition-colors inline-flex items-center gap-2 whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Responder agora</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      ))}
    </section>
  );
}
