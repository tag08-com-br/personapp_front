import React, { useMemo } from 'react';
import { Lock, ShieldAlert, TrendingUp } from 'lucide-react';
import type { PatientSummary, PatientTask } from '@/src/entities';
import type { VisibleClinicalSnapshot } from '@/packages/core/src/index';
import { calculateAdherenceStats } from '@/packages/core/src/index';
import { MoodMascot, ProgressRing } from '@/src/shared/ui';

interface ClinicalBehavioralSectionProps {
  patient: PatientSummary;
  tasks: PatientTask[];
  clinicalData: VisibleClinicalSnapshot;
}

export const ClinicalBehavioralSection = React.memo(function ClinicalBehavioralSection({
  patient,
  tasks,
  clinicalData,
}: ClinicalBehavioralSectionProps) {
  const adherence = useMemo(() => calculateAdherenceStats(tasks), [tasks]);
  const journalEntries = useMemo(
    () => tasks.filter((t) => t.kind === 'journal' && t.journalResponse),
    [tasks],
  );

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
      <section className="xl:col-span-7 bg-white rounded-3xl border border-[#E6E8EF] p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display font-bold text-base text-[#141519] flex items-center gap-2">
              <TrendingUp className="w-4 h-4" />
              <span>Tendência Comportamental (App do Paciente)</span>
            </h2>
            <p className="text-xs text-[#646874]">
              Cruzamento de horas de sono vs. nível de estresse percebido (7 dias)
            </p>
          </div>
        </div>

        {clinicalData.moodRestricted ? (
          <div
            data-testid="privacy-restricted-mood"
            className="p-5 rounded-2xl bg-[#F7F7FA] flex items-start gap-3"
          >
            <ShieldAlert className="w-5 h-5 text-[#646874] shrink-0 mt-0.5" />
            <div>
              <p className="font-display font-bold text-sm text-[#141519]">
                Conteúdo protegido pelo paciente (LGPD)
              </p>
              <p className="text-xs text-[#646874] mt-1">
                {patient.name} optou por manter o histórico de humor e check-ins privado neste vínculo.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-7 gap-3 items-end h-44 pt-4 px-2 bg-[#F7F7FA] rounded-2xl p-4">
              {clinicalData.moodEntries.map((entry) => (
                <div
                  key={entry.id}
                  className="flex flex-col items-center gap-2 h-full justify-end"
                >
                  <div className="w-full flex items-end justify-center gap-1 h-28">
                    <div
                      title={`Sono: ${entry.sleepHours}h`}
                      className="w-3 rounded-t-md bg-[#141519]"
                      style={{ height: `${Math.round((entry.sleepHours / 9) * 100)}%` }}
                    />
                    <div
                      title={`Estresse: ${entry.stressLevel}/10`}
                      className="w-3 rounded-t-md bg-[#A894F9]"
                      style={{ height: `${Math.round((entry.stressLevel / 10) * 100)}%` }}
                    />
                  </div>
                  <MoodMascot mood={entry.mood} size={22} />
                  <span className="text-[11px] font-mono text-[#646874] tabular-nums">
                    {entry.dayShort}
                  </span>
                </div>
              ))}
            </div>
            <div className="flex items-center gap-5 text-xs text-[#646874]">
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-[#141519] inline-block" />
                Horas de Sono (h)
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-[#A894F9] inline-block" />
                Nível de Estresse (1–10)
              </span>
            </div>
          </div>
        )}
      </section>

      <section className="xl:col-span-5 bg-white rounded-3xl border border-[#E6E8EF] p-6 space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-bold text-base text-[#141519]">
            Adesão às Atividades
          </h2>
          {!clinicalData.activitiesRestricted && (
            <ProgressRing percentage={adherence.percentage} size={46} />
          )}
        </div>

        {clinicalData.activitiesRestricted ? (
          <div
            data-testid="privacy-restricted-activities"
            className="p-4 rounded-2xl bg-[#F7F7FA] flex items-start gap-2.5"
          >
            <Lock className="w-4 h-4 text-[#646874] shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-semibold text-[#141519]">
                Conteúdo protegido pelo paciente (LGPD)
              </p>
              <p className="text-[11px] text-[#646874] mt-0.5">
                O progresso das atividades gamificadas está oculto nas preferências de privacidade.
              </p>
            </div>
          </div>
        ) : (
          <div className="divide-y divide-[#F0F1F6] max-h-48 overflow-y-auto pr-1">
            {clinicalData.activities.map((task) => (
              <div
                key={task.id}
                className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#141519] truncate">
                    {task.numberLabel}. {task.title}
                  </p>
                  <p className="text-[11px] text-[#646874]">
                    {task.status === 'concluida'
                      ? `Concluída (${task.completedAt ?? 'recente'})`
                      : task.status === 'em_andamento'
                        ? 'Em andamento'
                        : 'Pendente'}
                  </p>
                </div>
                <span
                  className={`text-[11px] font-medium px-2.5 py-1 rounded-full shrink-0 ${
                    task.status === 'concluida'
                      ? 'bg-[#EAFAD8] text-[#1E4610]'
                      : 'bg-[#F7F7FA] text-[#646874]'
                  }`}
                >
                  {task.status === 'concluida' ? 'Concluída' : 'Aguardando'}
                </span>
              </div>
            ))}
          </div>
        )}

        <div className="pt-3 border-t border-[#F0F1F6] space-y-2">
          <h3 className="font-display font-bold text-sm text-[#141519]">
            Notas Compartilhadas do Diário
          </h3>
          {clinicalData.journalRestricted ? (
            <div
              data-testid="privacy-restricted-journal"
              className="p-4 rounded-2xl bg-[#F7F7FA] flex items-start gap-2.5"
            >
              <Lock className="w-4 h-4 text-[#646874] shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold text-[#141519]">
                  Conteúdo protegido pelo paciente (LGPD)
                </p>
                <p className="text-[11px] text-[#646874] mt-0.5">
                  Apenas notas explicitamente marcadas como compartilhadas são exibidas aqui.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              {journalEntries.map((t) => (
                <div key={t.id} className="p-3.5 rounded-2xl bg-[#EFECFF] text-xs text-[#141519]">
                  <p className="font-semibold mb-1">{t.title}</p>
                  <p className="text-[#2D205F] leading-relaxed">"{t.journalResponse}"</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
});
