import React, { useMemo } from 'react';
import {
  BookMarked,
  Clock,
  EyeOff,
  Plus,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import type { NextSessionNotebookItem, SmartChatThread } from '@/src/entities';
import { calculateHiddenChatTimeImpact } from '@/packages/core/src/index';
import { formatCurrencyBRL } from '@/packages/utils/src/index';
import { LiveChatReadingTimer } from './LiveChatReadingTimer';

interface HiddenTimeMonitorPanelProps {
  thread: SmartChatThread;
  notebookItems: NextSessionNotebookItem[];
  onLogExtraMinutes: (minutes: number) => void;
  onSuggestUpgrade: () => void;
  onConvertMessageToTask: () => void;
  embedded?: boolean;
}

export const HiddenTimeMonitorPanel = React.memo(function HiddenTimeMonitorPanel({
  thread,
  notebookItems,
  onLogExtraMinutes,
  onSuggestUpgrade,
  onConvertMessageToTask,
  embedded = false,
}: HiddenTimeMonitorPanelProps) {
  const impact = useMemo(
    () =>
      calculateHiddenChatTimeImpact({
        consumedMinutes: thread.monthlyConsumedMinutes,
        sessionDurationMinutes: thread.standardSessionMinutes,
        sessionPrice: thread.sessionPrice,
      }),
    [thread.monthlyConsumedMinutes, thread.standardSessionMinutes, thread.sessionPrice],
  );

  const progressPct = Math.min(100, Math.round((impact.consumedMinutes / 60) * 100));
  const tierColor =
    impact.consumptionTier === 'alto'
      ? 'text-[#DC2626]'
      : impact.consumptionTier === 'moderado'
        ? 'text-[#D97706]'
        : 'text-[#16A34A]';

  const barColor =
    impact.consumptionTier === 'alto'
      ? 'bg-[#DC2626]'
      : impact.consumptionTier === 'moderado'
        ? 'bg-[#D97706]'
        : 'bg-[#16A34A]';

  const surfaceClass = embedded
    ? 'bg-white p-4 space-y-4'
    : 'bg-white rounded-3xl border border-[#E6E8EF] p-5 space-y-4';

  return (
    <aside
      aria-label="Monitoramento oculto de tempo fora de sessão"
      data-testid="pro-hidden-time-panel"
      className={embedded ? 'divide-y divide-[#F0F1F6]' : 'space-y-4'}
    >
      {/* Monitoramento Oculto de Tempo */}
      <section className={surfaceClass}>
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#5B3FD6] whitespace-nowrap">
              <EyeOff className="w-3.5 h-3.5 shrink-0" />
              <span>Oculto ao paciente</span>
            </span>
            <span className={`text-[11px] font-bold whitespace-nowrap ${tierColor}`}>
              {impact.consumptionLabel}
            </span>
          </div>
          <h2 className="font-display font-bold text-sm text-[#141519]">
            Monitoramento Oculto de Tempo
          </h2>
        </div>

        <div className="rounded-2xl bg-[#F7F7FA] p-4 space-y-2.5">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-xs text-[#646874]">Acumulado no mês</span>
            <span
              data-testid="hidden-consumed-minutes"
              className="font-mono text-2xl font-bold tabular-nums text-[#141519] whitespace-nowrap shrink-0"
            >
              {impact.formattedDuration}
            </span>
          </div>

          <div className="h-2 rounded-full bg-white overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${barColor}`}
              style={{ width: `${Math.max(8, progressPct)}%` }}
            />
          </div>

          <p className="text-xs font-medium text-[#141519] leading-relaxed">
            {impact.summaryHeadline}
          </p>

          <div className="pt-2 border-t border-[#E6E8EF] flex items-center justify-between text-xs">
            <span className="text-[#646874]">Impacto hora/clínica estimado</span>
            <span className="font-mono font-bold tabular-nums text-[#141519]">
              {formatCurrencyBRL(impact.estimatedFinancialImpact)}
            </span>
          </div>

          <LiveChatReadingTimer threadId={thread.id} />
        </div>

        <button
          type="button"
          onClick={() => onLogExtraMinutes(2)}
          className="w-full py-2 px-3 rounded-full bg-[#F7F7FA] hover:bg-[#ECEEF4] text-xs font-medium text-[#141519] inline-flex items-center justify-center gap-1.5 transition-colors"
        >
          <Clock className="w-3.5 h-3.5" />
          <Plus className="w-3 h-3" />
          <span>Registrar +2 min de leitura clínica</span>
        </button>

        <div className="pt-3 border-t border-[#F0F1F6] space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[#646874]">
            Ações Clínicas Rápidas
          </p>
          <button
            type="button"
            onClick={onSuggestUpgrade}
            className="w-full py-2.5 px-3.5 rounded-full bg-[#141519] text-white text-xs font-semibold hover:bg-[#2a2c34] transition-colors flex items-center justify-center gap-2 text-center"
          >
            <TrendingUp className="w-3.5 h-3.5 shrink-0" />
            <span>Sugerir Upgrade de Pacote com Suporte Estendido</span>
          </button>
          <button
            type="button"
            onClick={onConvertMessageToTask}
            className="w-full py-2.5 px-3.5 rounded-full bg-[#EFECFF] text-[#141519] text-xs font-semibold hover:bg-[#e4deff] transition-colors flex items-center justify-center gap-2 text-center"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#5B3FD6] shrink-0" />
            <span>Transformar Mensagem em Tarefa Terapêutica</span>
          </button>
        </div>
      </section>

      {/* Caderno da Próxima Sessão */}
      <section className={embedded ? 'bg-white p-4 space-y-3' : 'bg-white rounded-3xl border border-[#E6E8EF] p-5 space-y-3'}>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BookMarked className="w-4 h-4 text-[#5B3FD6]" />
            <h3 className="font-display font-bold text-xs text-[#141519]">
              Caderno da Próxima Sessão
            </h3>
          </div>
          <span className="font-mono text-[11px] text-[#646874] tabular-nums">
            {notebookItems.length}
          </span>
        </div>

        {notebookItems.length === 0 ? (
          <p className="text-xs text-[#646874]">
            Quando o paciente salvar uma reflexão longa para aprofundar na sessão, ela aparecerá aqui.
          </p>
        ) : (
          <div className="divide-y divide-[#F0F1F6] max-h-48 overflow-y-auto">
            {notebookItems.map((item) => (
              <div key={item.id} className="py-2.5 first:pt-0 last:pb-0 space-y-1">
                <p className="text-xs text-[#141519] line-clamp-3 leading-relaxed">
                  {item.excerpt}
                </p>
                <p className="text-[10px] font-mono text-[#646874]">
                  Salvo em {item.savedAtLabel}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </aside>
  );
});
