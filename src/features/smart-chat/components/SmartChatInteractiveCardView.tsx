import React from 'react';
import {
  CalendarCheck,
  CheckCircle2,
  FileSignature,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import type { SmartChatInteractiveCard, UserRole } from '@/src/entities';

interface SmartChatInteractiveCardViewProps {
  card: SmartChatInteractiveCard;
  viewerRole: UserRole;
  onAction?: () => void;
}

export function SmartChatInteractiveCardView({
  card,
  viewerRole,
  onAction,
}: SmartChatInteractiveCardViewProps) {
  const isDone =
    card.status === 'concluida' ||
    card.status === 'confirmado' ||
    card.status === 'aceito';

  const iconByKind = () => {
    switch (card.kind) {
      case 'therapeutic_activity':
        return <Sparkles className="w-4 h-4 text-[#5B3FD6]" />;
      case 'scheduling_invite':
        return <CalendarCheck className="w-4 h-4 text-[#16A34A]" />;
      case 'consent_term':
        return <FileSignature className="w-4 h-4 text-[#141519]" />;
      case 'package_upgrade':
        return <TrendingUp className="w-4 h-4 text-[#5B3FD6]" />;
    }
  };

  const kindLabel = () => {
    switch (card.kind) {
      case 'therapeutic_activity':
        return 'Atividade Terapêutica';
      case 'scheduling_invite':
        return 'Convite de Agendamento';
      case 'consent_term':
        return 'Termo de Ciência';
      case 'package_upgrade':
        return 'Suporte Estendido';
    }
  };

  const statusText = () => {
    if (card.status === 'concluida') return 'Concluída';
    if (card.status === 'confirmado') return 'Horário confirmado';
    if (card.status === 'aceito') return 'Aceite registrado';
    return 'Aguardando ação';
  };

  return (
    <div
      data-testid={`chat-card-${card.kind}`}
      className="mt-2.5 rounded-2xl bg-white border border-[#E6E8EF] p-3.5 text-left space-y-2.5"
    >
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-[#F7F7FA] flex items-center justify-center shrink-0 mt-0.5">
            {iconByKind()}
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-[#646874]">
              {kindLabel()}
              {card.metaLabel ? ` · ${card.metaLabel}` : ''}
            </p>
            <p className="font-display font-bold text-sm text-[#141519] leading-snug mt-0.5">
              {card.title}
            </p>
          </div>
        </div>
        <span
          className={`text-[11px] font-semibold whitespace-nowrap shrink-0 ${
            isDone ? 'text-[#16A34A]' : 'text-[#5B3FD6]'
          }`}
        >
          {statusText()}
        </span>
      </div>

      <p className="text-xs text-[#4B4F5C] leading-relaxed">{card.subtitle}</p>

      {isDone ? (
        <div className="flex items-center gap-1.5 text-xs font-medium text-[#16A34A] pt-1">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span>{card.completedAtLabel || statusText()}</span>
        </div>
      ) : viewerRole === 'paciente' && card.actionLabel ? (
        <button
          type="button"
          onClick={onAction}
          className="w-full py-2 px-3.5 rounded-full bg-[#141519] text-white text-xs font-semibold hover:bg-[#2a2c34] transition-colors"
        >
          {card.actionLabel}
        </button>
      ) : (
        <p className="text-[11px] text-[#646874]">
          Disponível para interação do paciente no chat.
        </p>
      )}
    </div>
  );
}
