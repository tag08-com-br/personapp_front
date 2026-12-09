import React from 'react';
import {
  BookOpen,
  Building2,
  CheckCircle2,
  Circle,
  Sparkles,
} from 'lucide-react';
import type { ClinicalSessionRecord, PatientTask } from '@/src/entities';

export function PresencialNotebookStage({
  session,
  isProfessional,
  patientTasks,
  sharedHighlights,
  patientNotes,
  onChangeSharedHighlights,
  onChangePatientNotes,
}: {
  session: ClinicalSessionRecord;
  isProfessional: boolean;
  patientTasks: PatientTask[];
  sharedHighlights: string;
  patientNotes: string;
  onChangeSharedHighlights: (val: string) => void;
  onChangePatientNotes: (val: string) => void;
}) {
  const activeTasks = patientTasks.filter((t) => !t.archived);
  const isClosed = session.status === 'concluida' || session.status === 'falta';

  return (
    <section
      aria-label="Caderno clínico de sessão presencial"
      data-testid="presencial-notebook-stage"
      className="bg-white rounded-3xl border border-[#E6E8EF] p-5 sm:p-6 space-y-6"
    >
      {/* Presencial Header — zero call/camera controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#F0F1F6]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#EAFAD8] text-[#1E4610] flex items-center justify-center shrink-0">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display font-bold text-base text-[#141519]">
              Pauta do Paciente &amp; Caderno Clínico Presencial
            </h2>
            <p className="text-xs text-[#646874]">
              Atendimento em consultório com cronômetro oficial e registro direto no prontuário
            </p>
          </div>
        </div>

        <span className="text-xs font-semibold text-[#1E4610] bg-[#EAFAD8] px-3 py-1 rounded-full whitespace-nowrap">
          Consultório Presencial
        </span>
      </div>

      {/* Pauta do Paciente */}
      <div className="space-y-2">
        <label
          htmlFor="patient-presencial-notes"
          className="flex items-center justify-between text-xs font-semibold text-[#141519]"
        >
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#1E4610]" />
            <span>
              {isProfessional
                ? `Pauta trazida por ${session.patientName}`
                : 'Minha Pauta para esta Sessão'}
            </span>
          </span>
          <span className="text-[11px] font-normal text-[#646874]">
            {isProfessional ? 'Compartilhada pela paciente' : 'Visível para sua terapeuta'}
          </span>
        </label>
        <textarea
          id="patient-presencial-notes"
          rows={3}
          disabled={isClosed}
          value={patientNotes}
          onChange={(e) => onChangePatientNotes(e.target.value)}
          placeholder="Escreva lembretes, perguntas ou percepções trazidas para o atendimento presencial..."
          className="w-full rounded-2xl bg-[#FAF9FF] px-4 py-3 text-sm text-[#141519] leading-relaxed focus:outline-none focus:ring-1 focus:ring-[#141519] disabled:opacity-70"
        />
      </div>

      {/* Combinados Compartilhados */}
      <div className="space-y-2">
        <label
          htmlFor="shared-presencial-notebook"
          className="flex items-center justify-between text-xs font-semibold text-[#141519]"
        >
          <span className="inline-flex items-center gap-1.5">
            <BookOpen className="w-3.5 h-3.5 text-[#5B3FD6]" />
            <span>Caderno Clínico · Combinados Compartilhados</span>
          </span>
          <span className="text-[11px] font-normal text-[#646874]">
            Visível para ambos · Salvo automaticamente
          </span>
        </label>
        <textarea
          id="shared-presencial-notebook"
          rows={4}
          disabled={isClosed}
          value={sharedHighlights}
          onChange={(e) => onChangeSharedHighlights(e.target.value)}
          placeholder="Registre os principais combinados presenciais, insights e metas acordadas para a próxima semana..."
          className="w-full rounded-2xl bg-[#F7F7FA] px-4 py-3 text-sm text-[#141519] leading-relaxed focus:outline-none focus:ring-1 focus:ring-[#141519] disabled:opacity-70"
        />
      </div>

      {/* Week Activities Quick Reference (Single Surface: divide-y, zero bordered sub-cards) */}
      <div className="pt-4 border-t border-[#F0F1F6] space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="font-display font-bold text-xs uppercase tracking-wide text-[#646874]">
            Atividades da Semana ({activeTasks.length})
          </h3>
          <span className="text-[11px] text-[#646874]">
            Concluídas serão arquivadas ao encerrar
          </span>
        </div>

        {activeTasks.length === 0 ? (
          <p className="text-xs text-[#646874]">
            Todas as atividades anteriores já foram arquivadas.
          </p>
        ) : (
          <div className="divide-y divide-[#F0F1F6]">
            {activeTasks.map((task) => (
              <div key={task.id} className="py-2.5 first:pt-0 last:pb-0 flex items-start gap-2.5">
                {task.status === 'concluida' ? (
                  <CheckCircle2 className="w-4 h-4 text-[#1E4610] shrink-0 mt-0.5" />
                ) : (
                  <Circle className="w-4 h-4 text-[#8C909E] shrink-0 mt-0.5" />
                )}
                <div className="min-w-0">
                  <p className="font-display font-semibold text-xs text-[#141519] truncate">
                    {task.title}
                  </p>
                  <p className="text-[11px] text-[#646874]">
                    {task.status === 'concluida'
                      ? 'Concluída · pronta para arquivar'
                      : task.dueLabel}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
