import React, { useMemo, useState } from 'react';
import {
  Activity,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Lock,
  Plus,
  Send,
  Target,
} from 'lucide-react';
import type { ClinicalScaleEntry, PatientSummary, PatientTask } from '@/src/entities';
import {
  computeTaskMicroStepProgress,
  groupTasksByClinicalGoal,
} from '@/packages/core/src/index';
import { useAnamnesis } from '@/src/features/anamnesis/hooks/useAnamnesis';

interface ClinicalScalesAndPlanSectionProps {
  patient: PatientSummary;
  tasks: PatientTask[];
  scales: ClinicalScaleEntry[];
  anamnesisRestricted: boolean;
  onDispatchScale: (scaleKey: 'gad_checkin' | 'mood_energy_checkin') => void;
  onRecordScale: (payload: {
    scaleKey: 'gad_checkin' | 'mood_energy_checkin';
    score: number;
    note?: string;
  }) => void;
  onOpenPrescribe: () => void;
}

const SEVERITY_PILL: Record<ClinicalScaleEntry['severityLabel'], string> = {
  Leve: 'bg-[#EAFAD8] text-[#1E4610]',
  Moderado: 'bg-[#FFF2E2] text-[#9A3412]',
  Elevado: 'bg-[#FDEBF2] text-[#9D174D]',
};

const SEVERITY_BAR: Record<ClinicalScaleEntry['severityLabel'], string> = {
  Leve: 'bg-[#7AD63B]',
  Moderado: 'bg-[#F59E0B]',
  Elevado: 'bg-[#EC4899]',
};

export const ClinicalScalesAndPlanSection = React.memo(function ClinicalScalesAndPlanSection({
  patient,
  tasks,
  scales,
  anamnesisRestricted,
  onDispatchScale,
  onRecordScale,
  onOpenPrescribe,
}: ClinicalScalesAndPlanSectionProps) {
  const { getHistoryForPatientId, getPendingForPatientId } = useAnamnesis();
  const patientHistory = getHistoryForPatientId(patient.id);
  const patientPending = getPendingForPatientId(patient.id);

  const [showRecordForm, setShowRecordForm] = useState(false);
  const [selectedScaleKey, setSelectedScaleKey] = useState<'gad_checkin' | 'mood_energy_checkin'>(
    'gad_checkin',
  );
  const [manualScore, setManualScore] = useState(9);
  const [manualNote, setManualNote] = useState('');
  const [showFullAnamnesis, setShowFullAnamnesis] = useState(false);

  const goalGroups = useMemo(() => groupTasksByClinicalGoal(tasks), [tasks]);
  const latestAnamnesis = patientHistory[0] ?? null;

  const handleSaveManualScore = (e: React.FormEvent) => {
    e.preventDefault();
    onRecordScale({
      scaleKey: selectedScaleKey,
      score: manualScore,
      note: manualNote.trim() || undefined,
    });
    setManualNote('');
    setShowRecordForm(false);
  };

  return (
    <section
      data-testid="clinical-scales-and-plan-section"
      className="bg-white rounded-3xl border border-[#E6E8EF] p-6 space-y-6"
    >
      {/* Header + Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-2xl bg-[#EFECFF] text-[#5B3FD6] flex items-center justify-center shrink-0">
            <Activity className="w-4 h-4" />
          </div>
          <div>
            <h2 className="font-display font-bold text-base text-[#141519]">
              Escalas Padronizadas, Metas &amp; Anamnese Inicial
            </h2>
            <p className="text-xs text-[#646874]">
              Acompanhamento evolutivo de {patient.name} diretamente na Ficha 360°
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-testid="dispatch-scale-gad-btn"
            onClick={() => onDispatchScale('gad_checkin')}
            className="px-3.5 py-2 rounded-full bg-[#141519] text-white text-xs font-semibold hover:bg-[#2a2c34] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Enviar Escala Ansiedade</span>
          </button>
          <button
            type="button"
            data-testid="dispatch-scale-mood-btn"
            onClick={() => onDispatchScale('mood_energy_checkin')}
            className="px-3.5 py-2 rounded-full bg-[#EFECFF] text-[#5B3FD6] text-xs font-semibold hover:bg-[#E1DBFF] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Enviar Humor &amp; Energia</span>
          </button>
          <button
            type="button"
            data-testid="toggle-record-scale-btn"
            onClick={() => setShowRecordForm((v) => !v)}
            className="px-3.5 py-2 rounded-full bg-[#F7F7FA] hover:bg-[#ECEEF4] text-xs font-semibold text-[#141519] transition-colors inline-flex items-center gap-1 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Registrar em Sessão</span>
          </button>
        </div>
      </div>

      {/* Inline Score Entry (Borderless soft surface) */}
      {showRecordForm && (
        <form
          onSubmit={handleSaveManualScore}
          className="rounded-2xl bg-[#F7F7FA] p-4 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-display font-bold text-xs text-[#141519]">
              Registrar pontuação aplicada em sessão
            </p>
            <button
              type="button"
              onClick={() => setShowRecordForm(false)}
              className="text-xs text-[#646874] hover:text-[#141519]"
            >
              Fechar
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            <div className="md:col-span-4">
              <label htmlFor="scale-type-select" className="block text-[11px] font-medium text-[#646874] mb-1">
                Instrumento
              </label>
              <select
                id="scale-type-select"
                value={selectedScaleKey}
                onChange={(e) =>
                  setSelectedScaleKey(e.target.value as 'gad_checkin' | 'mood_energy_checkin')
                }
                className="w-full px-3 py-2 rounded-xl bg-white text-xs font-medium text-[#141519] focus:outline-none"
              >
                <option value="gad_checkin">Check-in Semanal de Ansiedade (0–21)</option>
                <option value="mood_energy_checkin">Check-in de Humor &amp; Energia (0–21)</option>
              </select>
            </div>
            <div className="md:col-span-3">
              <label htmlFor="scale-score-range" className="block text-[11px] font-medium text-[#646874] mb-1">
                Pontuação: <strong className="font-mono text-[#141519]">{manualScore}/21</strong>
              </label>
              <input
                id="scale-score-range"
                type="range"
                min={0}
                max={21}
                value={manualScore}
                onChange={(e) => setManualScore(Number(e.target.value))}
                className="w-full accent-[#141519]"
              />
            </div>
            <div className="md:col-span-3">
              <label htmlFor="scale-note-input" className="block text-[11px] font-medium text-[#646874] mb-1">
                Observação clínica (opcional)
              </label>
              <input
                id="scale-note-input"
                type="text"
                value={manualNote}
                onChange={(e) => setManualNote(e.target.value)}
                placeholder="Ex: Boa resposta após respiração 4-7-8"
                className="w-full px-3 py-2 rounded-xl bg-white text-xs text-[#141519] placeholder:text-[#646874] focus:outline-none"
              />
            </div>
            <div className="md:col-span-2">
              <button
                type="submit"
                className="w-full py-2 px-3 rounded-full bg-[#141519] text-white text-xs font-semibold hover:bg-[#2a2c34]"
              >
                Salvar
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Evolutionary Scale Bars + Pending Dispatches */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display font-bold text-sm text-[#141519]">
              Evolução das Escalas
            </h3>
            {patientPending.length > 0 && (
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#FFF2E2] text-[#9A3412]">
                {patientPending.length} pendente(s) com o paciente
              </span>
            )}
          </div>

          {scales.length === 0 ? (
            <p className="text-xs text-[#646874] py-4">
              Nenhuma escala aplicada ainda. Envie um check-in semanal para iniciar a curva evolutiva.
            </p>
          ) : (
            <div className="divide-y divide-[#F0F1F6]">
              {scales.map((entry) => {
                const pct = Math.min(100, Math.round((entry.score / entry.maxScore) * 100));
                return (
                  <div
                    key={entry.id}
                    data-testid={`scale-entry-${entry.id}`}
                    className="py-3 first:pt-0 last:pb-0 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-mono font-bold text-[#141519] tabular-nums shrink-0">
                          {entry.dateLabel}
                        </span>
                        <span className="text-[#141519] font-medium truncate">
                          {entry.scaleTitle}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono font-bold text-[#141519] tabular-nums">
                          {entry.score}/{entry.maxScore}
                        </span>
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${SEVERITY_PILL[entry.severityLabel]}`}
                        >
                          {entry.severityLabel}
                        </span>
                      </div>
                    </div>

                    <div className="h-2 rounded-full bg-[#F2F3F7] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${SEVERITY_BAR[entry.severityLabel]}`}
                        style={{ width: `${Math.max(8, pct)}%` }}
                      />
                    </div>

                    {entry.note && (
                      <p className="text-[11px] text-[#646874] leading-snug">
                        {entry.note} ·{' '}
                        <span className="text-[#141519]/70">
                          {entry.source === 'paciente' ? 'Autoaplicada' : 'Em sessão'}
                        </span>
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Active Therapeutic Plan by Clinical Goals */}
        <div className="lg:col-span-5 rounded-2xl bg-[#F7F7FA] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display font-bold text-sm text-[#141519] flex items-center gap-1.5">
              <Target className="w-4 h-4 text-[#5B3FD6]" />
              <span>Plano por Metas Clínicas</span>
            </h3>
            <button
              type="button"
              onClick={onOpenPrescribe}
              className="text-[11px] font-semibold text-[#141519] hover:underline"
            >
              + Prescrever
            </button>
          </div>

          {goalGroups.length === 0 ? (
            <p className="text-xs text-[#646874]">Nenhuma meta ativa no momento.</p>
          ) : (
            <div className="divide-y divide-[#E9EBF2]">
              {goalGroups.map((group) => (
                <div key={group.goal} className="py-3 first:pt-0 last:pb-0 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#EFECFF] text-[#5B3FD6] text-[10px] font-semibold truncate">
                      {group.goal}
                    </span>
                    <span className="font-mono text-[11px] text-[#646874] tabular-nums shrink-0">
                      {group.completedCount}/{group.totalCount} concluída(s)
                    </span>
                  </div>

                  <div className="space-y-2">
                    {group.tasks.map((task) => {
                      const micro = computeTaskMicroStepProgress(task);
                      return (
                        <div
                          key={task.id}
                          data-testid={`pro-plan-segmented-bar-${task.id}`}
                          className="rounded-xl bg-white px-3 py-2.5 space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-semibold text-[#141519] truncate">
                              {task.title}
                            </p>
                            <span className="font-mono text-[10px] font-bold text-[#141519] tabular-nums shrink-0">
                              {micro.stepsLabel}
                            </span>
                          </div>
                          <div className="flex items-center gap-1" aria-hidden="true">
                            {Array.from({ length: micro.totalSteps }, (_, stepIdx) => (
                              <span
                                key={stepIdx}
                                className={`h-1.5 flex-1 rounded-full ${
                                  stepIdx < micro.completedSteps
                                    ? micro.isDone
                                      ? 'bg-[#1E4610]'
                                      : 'bg-[#141519]'
                                    : 'bg-[#ECEEF4]'
                                }`}
                              />
                            ))}
                          </div>
                          <p className="text-[10px] font-mono text-[#646874] tabular-nums">
                            {micro.frequencyLabel}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Inline Initial Anamnesis Review */}
      <div className="pt-4 border-t border-[#F0F1F6] space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ClipboardCheck className="w-4 h-4 text-[#141519]" />
            <h3 className="font-display font-bold text-sm text-[#141519]">
              Revisão da Anamnese Inicial
            </h3>
            {latestAnamnesis && !anamnesisRestricted && (
              <span className="text-[11px] text-[#646874] font-mono">
                v{latestAnamnesis.version} · {latestAnamnesis.completedAtLabel}
              </span>
            )}
          </div>

          {latestAnamnesis && !anamnesisRestricted && latestAnamnesis.answers.length > 2 && (
            <button
              type="button"
              data-testid="toggle-anamnesis-review-btn"
              onClick={() => setShowFullAnamnesis((v) => !v)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#141519] hover:underline"
            >
              <span>{showFullAnamnesis ? 'Recolher respostas' : 'Ver todas as respostas'}</span>
              {showFullAnamnesis ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>
          )}
        </div>

        {anamnesisRestricted ? (
          <div className="rounded-2xl bg-[#F7F7FA] p-3.5 flex items-center gap-2.5 text-xs text-[#646874]">
            <Lock className="w-4 h-4 shrink-0" />
            <span>
              Anamnese inicial protegida pelo paciente nas preferências de privacidade LGPD.
            </span>
          </div>
        ) : !latestAnamnesis ? (
          <p className="text-xs text-[#646874]">
            Nenhuma anamnese estruturada respondida ainda por {patient.name}.
          </p>
        ) : (
          <div className="rounded-2xl bg-[#F7F7FA] p-4 divide-y divide-[#E9EBF2] text-xs">
            {(showFullAnamnesis
              ? latestAnamnesis.answers
              : latestAnamnesis.answers.slice(0, 2)
            ).map((ans) => (
              <div key={ans.questionId} className="py-2 first:pt-0 last:pb-0">
                <p className="font-semibold text-[#141519]">{ans.questionPrompt}</p>
                <p className="text-[#646874] mt-0.5">
                  {typeof ans.value === 'boolean'
                    ? ans.value
                      ? 'Sim'
                      : 'Não'
                    : Array.isArray(ans.value)
                      ? ans.value.join(', ')
                      : String(ans.value)}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
});
