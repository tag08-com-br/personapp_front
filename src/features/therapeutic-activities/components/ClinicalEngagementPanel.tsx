import React from 'react';
import { Activity, Clock, Headphones, Image as ImageIcon, Lock, MessageSquare } from 'lucide-react';
import type { ActivityInsightVaultItem } from '@/src/entities';
import { computeProfessionalEngagementInsights } from '@/packages/core/src/index';
import { MinimalAudioPlayer } from './MinimalAudioPlayer';

export function ClinicalEngagementPanel({
  patientId,
  patientName,
  vaultItems,
  restricted = false,
  compactForSession = false,
}: {
  patientId: string;
  patientName: string;
  vaultItems: ActivityInsightVaultItem[];
  restricted?: boolean;
  compactForSession?: boolean;
}) {
  const insights = computeProfessionalEngagementInsights(vaultItems, patientId);

  if (restricted) {
    return (
      <section
        data-testid="privacy-restricted-engagement"
        className="bg-white rounded-3xl border border-[#E6E8EF] p-5 flex items-start gap-3"
      >
        <Lock className="w-4 h-4 text-[#646874] shrink-0 mt-0.5" />
        <div>
          <p className="text-xs font-semibold text-[#141519]">
            Conteúdo protegido pelo paciente (LGPD)
          </p>
          <p className="text-[11px] text-[#646874] mt-0.5">
            {patientName} restringiu a visualização de respostas das atividades gamificadas para este vínculo.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="Engajamento e Material para Sessão"
      className={
        compactForSession
          ? 'space-y-4'
          : 'bg-white rounded-3xl border border-[#E6E8EF] p-5 sm:p-6 space-y-5'
      }
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <p className="text-xs text-[#646874]">Dados traduzidos do app do paciente · {patientName}</p>
          <h2 className="font-display font-bold text-base text-[#141519] flex items-center gap-2">
            <Activity className="w-4 h-4" />
            <span>
              {compactForSession
                ? 'Material para a Sessão (Áudios, Fotos & Termômetros)'
                : 'Engajamento, Padrões & Material para Sessão'}
            </span>
          </h2>
        </div>
        <span className="text-xs font-mono text-[#646874] tabular-nums">
          {insights.totalSubmissions} entrega(s) registrada(s)
        </span>
      </div>

      {/* Engajamento & Padrões Grid */}
      {!compactForSession && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-2xl bg-[#F7F7FA] p-4 space-y-1">
            <p className="text-[11px] text-[#646874] flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#141519]" />
              <span>Horário de maior interação</span>
            </p>
            <p className="font-display font-bold text-sm text-[#141519]">
              {insights.peakPeriodLabel}
            </p>
          </div>

          <div className="rounded-2xl bg-[#EFECFF] p-4 space-y-1">
            <p className="text-[11px] text-[#2D205F] flex items-center gap-1.5">
              <Headphones className="w-3.5 h-3.5" />
              <span>Formato preferido</span>
            </p>
            <p className="font-display font-bold text-sm text-[#141519]">
              {insights.preferredFormatLabel}
            </p>
          </div>

          <div className="rounded-2xl bg-[#EAFAD8] p-4 space-y-1">
            <p className="text-[11px] text-[#1E4610] flex items-center gap-1.5">
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Distribuição de formatos</span>
            </p>
            <p className="text-xs font-mono font-semibold text-[#141519] tabular-nums">
              {insights.formatBreakdown.audio} áudio · {insights.formatBreakdown.photo} foto ·{' '}
              {insights.formatBreakdown.text} texto
            </p>
          </div>
        </div>
      )}

      {/* Padrões Emocionais (Slider Evolution) */}
      {insights.sliderTrend.length > 0 && (
        <div className="rounded-2xl bg-[#F7F7FA] p-4 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-display font-semibold text-[#141519]">
              Padrões Emocionais (Termômetros 1–10)
            </span>
            <span className="text-[#646874]">Últimos registros</span>
          </div>
          <div className="flex items-center gap-3 overflow-x-auto pb-1">
            {insights.sliderTrend.map((point, idx) => (
              <div
                key={idx}
                className="px-3 py-2 rounded-xl bg-white shrink-0 text-center"
              >
                <p className="font-mono font-bold text-sm text-[#141519] tabular-nums">
                  {point.value}/10
                </p>
                <p className="text-[10px] text-[#646874]">{point.label}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Material para a Sessão Timeline */}
      <div className="space-y-3">
        {!compactForSession && (
          <h3 className="font-display font-bold text-sm text-[#141519]">
            Linha do Tempo · Material para Puxar na Sessão
          </h3>
        )}

        {insights.sessionMaterials.length === 0 ? (
          <p className="text-xs text-[#646874]">
            Nenhum áudio, foto ou resposta em cards registrada ainda para este paciente.
          </p>
        ) : (
          <div className="divide-y divide-[#F0F1F6] max-h-[420px] overflow-y-auto pr-1">
            {insights.sessionMaterials.map((mat) => (
              <article
                key={mat.vaultId}
                className="py-4 first:pt-0 last:pb-0 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="font-display font-bold text-sm text-[#141519]">
                      {mat.taskTitle}
                    </p>
                    <p className="text-xs text-[#646874]">{mat.headlineInsight}</p>
                  </div>
                  <span className="text-[11px] font-mono text-[#646874] tabular-nums shrink-0">
                    {mat.completedAtLabel}
                  </span>
                </div>

                <div className="space-y-2.5">
                  {mat.responses.map((resp, idx) => (
                    <div key={`${resp.blockId}-${idx}`} className="space-y-2">
                      {resp.audio && (
                        <div>
                          <p className="text-[11px] font-medium text-[#646874] mb-1">
                            {resp.blockTitle} · Áudio do paciente
                          </p>
                          <MinimalAudioPlayer audio={resp.audio} />
                        </div>
                      )}

                      {resp.photo && (
                        <div className="rounded-2xl bg-[#F7F7FA] p-3 space-y-2">
                          <p className="text-[11px] font-medium text-[#646874] flex items-center gap-1.5">
                            <ImageIcon className="w-3.5 h-3.5 text-[#141519]" />
                            <span>
                              {resp.blockTitle} · {resp.photo.name}
                            </span>
                          </p>
                          <img
                            src={resp.photo.dataUrl}
                            alt={resp.photo.caption || resp.photo.name}
                            referrerPolicy="no-referrer"
                            className="w-full max-h-40 object-cover rounded-xl bg-white"
                          />
                        </div>
                      )}

                      {resp.textValue && !resp.audio && (
                        <div className="rounded-xl bg-[#F7F7FA] px-3.5 py-2.5 text-xs text-[#141519]">
                          <span className="font-semibold">{resp.blockTitle}: </span>
                          <span>"{resp.textValue}"</span>
                        </div>
                      )}

                      {resp.selectedChoices && resp.selectedChoices.length > 0 && (
                        <div className="rounded-xl bg-[#EAFAD8] px-3.5 py-2 text-xs text-[#1E4610]">
                          <span className="font-semibold">{resp.blockTitle}: </span>
                          <span>{resp.selectedChoices.join(' · ')}</span>
                        </div>
                      )}

                      {typeof resp.sliderValue === 'number' && (
                        <div className="rounded-xl bg-[#EFECFF] px-3.5 py-2 text-xs text-[#2D205F]">
                          <span className="font-semibold">{resp.blockTitle}: </span>
                          <span className="font-mono font-bold tabular-nums">
                            {resp.sliderValue}/10
                          </span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
