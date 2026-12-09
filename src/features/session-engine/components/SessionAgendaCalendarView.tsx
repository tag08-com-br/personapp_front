import React, { useMemo, useState } from 'react';
import {
  Building2,
  Calendar,
  CalendarPlus,
  CheckCircle2,
  ChevronRight,
  Clock,
  Filter,
  Moon,
  PhoneCall,
  RefreshCw,
  ShieldAlert,
  SlidersHorizontal,
  Video,
} from 'lucide-react';
import type {
  ClinicalSessionRecord,
  PatientSessionAccount,
  SessionModality,
} from '@/src/entities';
import { usePersonappData } from '@/src/app/PersonappContext';
import { FeedbackBanner } from '@/src/shared/ui';
import {
  ANCHOR_DATE_LABEL,
  evaluateQuietHoursStatus,
  evaluateReschedulePolicy,
  formatSignedMinutes,
  getSessionModalityLabel,
  getSessionStatusLabel,
} from '@/packages/core/src/index';
import { AvailabilitySettingsPanel } from './AvailabilitySettingsPanel';
import { PatientSelfScheduleModal } from './PatientSelfScheduleModal';

type CalendarRange = 'proximas' | 'dia' | 'semana' | 'disponibilidade';

interface SessionAgendaCalendarViewProps {
  isProfessional: boolean;
  sessions: ClinicalSessionRecord[];
  accounts: PatientSessionAccount[];
  onOpenSession: (sessionId: string) => void;
  onOpenPatientRecord?: (patientId: string) => void;
}

const BASE_DAY_HOURS = ['08:00', '09:00', '10:00', '11:00', '14:00', '15:30', '17:00', '18:00'];

const WEEK_COLUMNS: Array<{ key: string; weekday: string; dayNum: string; dateLabels: string[] }> = [
  { key: 'seg', weekday: 'Seg', dayNum: '30', dateLabels: ['25 Nov 2026'] },
  { key: 'ter', weekday: 'Ter', dayNum: '01', dateLabels: ['27 Nov 2026'] },
  { key: 'qua', weekday: 'Qua', dayNum: '02', dateLabels: ['29 Nov 2026'] },
  { key: 'qui', weekday: 'Qui', dayNum: '03', dateLabels: ['03 Dez 2026'] },
  { key: 'sex', weekday: 'Sex', dayNum: '04', dateLabels: ['04 Dez 2026'] },
];

function isAwaitingB3AConference(session: ClinicalSessionRecord): boolean {
  return (
    (session.status === 'concluida' || session.status === 'falta') &&
    !session.proof.patientCheckoutConfirmed
  );
}

function getModalityStyle(modality: SessionModality) {
  if (modality === 'online_video') {
    return {
      bg: 'bg-[#EFECFF] hover:bg-[#E5E0FF]',
      accent: 'text-[#5B3FD6]',
      icon: Video,
      shortLabel: 'Vídeo',
    };
  }
  if (modality === 'online_audio') {
    return {
      bg: 'bg-[#FFF2E2] hover:bg-[#FFE8CC]',
      accent: 'text-[#9A3412]',
      icon: PhoneCall,
      shortLabel: 'Áudio',
    };
  }
  return {
    bg: 'bg-[#EAFAD8] hover:bg-[#DCF5BE]',
    accent: 'text-[#1E4610]',
    icon: Building2,
    shortLabel: 'Presencial',
  };
}

export function SessionAgendaCalendarView({
  isProfessional,
  sessions,
  accounts,
  onOpenSession,
  onOpenPatientRecord,
}: SessionAgendaCalendarViewProps) {
  const { state, respondToRescheduleRequest } = usePersonappData();

  const [range, setRange] = useState<CalendarRange>(
    isProfessional ? 'dia' : 'proximas',
  );
  const [onlyB3APending, setOnlyB3APending] = useState(false);
  const [bannerMessage, setBannerMessage] = useState<string | null>(null);
  const [scheduleModal, setScheduleModal] = useState<{
    open: boolean;
    mode: 'book' | 'reschedule';
    targetSession?: ClinicalSessionRecord | null;
  }>({ open: false, mode: 'book', targetSession: null });

  const b3aPendingSessions = useMemo(
    () => sessions.filter(isAwaitingB3AConference),
    [sessions],
  );

  const pendingRescheduleSessions = useMemo(
    () =>
      sessions.filter(
        (s) => s.pendingReschedule?.status === 'aguardando_aceite',
      ),
    [sessions],
  );

  const todaySessions = useMemo(
    () => sessions.filter((s) => s.dateLabel === ANCHOR_DATE_LABEL),
    [sessions],
  );

  const upcomingSessions = useMemo(
    () =>
      sessions
        .filter(
          (s) =>
            s.status === 'agendada' ||
            s.status === 'confirmada' ||
            s.status === 'em_andamento',
        )
        .sort((a, b) => a.hoursUntilSession - b.hoursUntilSession),
    [sessions],
  );

  const futureNonTodaySessions = useMemo(
    () =>
      upcomingSessions.filter((s) => s.dateLabel !== ANCHOR_DATE_LABEL),
    [upcomingSessions],
  );

  const dayHours = useMemo(() => {
    const merged = new Set(BASE_DAY_HOURS);
    todaySessions.forEach((s) => merged.add(s.timeLabel));
    return Array.from(merged).sort((a, b) => a.localeCompare(b));
  }, [todaySessions]);

  const modalityCounts = useMemo(() => {
    const base =
      range === 'dia'
        ? todaySessions
        : range === 'proximas'
          ? upcomingSessions
          : sessions;
    return {
      video: base.filter((s) => s.modality === 'online_video').length,
      audio: base.filter((s) => s.modality === 'online_audio').length,
      presencial: base.filter((s) => s.modality === 'presencial').length,
    };
  }, [range, todaySessions, upcomingSessions, sessions]);

  const quietStatus = useMemo(
    () =>
      evaluateQuietHoursStatus({
        config: state.availabilityConfig,
        manualOutOfOffice: state.smartChatOutOfOffice,
        professionalName: state.activeProfessionalName,
      }),
    [state.availabilityConfig, state.smartChatOutOfOffice, state.activeProfessionalName],
  );

  const getAccount = (patientId: string) =>
    accounts.find((a) => a.patientId === patientId);

  const handleOpenBooking = () => {
    setScheduleModal({ open: true, mode: 'book', targetSession: null });
  };

  const handleOpenReschedule = (session: ClinicalSessionRecord) => {
    setScheduleModal({ open: true, mode: 'reschedule', targetSession: session });
  };

  const handleRespondReschedule = (
    sessionId: string,
    decision: 'aprovar' | 'recusar',
  ) => {
    const res = respondToRescheduleRequest(sessionId, decision);
    setBannerMessage(res.summary);
  };

  return (
    <div
      data-testid="session-agenda-calendar-view"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 md:pb-10 space-y-6"
    >
      {/* Standardized Intent Header */}
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-[#646874]">
            {isProfessional
              ? 'Agenda Clínica · Nível 1 (Horários & Disponibilidade)'
              : 'Minhas Sessões · Autoagendamento & Salas'}
          </p>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl tracking-tight text-[#141519]">
            {isProfessional ? 'Agenda de Sessões' : 'Suas Sessões Agendadas'}
          </h1>
          <p className="text-sm text-[#646874]">
            {isProfessional
              ? 'Gerencie horários, grade semanal de atendimento, expediente e solicitações de remarcação.'
              : 'Agende novos horários em tempo real, remarque com transparência ou abra sua sala segura.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Patient Primary CTA: + Agendar Nova Sessão */}
          {!isProfessional && (
            <button
              type="button"
              onClick={handleOpenBooking}
              data-testid="patient-new-booking-btn"
              className="px-4 py-2 rounded-full bg-[#141519] text-[#C5F88E] hover:bg-[#2a2c34] text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <CalendarPlus className="w-3.5 h-3.5 shrink-0" />
              <span>Agendar Nova Sessão</span>
            </button>
          )}

          {/* View Switcher */}
          <div
            role="group"
            aria-label="Alternar visualização da agenda"
            className="inline-flex items-center bg-white border border-[#E6E8EF] rounded-full p-1"
          >
            {!isProfessional && (
              <button
                type="button"
                onClick={() => {
                  setRange('proximas');
                  setOnlyB3APending(false);
                }}
                data-testid="agenda-range-proximas"
                aria-pressed={range === 'proximas' && !onlyB3APending}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                  range === 'proximas' && !onlyB3APending
                    ? 'bg-[#141519] text-white'
                    : 'text-[#646874] hover:text-[#141519]'
                }`}
              >
                Próximas
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setRange('dia');
                setOnlyB3APending(false);
              }}
              data-testid="agenda-range-dia"
              aria-pressed={range === 'dia' && !onlyB3APending}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                range === 'dia' && !onlyB3APending
                  ? 'bg-[#141519] text-white'
                  : 'text-[#646874] hover:text-[#141519]'
              }`}
            >
              Dia
            </button>
            <button
              type="button"
              onClick={() => {
                setRange('semana');
                setOnlyB3APending(false);
              }}
              data-testid="agenda-range-semana"
              aria-pressed={range === 'semana' && !onlyB3APending}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                range === 'semana' && !onlyB3APending
                  ? 'bg-[#141519] text-white'
                  : 'text-[#646874] hover:text-[#141519]'
              }`}
            >
              Semana
            </button>
            {isProfessional && (
              <button
                type="button"
                onClick={() => {
                  setRange('disponibilidade');
                  setOnlyB3APending(false);
                }}
                data-testid="agenda-range-disponibilidade"
                aria-pressed={range === 'disponibilidade' && !onlyB3APending}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap inline-flex items-center gap-1.5 ${
                  range === 'disponibilidade' && !onlyB3APending
                    ? 'bg-[#141519] text-[#C5F88E]'
                    : 'text-[#646874] hover:text-[#141519]'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
                <span>Disponibilidade</span>
              </button>
            )}
          </div>

          {/* Filter: Aguardando Conferência B3-A */}
          {range !== 'disponibilidade' && (
            <button
              type="button"
              onClick={() => setOnlyB3APending((prev) => !prev)}
              data-testid="agenda-filter-b3a"
              aria-pressed={onlyB3APending}
              className={`px-4 py-2 rounded-full text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap ${
                onlyB3APending
                  ? 'bg-[#141519] text-[#C5F88E]'
                  : 'bg-white border border-[#E6E8EF] text-[#141519] hover:border-[#141519]'
              }`}
            >
              <Filter className="w-3.5 h-3.5 shrink-0" />
              <span>Conferência B3-A</span>
              <span
                className={`font-mono text-[11px] tabular-nums px-1.5 py-0.5 rounded-full ${
                  onlyB3APending
                    ? 'bg-[#C5F88E] text-[#141519]'
                    : 'bg-[#F7F7FA] text-[#141519]'
                }`}
              >
                {b3aPendingSessions.length}
              </span>
            </button>
          )}
        </div>
      </header>

      <FeedbackBanner message={bannerMessage} onClose={() => setBannerMessage(null)} />

      {/* Professional Pending Reschedule Requests Strip (Single Surface) */}
      {isProfessional &&
        pendingRescheduleSessions.length > 0 &&
        range !== 'disponibilidade' && (
          <section
            data-testid="pro-pending-reschedule-queue"
            aria-label="Solicitações de remarcação pendentes"
            className="bg-white rounded-3xl border border-[#E6E8EF] overflow-hidden"
          >
            <div className="px-6 py-3.5 bg-[#FFF2E2] flex items-center justify-between gap-2">
              <p className="text-xs font-bold text-[#9A3412] flex items-center gap-2">
                <RefreshCw className="w-3.5 h-3.5 shrink-0" />
                <span>
                  Solicitações de Remarcação (&lt;{state.sessionPolicy.cancellationWindowHours}h) aguardando seu aceite
                </span>
              </p>
              <span className="font-mono text-xs font-bold text-[#9A3412] tabular-nums">
                {pendingRescheduleSessions.length}
              </span>
            </div>
            <div className="divide-y divide-[#F0F1F6]">
              {pendingRescheduleSessions.map((session) => {
                const req = session.pendingReschedule!;
                return (
                  <div
                    key={session.id}
                    className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <p className="text-sm font-bold text-[#141519]">
                        {session.patientName}
                      </p>
                      <p className="text-xs text-[#646874]">
                        Original:{' '}
                        <span className="font-mono font-semibold text-[#141519] tabular-nums">
                          {session.dateLabel} · {session.timeLabel}
                        </span>{' '}
                        → Novo horário solicitado:{' '}
                        <span className="font-mono font-bold text-[#5B3FD6] tabular-nums">
                          {req.requestedDateLabel} · {req.requestedTimeLabel}
                        </span>
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        data-testid={`decline-reschedule-${session.id}`}
                        onClick={() => handleRespondReschedule(session.id, 'recusar')}
                        className="px-3.5 py-2 rounded-full bg-[#F7F7FA] hover:bg-[#ECEEF4] text-xs font-semibold text-[#4B4F5C] transition-colors whitespace-nowrap"
                      >
                        Manter Original
                      </button>
                      <button
                        type="button"
                        data-testid={`approve-reschedule-${session.id}`}
                        onClick={() => handleRespondReschedule(session.id, 'aprovar')}
                        className="px-4 py-2 rounded-full bg-[#141519] text-[#C5F88E] hover:bg-[#2a2c34] text-xs font-bold transition-colors whitespace-nowrap"
                      >
                        Aprovar Remarcação
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

      {/* Professional Availability & Quiet Hours View */}
      {isProfessional && range === 'disponibilidade' ? (
        <AvailabilitySettingsPanel onNotify={setBannerMessage} />
      ) : (
        /* 12-Column Single-Surface Agenda Grid */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Main Calendar / Sessions Surface (9 cols) */}
          <section
            aria-label="Grade de agendamentos"
            className="lg:col-span-9 bg-white rounded-3xl border border-[#E6E8EF] overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-[#F0F1F6] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <Calendar className="w-4 h-4 text-[#141519]" />
                <h2 className="font-display font-bold text-base text-[#141519]">
                  {onlyB3APending
                    ? 'Sessões Aguardando Conferência B3-A'
                    : range === 'proximas'
                      ? 'Próximas Sessões Confirmadas'
                      : range === 'dia'
                        ? 'Sexta-feira, 04 de Dezembro de 2026'
                        : 'Semana · 30 Nov – 04 Dez 2026'}
                </h2>
              </div>
              <span className="text-xs text-[#646874] font-mono tabular-nums">
                {onlyB3APending
                  ? `${b3aPendingSessions.length} registro(s)`
                  : range === 'proximas'
                    ? `${upcomingSessions.length} agendada(s)`
                    : range === 'dia'
                      ? `${todaySessions.length} sessão(ões) hoje`
                      : `${sessions.length} sessão(ões) no ciclo`}
              </span>
            </div>

            {onlyB3APending ? (
              /* Filtered B3-A Conference Queue */
              <div className="divide-y divide-[#F0F1F6]">
                {b3aPendingSessions.length === 0 ? (
                  <div className="p-10 text-center space-y-2">
                    <CheckCircle2 className="w-8 h-8 text-[#1E4610] mx-auto" />
                    <p className="font-display font-bold text-base text-[#141519]">
                      Nenhuma sessão aguardando conferência B3-A
                    </p>
                    <p className="text-xs text-[#646874]">
                      Todas as sessões concluídas já tiveram o check-out bilateral confirmado.
                    </p>
                  </div>
                ) : (
                  b3aPendingSessions.map((session) => {
                    const style = getModalityStyle(session.modality);
                    const ModIcon = style.icon;
                    return (
                      <div
                        key={session.id}
                        className="px-6 py-4 hover:bg-[#F7F7FA] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-bold text-[#141519] tabular-nums">
                              {session.dateLabel} · {session.timeLabel}
                            </span>
                            <span className="text-[#D4D7E2]">·</span>
                            <span className="font-display font-bold text-sm text-[#141519]">
                              {isProfessional ? session.patientName : session.professionalName}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 text-[11px] font-semibold ${style.accent}`}
                            >
                              <ModIcon className="w-3 h-3" />
                              <span>{style.shortLabel}</span>
                            </span>
                          </div>
                          <p className="text-xs text-[#646874] truncate">{session.focus}</p>
                          <p className="text-[11px] font-medium text-[#9A3412] inline-flex items-center gap-1">
                            <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              {getSessionStatusLabel(session.status)} · Aguardando conferência bilateral (B3-A)
                            </span>
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => onOpenSession(session.id)}
                          data-testid={`agenda-open-session-${session.id}`}
                          className="px-4 py-2 rounded-full bg-[#141519] text-white text-xs font-semibold hover:bg-[#2a2c34] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap self-start sm:self-center shrink-0"
                        >
                          <span>Conferir na Sala</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            ) : range === 'proximas' ? (
              /* PATIENT UPCOMING SESSIONS LIST (Single Surface, Clean Actions) */
              <div className="divide-y divide-[#F0F1F6]">
                {upcomingSessions.length === 0 ? (
                  <div className="p-10 text-center space-y-3">
                    <Calendar className="w-8 h-8 text-[#9DA3B2] mx-auto" />
                    <div className="space-y-1">
                      <p className="font-display font-bold text-base text-[#141519]">
                        Nenhuma sessão agendada no momento
                      </p>
                      <p className="text-xs text-[#646874]">
                        Escolha um horário disponível na agenda de {state.activeProfessionalName}.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleOpenBooking}
                      className="px-5 py-2.5 rounded-full bg-[#141519] text-[#C5F88E] text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <CalendarPlus className="w-3.5 h-3.5" />
                      <span>Agendar Nova Sessão</span>
                    </button>
                  </div>
                ) : (
                  upcomingSessions.map((session) => {
                    const style = getModalityStyle(session.modality);
                    const ModIcon = style.icon;
                    const canReschedule =
                      session.status === 'agendada' || session.status === 'confirmada';
                    const policyHint = evaluateReschedulePolicy({
                      hoursUntilSession: session.hoursUntilSession,
                      cancellationWindowHours: state.sessionPolicy.cancellationWindowHours,
                      professionalName: session.professionalName,
                    });

                    return (
                      <div
                        key={session.id}
                        data-testid={`upcoming-session-row-${session.id}`}
                        className="px-6 py-4 hover:bg-[#FAFAFC] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="min-w-0 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-bold text-[#141519] bg-[#F7F7FA] px-2.5 py-1 rounded-full tabular-nums">
                              {session.dateLabel} · {session.timeLabel}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 text-[11px] font-semibold ${style.accent}`}
                            >
                              <ModIcon className="w-3.5 h-3.5" />
                              <span>{getSessionModalityLabel(session.modality)}</span>
                            </span>
                            <span className="text-[11px] font-medium text-[#646874]">
                              · {getSessionStatusLabel(session.status)} ·{' '}
                              <span className="font-mono tabular-nums">
                                {session.contractedMinutes} min
                              </span>
                            </span>
                          </div>

                          <p className="font-display font-bold text-sm text-[#141519]">
                            {session.professionalName}
                          </p>
                          <p className="text-xs text-[#646874] truncate">{session.focus}</p>

                          {session.pendingReschedule?.status === 'aguardando_aceite' ? (
                            <p
                              data-testid={`pending-reschedule-badge-${session.id}`}
                              className="text-[11px] font-semibold text-[#9A3412] bg-[#FFF2E2] px-3 py-1 rounded-full inline-flex items-center gap-1.5"
                            >
                              <RefreshCw className="w-3 h-3 shrink-0" />
                              <span>
                                Remarcação solicitada para {session.pendingReschedule.requestedDateLabel} às{' '}
                                {session.pendingReschedule.requestedTimeLabel} · Aguardando aceite
                              </span>
                            </p>
                          ) : session.rescheduledFromLabel ? (
                            <p className="text-[11px] font-semibold text-[#1E4610] bg-[#EAFAD8] px-3 py-1 rounded-full inline-flex items-center gap-1.5">
                              <CheckCircle2 className="w-3 h-3 shrink-0" />
                              <span>Remarcada de {session.rescheduledFromLabel}</span>
                            </p>
                          ) : (
                            <p className="text-[11px] text-[#646874]">
                              {policyHint.isFreeReschedule
                                ? `Remarcação gratuita disponível (≥ ${policyHint.cancellationWindowHours}h de antecedência)`
                                : `Menos de ${policyHint.cancellationWindowHours}h · remarcação sujeita a aceite`}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {canReschedule && (
                            <button
                              type="button"
                              onClick={() => handleOpenReschedule(session)}
                              data-testid={`reschedule-session-${session.id}`}
                              className="px-3.5 py-2 rounded-full bg-[#F7F7FA] hover:bg-[#ECEEF4] text-[#141519] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                              <span>Remarcar Horário</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onOpenSession(session.id)}
                            data-testid={`agenda-open-session-${session.id}`}
                            className="px-4 py-2 rounded-full bg-[#141519] text-white hover:bg-[#2a2c34] text-xs font-semibold inline-flex items-center gap-1 transition-colors whitespace-nowrap"
                          >
                            <span>Abrir Sala</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            ) : range === 'dia' ? (
              /* DAY VIEW: Time Grid (Single Surface, hairline dividers) */
              <div>
                <div className="divide-y divide-[#F0F1F6]">
                  {dayHours.map((hour) => {
                    const matched = todaySessions.filter((s) => s.timeLabel === hour);
                    return (
                      <div key={hour} className="flex items-stretch min-h-[76px]">
                        <div className="w-20 sm:w-24 px-4 py-4 shrink-0 border-r border-[#F0F1F6] flex items-start justify-end">
                          <span className="font-mono text-xs font-semibold text-[#646874] tabular-nums">
                            {hour}
                          </span>
                        </div>

                        <div className="flex-1 p-2.5 sm:p-3 flex flex-col justify-center">
                          {matched.length === 0 ? (
                            <p className="text-xs text-[#9DA3B2] px-2">Horário livre</p>
                          ) : (
                            <div className="space-y-2">
                              {matched.map((session) => {
                                const style = getModalityStyle(session.modality);
                                const ModIcon = style.icon;
                                const acc = getAccount(session.patientId);
                                const canPatientReschedule =
                                  !isProfessional &&
                                  (session.status === 'agendada' ||
                                    session.status === 'confirmada');

                                return (
                                  <div
                                    key={session.id}
                                    className={`w-full rounded-2xl px-4 py-3.5 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${style.bg}`}
                                  >
                                    <button
                                      type="button"
                                      onClick={() => onOpenSession(session.id)}
                                      className="min-w-0 space-y-1 text-left flex-1"
                                    >
                                      <div className="flex flex-wrap items-center gap-2">
                                        <span className="font-display font-bold text-sm text-[#141519]">
                                          {isProfessional
                                            ? session.patientName
                                            : session.professionalName}
                                        </span>
                                        <span
                                          className={`inline-flex items-center gap-1 text-[11px] font-semibold ${style.accent}`}
                                        >
                                          <ModIcon className="w-3.5 h-3.5" />
                                          <span>{getSessionModalityLabel(session.modality)}</span>
                                        </span>
                                        <span className="text-[11px] font-medium text-[#4B4F5C]">
                                          · {getSessionStatusLabel(session.status)}
                                        </span>
                                      </div>

                                      <p className="text-xs text-[#4B4F5C] truncate">
                                        {session.focus}
                                      </p>

                                      <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono text-[#646874] tabular-nums">
                                        <span>{session.contractedMinutes} min contratados</span>
                                        {acc && (
                                          <span>
                                            Banco: {formatSignedMinutes(acc.minuteBankDelta)}
                                          </span>
                                        )}
                                      </div>
                                    </button>

                                    <div className="flex items-center gap-2 self-start sm:self-center shrink-0">
                                      {canPatientReschedule && (
                                        <button
                                          type="button"
                                          onClick={() => handleOpenReschedule(session)}
                                          data-testid={`reschedule-session-${session.id}`}
                                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white/90 hover:bg-white text-[#141519] text-xs font-semibold whitespace-nowrap transition-colors"
                                        >
                                          <RefreshCw className="w-3 h-3" />
                                          <span>Remarcar</span>
                                        </button>
                                      )}
                                      <button
                                        type="button"
                                        onClick={() => onOpenSession(session.id)}
                                        data-testid={`agenda-open-session-${session.id}`}
                                        className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-[#141519] text-white text-xs font-semibold whitespace-nowrap hover:bg-[#2a2c34] transition-colors"
                                      >
                                        <span>Abrir Sala</span>
                                        <ChevronRight className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Future self-scheduled sessions (dates after today) */}
                {futureNonTodaySessions.length > 0 && (
                  <div className="border-t border-[#F0F1F6]">
                    <div className="px-6 py-3 bg-[#FAFAFC] flex items-center justify-between">
                      <p className="text-xs font-bold text-[#141519]">
                        Próximas Datas Agendadas ({futureNonTodaySessions.length})
                      </p>
                      <span className="text-[11px] text-[#646874]">
                        Autoagendamento &amp; remarcações
                      </span>
                    </div>
                    <div className="divide-y divide-[#F0F1F6]">
                      {futureNonTodaySessions.map((session) => (
                        <div
                          key={session.id}
                          className="px-6 py-3.5 hover:bg-[#F7F7FA] flex flex-wrap items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-[#141519]">
                              <span className="font-mono tabular-nums">
                                {session.dateLabel} · {session.timeLabel}
                              </span>{' '}
                              — {isProfessional ? session.patientName : session.professionalName}
                            </p>
                            <p className="text-[11px] text-[#646874] truncate">
                              {getSessionModalityLabel(session.modality)} · {session.focus}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onOpenSession(session.id)}
                            className="px-3.5 py-1.5 rounded-full bg-[#141519] text-white text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap"
                          >
                            <span>Abrir</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* WEEK VIEW: 5-Column Clean Calendar Strip (Single Surface, hairline dividers) */
              <div>
                <div className="grid grid-cols-1 md:grid-cols-5 divide-y md:divide-y-0 md:divide-x divide-[#F0F1F6]">
                  {WEEK_COLUMNS.map((col) => {
                    const colSessions = sessions.filter((s) =>
                      col.dateLabels.includes(s.dateLabel),
                    );
                    const isTodayCol = col.key === 'sex';
                    return (
                      <div key={col.key} className="min-h-[300px] flex flex-col">
                        <div
                          className={`px-3.5 py-3 border-b border-[#F0F1F6] flex items-center justify-between ${
                            isTodayCol ? 'bg-[#141519] text-white' : 'bg-[#FAFAFC] text-[#141519]'
                          }`}
                        >
                          <span className="text-xs font-semibold">{col.weekday}</span>
                          <span
                            className={`font-mono text-xs font-bold tabular-nums ${
                              isTodayCol ? 'text-[#C5F88E]' : 'text-[#646874]'
                            }`}
                          >
                            {col.dayNum}
                          </span>
                        </div>

                        <div className="p-2.5 space-y-2 flex-1">
                          {colSessions.length === 0 ? (
                            <p className="text-[11px] text-[#9DA3B2] px-1.5 py-2">
                              Sem atendimentos
                            </p>
                          ) : (
                            colSessions.map((session) => {
                              const style = getModalityStyle(session.modality);
                              const ModIcon = style.icon;
                              const pendingB3A = isAwaitingB3AConference(session);
                              return (
                                <button
                                  key={session.id}
                                  type="button"
                                  onClick={() => onOpenSession(session.id)}
                                  data-testid={`agenda-week-session-${session.id}`}
                                  className={`w-full text-left rounded-2xl p-3 transition-colors space-y-1.5 ${style.bg}`}
                                >
                                  <div className="flex items-center justify-between gap-1">
                                    <span className="font-mono text-[11px] font-bold text-[#141519] tabular-nums">
                                      {session.timeLabel}
                                    </span>
                                    <ModIcon className={`w-3.5 h-3.5 ${style.accent} shrink-0`} />
                                  </div>
                                  <p className="font-display font-bold text-xs text-[#141519] truncate">
                                    {isProfessional ? session.patientName : session.professionalName}
                                  </p>
                                  <p className="text-[11px] text-[#4B4F5C] line-clamp-2 leading-snug">
                                    {session.focus}
                                  </p>
                                  <div className="flex items-center justify-between pt-0.5 text-[10px] font-semibold">
                                    <span className="text-[#4B4F5C]">
                                      {getSessionStatusLabel(session.status)}
                                    </span>
                                    {pendingB3A && (
                                      <span className="text-[#9A3412]">B3-A</span>
                                    )}
                                  </div>
                                </button>
                              );
                            })
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {futureNonTodaySessions.length > 0 && (
                  <div className="border-t border-[#F0F1F6]">
                    <div className="px-6 py-3 bg-[#FAFAFC] flex items-center justify-between">
                      <p className="text-xs font-bold text-[#141519]">
                        Próxima Semana · Sessões Confirmadas ({futureNonTodaySessions.length})
                      </p>
                    </div>
                    <div className="divide-y divide-[#F0F1F6]">
                      {futureNonTodaySessions.map((session) => (
                        <div
                          key={session.id}
                          className="px-6 py-3.5 hover:bg-[#F7F7FA] flex flex-wrap items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-[#141519]">
                              <span className="font-mono tabular-nums">
                                {session.dateLabel} · {session.timeLabel}
                              </span>{' '}
                              — {isProfessional ? session.patientName : session.professionalName}
                            </p>
                            <p className="text-[11px] text-[#646874] truncate">
                              {getSessionModalityLabel(session.modality)} · {session.focus}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onOpenSession(session.id)}
                            className="px-3.5 py-1.5 rounded-full bg-[#141519] text-white text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap"
                          >
                            <span>Abrir</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Right Column: Modality, Rules & Recent History (3 cols, single surface) */}
          <aside className="lg:col-span-3 bg-white rounded-3xl border border-[#E6E8EF] p-5 space-y-5">
            <div>
              <p className="text-xs font-medium text-[#646874]">Resumo da Agenda</p>
              <h2 className="font-display font-bold text-base text-[#141519] mt-0.5">
                Modalidades Ativas
              </h2>
            </div>

            <div className="space-y-2.5">
              <div className="rounded-2xl bg-[#EFECFF] px-4 py-3 flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#2D205F]">
                  <Video className="w-4 h-4 text-[#5B3FD6]" />
                  <span>Online · Vídeo</span>
                </span>
                <span className="font-mono font-bold text-sm text-[#141519] tabular-nums">
                  {modalityCounts.video}
                </span>
              </div>

              <div className="rounded-2xl bg-[#FFF2E2] px-4 py-3 flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#9A3412]">
                  <PhoneCall className="w-4 h-4 text-[#9A3412]" />
                  <span>Online · Áudio</span>
                </span>
                <span className="font-mono font-bold text-sm text-[#141519] tabular-nums">
                  {modalityCounts.audio}
                </span>
              </div>

              <div className="rounded-2xl bg-[#EAFAD8] px-4 py-3 flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#1E4610]">
                  <Building2 className="w-4 h-4 text-[#1E4610]" />
                  <span>Presencial</span>
                </span>
                <span className="font-mono font-bold text-sm text-[#141519] tabular-nums">
                  {modalityCounts.presencial}
                </span>
              </div>
            </div>

            {/* Live Policy & Quiet Hours Summary (synced from Professional Availability) */}
            <div className="pt-4 border-t border-[#F0F1F6] space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="font-display font-bold text-xs uppercase tracking-wide text-[#646874]">
                  Regras &amp; Expediente
                </h3>
                <Moon className="w-3.5 h-3.5 text-[#5B3FD6]" />
              </div>
              <div className="rounded-2xl bg-[#F7F7FA] p-3.5 space-y-1.5 text-[11px] text-[#4B4F5C]">
                <p>
                  Duração padrão:{' '}
                  <strong className="font-mono text-[#141519] tabular-nums">
                    {state.availabilityConfig.sessionDurationMinutes} min
                  </strong>
                </p>
                <p>
                  Remarcação gratuita:{' '}
                  <strong className="font-mono text-[#141519] tabular-nums">
                    ≥ {state.sessionPolicy.cancellationWindowHours}h antes
                  </strong>
                </p>
                <p>
                  Expediente Chat:{' '}
                  <strong className="text-[#141519]">{quietStatus.officeHoursLabel}</strong>
                </p>
              </div>
              {isProfessional && (
                <button
                  type="button"
                  onClick={() => setRange('disponibilidade')}
                  className="w-full py-2 px-3 rounded-full bg-[#F7F7FA] hover:bg-[#ECEEF4] text-xs font-semibold text-[#141519] transition-colors inline-flex items-center justify-center gap-1.5"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>Configurar Grade &amp; Expediente</span>
                </button>
              )}
            </div>

            <div className="pt-4 border-t border-[#F0F1F6] space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display font-bold text-xs uppercase tracking-wide text-[#646874]">
                  Histórico Recente
                </h3>
                <Clock className="w-3.5 h-3.5 text-[#646874]" />
              </div>

              <div className="divide-y divide-[#F0F1F6]">
                {sessions
                  .filter((s) => s.status === 'concluida' || s.status === 'falta')
                  .slice(0, 4)
                  .map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => onOpenSession(s.id)}
                      className="w-full text-left py-2.5 first:pt-0 last:pb-0 hover:bg-[#F7F7FA] rounded-xl px-1.5 -mx-1.5 transition-colors flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#141519] truncate">
                          {isProfessional ? s.patientName : s.professionalName}
                        </p>
                        <p className="text-[11px] text-[#646874] font-mono tabular-nums">
                          {s.dateLabel} · {getSessionStatusLabel(s.status)}
                        </p>
                      </div>
                      <ChevronRight className="w-3.5 h-3.5 text-[#9DA3B2] shrink-0" />
                    </button>
                  ))}
              </div>

              {isProfessional && onOpenPatientRecord && todaySessions[0] && (
                <button
                  type="button"
                  onClick={() => onOpenPatientRecord(todaySessions[0].patientId)}
                  className="w-full py-2.5 px-4 rounded-full bg-[#F7F7FA] hover:bg-[#ECEEF4] text-xs font-semibold text-[#141519] transition-colors"
                >
                  Abrir Prontuário de {todaySessions[0].patientName.split(' ')[0]}
                </button>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* Patient Self-Scheduling / Rescheduling Modal */}
      {!isProfessional && (
        <PatientSelfScheduleModal
          open={scheduleModal.open}
          mode={scheduleModal.mode}
          targetSession={scheduleModal.targetSession}
          onClose={() =>
            setScheduleModal((prev) => ({ ...prev, open: false, targetSession: null }))
          }
          onSuccess={(msg) => setBannerMessage(msg)}
        />
      )}
    </div>
  );
}
