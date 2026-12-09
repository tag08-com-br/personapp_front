import React from 'react';
import { Award, CloudOff, RefreshCw, Sparkles } from 'lucide-react';
import type { ActivityInsightVaultItem, OfflineActivityQueueItem } from '@/src/entities';
import type { NonPunitiveProgress } from '@/packages/core/src/index';
import { MinimalAudioPlayer } from './MinimalAudioPlayer';

export function AchievementsVaultSection({
  vaultItems,
  weeklyProgress,
  pendingOfflineItems,
  onSyncOffline,
}: {
  vaultItems: ActivityInsightVaultItem[];
  weeklyProgress: NonPunitiveProgress;
  pendingOfflineItems: OfflineActivityQueueItem[];
  onSyncOffline: () => void;
}) {
  return (
    <section
      aria-label="Cofre de Conquistas e Insights"
      className="bg-white rounded-3xl border border-[#E6E8EF] p-5 sm:p-6 space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs text-[#646874]">Progresso Sem Punição · Seu ritmo importa</p>
          <h2 className="font-display font-bold text-lg text-[#141519] flex items-center gap-2">
            <Award className="w-5 h-5" />
            <span>Cofre de Conquistas & Insights</span>
          </h2>
        </div>

        <div className="text-left sm:text-right">
          <p className="text-xs font-semibold text-[#1E4610] tabular-nums">
            {weeklyProgress.encouragementMessage}
          </p>
          <p className="text-[11px] text-[#646874]">{weeklyProgress.resumptionNote}</p>
        </div>
      </div>

      {/* Offline Queue Banner if pending */}
      {pendingOfflineItems.length > 0 && (
        <div className="rounded-2xl bg-[#FFF2E2] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <CloudOff className="w-4 h-4 text-[#5A320A] shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-semibold text-[#141519] tabular-nums">
                {pendingOfflineItems.length} atividade(s) salva(s) offline aguardando sincronização
              </p>
              <p className="text-[11px] text-[#5A320A]">
                {pendingOfflineItems.map((q) => q.taskTitle).join(' · ')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onSyncOffline}
            className="px-4 py-2 rounded-full bg-[#141519] text-white text-xs font-medium inline-flex items-center gap-1.5 shrink-0 hover:bg-[#2a2c34]"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Sincronizar agora</span>
          </button>
        </div>
      )}

      {/* Weekly consistency visual bar */}
      <div className="rounded-2xl bg-[#EAFAD8] p-4 space-y-2">
        <div className="flex items-center justify-between text-xs font-medium text-[#141519]">
          <span>Dias ativos esta semana (sem zerar pontos por pausas)</span>
          <span className="font-mono font-bold tabular-nums">
            {weeklyProgress.completedDaysThisWeek} de {weeklyProgress.weeklyGoalDays} dias
          </span>
        </div>
        <div className="h-2.5 rounded-full bg-white/80 overflow-hidden">
          <div
            className="h-full rounded-full bg-[#141519] transition-all duration-300"
            style={{ width: `${weeklyProgress.percentage}%` }}
          />
        </div>
      </div>

      {/* Vault Insights List */}
      {vaultItems.length === 0 ? (
        <p className="text-xs text-[#646874]">
          Conclua um card terapêutico para guardar aqui seus aprendizados e reflexões.
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {vaultItems.slice(0, 4).map((item) => {
            const firstAudio = item.responses.find((r) => r.audio)?.audio;
            const firstPhoto = item.responses.find((r) => r.photo)?.photo;
            return (
              <article
                key={item.id}
                className="rounded-2xl bg-[#F7F7FA] p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2 text-xs text-[#646874]">
                  <span className="font-medium text-[#141519] truncate">{item.taskTitle}</span>
                  <span className="tabular-nums shrink-0">{item.completedAtLabel}</span>
                </div>

                <div className="flex items-start gap-2">
                  <Sparkles className="w-4 h-4 text-[#8E77F5] shrink-0 mt-0.5" />
                  <p className="font-display font-bold text-sm text-[#141519]">
                    {item.headlineInsight}
                  </p>
                </div>

                <ul className="space-y-1 text-xs text-[#646874]">
                  {item.highlights.map((hl, idx) => (
                    <li key={idx}>· {hl}</li>
                  ))}
                </ul>

                {firstAudio && <MinimalAudioPlayer audio={firstAudio} compact />}

                {firstPhoto && (
                  <div className="rounded-xl overflow-hidden bg-white">
                    <img
                      src={firstPhoto.dataUrl}
                      alt={firstPhoto.caption || firstPhoto.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-28 object-cover"
                    />
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
