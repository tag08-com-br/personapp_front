import React, { useMemo } from 'react';
import {
  Activity,
  Award,
  Building2,
  CheckCircle2,
  Clock,
  CreditCard,
  Flag,
  History,
  Lock,
  NotebookPen,
  PhoneCall,
  ShieldCheck,
  Sparkles,
  UserX,
  Video,
} from 'lucide-react';
import type {
  ClinicalScaleEntry,
  ClinicalTimelineEntry,
  ConfidentialDiaryNote,
  PatientSessionAccount,
  PatientTask,
} from '@/src/entities';
import {
  buildClinicalJourneyMilestones,
  extractDiaryTitleAndBody,
  formatSignedMinutes,
  getSessionModalityLabel,
  type JourneyMilestoneItem,
} from '@/packages/core/src/index';
import { MinimalAudioPlayer } from '@/src/features/therapeutic-activities/components/MinimalAudioPlayer';
import { MOOD_META } from '@/src/shared/ui';

const TimelineEntryCard = React.memo(function TimelineEntryCard({
  entry,
}: {
  entry: ClinicalTimelineEntry;
}) {
  const isNoShow = entry.outcome === 'falta';
  const ModalityIcon =
    entry.modality === 'presencial'
      ? Building2
      : entry.modality === 'online_audio'
        ? PhoneCall
        : Video;

  return (
    <li className="relative pl-6 pb-6 last:pb-0">
      {/* Vertical Rail Node */}
      <span
        aria-hidden="true"
        className={`absolute -left-[7px] top-1 w-3 h-3 rounded-full ring-4 ring-white ${
          isNoShow ? 'bg-[#D97706]' : 'bg-[#141519]'
        }`}
      />

      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="px-2 py-0.5 rounded-full bg-[#F7F7FA] text-[#141519] text-[10px] font-semibold uppercase tracking-wide">
              Sessão Clínica
            </span>
            <span className="font-mono font-bold text-[#141519] tabular-nums">
              {entry.dateLabel} · {entry.timeLabel}
            </span>
            <span className="text-[#D4D7E2]">·</span>
            <span className="inline-flex items-center gap-1 text-[#4B4F5C] font-medium">
              <ModalityIcon className="w-3.5 h-3.5" />
              <span>{getSessionModalityLabel(entry.modality)}</span>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            {isNoShow ? (
              <span className="inline-flex items-center gap-1 font-semibold text-[#A23B1B]">
                <UserX className="w-3.5 h-3.5" />
                <span>Falta / Sessão Consumida</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 font-mono font-semibold text-[#1E4610] tabular-nums">
                <Clock className="w-3.5 h-3.5" />
                <span>
                  {entry.actualDurationMinutes} min (delta {formatSignedMinutes(entry.minuteDelta)})
                </span>
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 text-xs">
          <div className="bg-[#F7F7FA] rounded-2xl p-3.5 space-y-1">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-[#646874]">
              Evolução Privada do Profissional
            </p>
            <p className="text-[#141519] leading-relaxed">{entry.professionalPrivateNotes}</p>
          </div>

          <div className="bg-[#F7F7FA] rounded-2xl p-3.5 space-y-1">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-[#646874]">
              Anotações do Paciente / Caderno
            </p>
            <p className="text-[#4B4F5C] leading-relaxed">{entry.patientNotes}</p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-[#4B4F5C]">
          <span className="inline-flex items-center gap-1.5">
            <CreditCard className="w-3.5 h-3.5 text-[#141519] shrink-0" />
            <span>{entry.billingSummary}</span>
          </span>

          <span
            className={`inline-flex items-center gap-1.5 font-medium ${
              entry.patientCheckoutConfirmed ? 'text-[#1E4610]' : 'text-[#646874]'
            }`}
          >
            {entry.patientCheckoutConfirmed ? (
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>{entry.proofSummary}</span>
          </span>
        </div>
      </div>
    </li>
  );
});

const JourneyMilestoneRow = React.memo(function JourneyMilestoneRow({
  milestone,
}: {
  milestone: JourneyMilestoneItem;
}) {
  const styleByKind: Record<
    JourneyMilestoneItem['kind'],
    { node: string; surface: string; badge: string; Icon: React.ComponentType<{ className?: string }> }
  > = {
    scale_review: {
      node: 'bg-[#5B3FD6]',
      surface: 'bg-[#F5F3FF]',
      badge: 'bg-[#EFECFF] text-[#5B3FD6]',
      Icon: Activity,
    },
    goal_achieved: {
      node: 'bg-[#1E4610]',
      surface: 'bg-[#F2FCE6]',
      badge: 'bg-[#D6F9A7] text-[#1E4610]',
      Icon: Award,
    },
    journey_start: {
      node: 'bg-[#9DA3B2]',
      surface: 'bg-[#F7F7FA]',
      badge: 'bg-white text-[#4B4F5C]',
      Icon: Flag,
    },
  };

  const meta = styleByKind[milestone.kind];
  const Icon = meta.Icon;

  return (
    <li
      data-testid={`timeline-milestone-${milestone.kind}`}
      className="relative pl-6 pb-5 last:pb-0"
    >
      <span
        aria-hidden="true"
        className={`absolute -left-[7px] top-3 w-3 h-3 rounded-full ring-4 ring-white ${meta.node}`}
      />
      <div className={`rounded-2xl ${meta.surface} px-4 py-3 flex items-start gap-3`}>
        <div className="w-8 h-8 rounded-xl bg-white/85 flex items-center justify-center shrink-0 mt-0.5">
          <Icon className="w-4 h-4 text-[#141519]" />
        </div>
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wide ${meta.badge}`}
            >
              Marco da Jornada · {milestone.badgeLabel}
            </span>
            <span className="font-mono text-[11px] text-[#646874] tabular-nums">
              {milestone.dateLabel}
            </span>
          </div>
          <p className="font-display font-bold text-xs sm:text-sm text-[#141519]">
            {milestone.title}
          </p>
          <p className="text-xs text-[#4B4F5C] leading-relaxed">{milestone.subtitle}</p>
        </div>
      </div>
    </li>
  );
});

export const ClinicalTimelineSection = React.memo(function ClinicalTimelineSection({
  patientName,
  entries,
  totalCount,
  hasMore = false,
  remainingCount = 0,
  onLoadMore,
  account,
  clinicalScales = [],
  tasks = [],
  sharedDiaryNotes = [],
  diaryRestricted = false,
  onConvertDiaryNoteToTask,
}: {
  patientName: string;
  entries: ClinicalTimelineEntry[];
  totalCount?: number;
  hasMore?: boolean;
  remainingCount?: number;
  onLoadMore?: () => void;
  account: PatientSessionAccount | undefined;
  clinicalScales?: ClinicalScaleEntry[];
  tasks?: PatientTask[];
  sharedDiaryNotes?: ConfidentialDiaryNote[];
  diaryRestricted?: boolean;
  onConvertDiaryNoteToTask?: (noteId: string) => void;
}) {
  const milestones = useMemo(
    () =>
      buildClinicalJourneyMilestones({
        patientName,
        scales: clinicalScales,
        tasks,
      }),
    [patientName, clinicalScales, tasks],
  );

  const recentMilestones = milestones.filter((m) => m.kind !== 'journey_start');
  const startMilestone = milestones.find((m) => m.kind === 'journey_start');

  return (
    <section
      aria-label={`Linha do Tempo Clínica de ${patientName}`}
      data-testid="clinical-timeline-section"
      className="bg-white rounded-3xl border border-[#E6E8EF] p-5 sm:p-6 space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#F0F1F6]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#EFECFF] text-[#2D205F] flex items-center justify-center shrink-0">
            <History className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display font-bold text-base text-[#141519]">
              Prontuário Vivo · Linha do Tempo Clínica
              {typeof totalCount === 'number' && totalCount > 0 && (
                <span className="ml-2 font-mono text-xs font-normal text-[#646874] tabular-nums">
                  ({entries.length}/{totalCount})
                </span>
              )}
            </h2>
            <p className="text-xs text-[#646874]">
              Evolução cronológica com marcador de Hoje, marcos terapêuticos, notas compartilhadas (IF-06) e sessões
            </p>
          </div>
        </div>

        {account && (
          <div className="flex flex-wrap items-center gap-3 text-xs bg-[#F7F7FA] rounded-2xl px-3.5 py-2">
            <span className="text-[#646874]">
              Banco de Minutos:{' '}
              <strong className="font-mono text-[#141519]">
                {formatSignedMinutes(account.minuteBankDelta)}
              </strong>
            </span>
            <span className="text-[#D4D7E2]">·</span>
            <span className="text-[#646874]">
              {account.billingMode === 'pacote' ? (
                <>
                  Pacote:{' '}
                  <strong className="font-mono text-[#141519]">
                    {account.packageRemainingCredits}/{account.packageTotalCredits} créditos
                  </strong>
                </>
              ) : (
                <>
                  Cobrança: <strong className="text-[#141519]">Avulsa</strong>
                </>
              )}
            </span>
          </div>
        )}
      </div>

      {/* Unified Vertical Chronological Timeline Rail */}
      <div className="relative pl-2">
        <ol className="relative border-l-2 border-[#E6E8EF] ml-2">
          {/* Prominent Vertical "Hoje" Marker */}
          <li
            data-testid="timeline-today-marker"
            className="relative pl-6 pb-5"
          >
            <span
              aria-hidden="true"
              className="absolute -left-[9px] top-1 w-4 h-4 rounded-full bg-[#141519] ring-4 ring-[#D6F9A7] flex items-center justify-center"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#D6F9A7]" />
            </span>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#141519] text-[#D6F9A7] text-[11px] font-mono font-bold uppercase tracking-wide">
                Hoje · 04 Dez 2026
              </span>
              <span className="text-xs text-[#646874]">
                Linha do tempo viva · eventos ordenados do mais recente ao início do cuidado
              </span>
            </div>
          </li>

          {/* IF-06: Shared Confidential Diary Notes (Strictly Opt-in, Patient Authorship Preserved) */}
          {(sharedDiaryNotes.length > 0 || diaryRestricted) && (
            <li
              data-testid="timeline-shared-diary-notes"
              className="relative pl-6 pb-6 space-y-3"
            >
              <span
                aria-hidden="true"
                className="absolute -left-[7px] top-1.5 w-3 h-3 rounded-full bg-[#5B3FD6] ring-4 ring-white"
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[#2D205F] flex items-center gap-1.5">
                  <NotebookPen className="w-3.5 h-3.5" />
                  <span>Notas do Diário Compartilhadas pelo Paciente</span>
                </p>
                <span className="text-[11px] text-[#646874]">
                  Visibilidade pontual (IF-06) · Demais notas privadas ocultas
                </span>
              </div>

              {diaryRestricted ? (
                <div className="rounded-2xl bg-[#F7F7FA] p-3.5 flex items-center gap-2 text-xs text-[#646874]">
                  <Lock className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    Compartilhamento de notas do diário desativado por {patientName} nas permissões LGPD.
                  </span>
                </div>
              ) : (
                <div className="space-y-3">
                  {sharedDiaryNotes.map((note) => {
                    const parsed = extractDiaryTitleAndBody(note.content);
                    const alreadyConverted = (note.convertedToTaskIds?.length ?? 0) > 0;
                    return (
                      <article
                        key={note.id}
                        data-testid={`shared-diary-entry-${note.id}`}
                        className="rounded-2xl bg-[#FAF9FF] p-4 space-y-2.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[11px] font-semibold uppercase tracking-wide text-[#5B3FD6]">
                              Nota do Diário Compartilhada
                            </span>
                            <span className="text-[#D4D7E2]">·</span>
                            <span className="text-[11px] text-[#646874]">
                              Escrita por {patientName} · {note.updatedAtLabel}
                            </span>
                            {note.mood && (
                              <span className="text-[11px] font-medium text-[#141519]">
                                · Humor: {MOOD_META[note.mood].label}
                              </span>
                            )}
                          </div>

                          {onConvertDiaryNoteToTask &&
                            (alreadyConverted ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1E4610]">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Transformada em atividade do plano</span>
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => onConvertDiaryNoteToTask(note.id)}
                                data-testid={`convert-diary-note-${note.id}`}
                                className="px-3.5 py-1.5 rounded-full bg-[#141519] text-white text-[11px] font-semibold hover:bg-[#2a2c34] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                              >
                                <Sparkles className="w-3 h-3" />
                                <span>Transformar em Atividade do Plano</span>
                              </button>
                            ))}
                        </div>

                        <div>
                          <h3 className="font-display font-bold text-sm text-[#141519]">
                            {parsed.title}
                          </h3>
                          {parsed.body && (
                            <p className="text-xs text-[#4B4F5C] mt-1 whitespace-pre-line leading-relaxed">
                              {parsed.body}
                            </p>
                          )}
                        </div>

                        {note.audio && (
                          <div className="pt-1">
                            <MinimalAudioPlayer audio={note.audio} />
                          </div>
                        )}

                        {note.photo && (
                          <img
                            src={note.photo.dataUrl}
                            alt={note.photo.caption ?? 'Foto anexada no diário compartilhado'}
                            referrerPolicy="no-referrer"
                            className="max-h-44 rounded-xl object-contain bg-white"
                          />
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </li>
          )}

          {/* Recent Journey Milestones (Revisão de Escala, Meta Atingida) */}
          {recentMilestones.map((ms) => (
            <JourneyMilestoneRow key={ms.id} milestone={ms} />
          ))}

          {/* Clinical Sessions */}
          {entries.length === 0 ? (
            <li className="relative pl-6 pb-5 text-xs text-[#646874]">
              <span
                aria-hidden="true"
                className="absolute -left-[7px] top-1 w-3 h-3 rounded-full bg-[#E6E8EF] ring-4 ring-white"
              />
              Nenhum marco de sessão registrado para {patientName} até o momento.
            </li>
          ) : (
            entries.map((entry) => <TimelineEntryCard key={entry.id} entry={entry} />)
          )}

          {/* Journey Start Milestone */}
          {startMilestone && <JourneyMilestoneRow milestone={startMilestone} />}
        </ol>

        {hasMore && onLoadMore && (
          <div className="flex justify-center pt-4">
            <button
              type="button"
              onClick={onLoadMore}
              data-testid="timeline-load-more"
              className="px-4 py-2 rounded-full bg-[#F7F7FA] hover:bg-[#ECEEF4] text-xs font-semibold text-[#141519] transition-colors"
            >
              Carregar mais sessões ({remainingCount} restantes)
            </button>
          </div>
        )}
      </div>
    </section>
  );
});
