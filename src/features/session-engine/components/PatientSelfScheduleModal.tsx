import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Info,
  PhoneCall,
  RefreshCw,
  Video,
  X,
} from 'lucide-react';
import { usePersonappData } from '@/src/app/PersonappContext';
import type { ClinicalSessionRecord, SessionModality } from '@/src/entities';
import {
  evaluateReschedulePolicy,
  generateAvailableTimeSlots,
  generateBookableDates,
} from '@/packages/core/src/index';
import { formatCurrencyBRL } from '@/packages/utils/src/index';

interface PatientSelfScheduleModalProps {
  open: boolean;
  mode: 'book' | 'reschedule';
  targetSession?: ClinicalSessionRecord | null;
  onClose: () => void;
  onSuccess: (message: string) => void;
}

const MODALITIES: Array<{
  id: SessionModality;
  label: string;
  sublabel: string;
  icon: typeof Video;
  tint: string;
}> = [
  {
    id: 'online_video',
    label: 'Online · Vídeo',
    sublabel: 'Sala criptografada',
    icon: Video,
    tint: 'text-[#5B3FD6]',
  },
  {
    id: 'online_audio',
    label: 'Online · Áudio',
    sublabel: 'Chamada de voz',
    icon: PhoneCall,
    tint: 'text-[#9A3412]',
  },
  {
    id: 'presencial',
    label: 'Presencial',
    sublabel: 'Consultório',
    icon: Building2,
    tint: 'text-[#1E4610]',
  },
];

export function PatientSelfScheduleModal({
  open,
  mode,
  targetSession,
  onClose,
  onSuccess,
}: PatientSelfScheduleModalProps) {
  const {
    state,
    bookSelfScheduledSession,
    rescheduleClinicalSession,
  } = usePersonappData();

  const config = state.availabilityConfig;
  const policy = state.sessionPolicy;
  const account = useMemo(
    () => state.patientSessionAccounts.find((a) => a.patientId === state.patient.id),
    [state.patientSessionAccounts, state.patient.id],
  );

  const bookableDates = useMemo(
    () => generateBookableDates(config, 14),
    [config],
  );

  const [selectedIsoDate, setSelectedIsoDate] = useState<string>('');
  const [selectedTime, setSelectedTime] = useState<string>('');
  const [modality, setModality] = useState<SessionModality>('online_video');
  const [focusNote, setFocusNote] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Pick first date that has at least 1 free slot by default when opening
  useEffect(() => {
    if (!open) return;
    setErrorMsg(null);
    setSelectedTime('');
    setFocusNote('');
    if (mode === 'reschedule' && targetSession) {
      setModality(targetSession.modality);
    } else {
      setModality('online_video');
    }

    const firstDateWithOpenSlot =
      bookableDates.find((d) => {
        const slots = generateAvailableTimeSlots({
          config,
          dateOption: d,
          existingSessions: state.clinicalSessions,
          excludeSessionId: targetSession?.id,
        });
        return slots.some((s) => !s.occupied);
      }) ?? bookableDates[0];

    if (firstDateWithOpenSlot) {
      setSelectedIsoDate(firstDateWithOpenSlot.isoDate);
    }
  }, [open, mode, targetSession, bookableDates, config, state.clinicalSessions]);

  const selectedDateOption = useMemo(
    () => bookableDates.find((d) => d.isoDate === selectedIsoDate) ?? bookableDates[0],
    [bookableDates, selectedIsoDate],
  );

  const slotsForSelectedDate = useMemo(() => {
    if (!selectedDateOption) return [];
    return generateAvailableTimeSlots({
      config,
      dateOption: selectedDateOption,
      existingSessions: state.clinicalSessions,
      excludeSessionId: targetSession?.id,
    });
  }, [config, selectedDateOption, state.clinicalSessions, targetSession?.id]);

  const morningSlots = useMemo(
    () => slotsForSelectedDate.filter((s) => s.period === 'manha'),
    [slotsForSelectedDate],
  );
  const afternoonSlots = useMemo(
    () => slotsForSelectedDate.filter((s) => s.period === 'tarde'),
    [slotsForSelectedDate],
  );

  const selectedSlotObj = useMemo(
    () => slotsForSelectedDate.find((s) => s.timeLabel === selectedTime && !s.occupied),
    [slotsForSelectedDate, selectedTime],
  );

  const rescheduleEval = useMemo(() => {
    if (mode !== 'reschedule' || !targetSession) return null;
    return evaluateReschedulePolicy({
      hoursUntilSession: targetSession.hoursUntilSession,
      cancellationWindowHours: policy.cancellationWindowHours,
      professionalName: targetSession.professionalName,
    });
  }, [mode, targetSession, policy.cancellationWindowHours]);

  if (!open) return null;

  const usesPackage = Boolean(
    account && account.billingMode === 'pacote' && account.packageRemainingCredits > 0,
  );

  const handleConfirm = () => {
    if (!selectedDateOption || !selectedSlotObj) {
      setErrorMsg('Escolha uma data e um horário disponível para continuar.');
      return;
    }

    if (mode === 'book') {
      const result = bookSelfScheduledSession({
        patientId: state.patient.id,
        dateLabel: selectedDateOption.dateLabel,
        timeLabel: selectedSlotObj.timeLabel,
        hoursUntilSession: selectedSlotObj.hoursFromAnchor,
        modality,
        focus: focusNote,
      });

      if (!result.ok) {
        setErrorMsg(result.reason ?? 'Não foi possível concluir o agendamento.');
        return;
      }

      onSuccess(
        `Sessão agendada para ${selectedDateOption.dateLabel} às ${selectedSlotObj.timeLabel} · ${result.billingNotice}.`,
      );
      onClose();
      return;
    }

    if (mode === 'reschedule' && targetSession) {
      const result = rescheduleClinicalSession({
        sessionId: targetSession.id,
        newDateLabel: selectedDateOption.dateLabel,
        newTimeLabel: selectedSlotObj.timeLabel,
        newHoursUntilSession: selectedSlotObj.hoursFromAnchor,
      });

      if (!result.ok) {
        setErrorMsg(result.summary);
        return;
      }

      onSuccess(result.summary);
      onClose();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={mode === 'book' ? 'Agendar nova sessão' : 'Remarcar horário da sessão'}
      data-testid="patient-self-schedule-modal"
      className="fixed inset-0 z-50 bg-[#141519]/50 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="bg-white rounded-3xl border border-[#E6E8EF] w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="px-6 py-5 border-b border-[#F0F1F6] flex items-start justify-between gap-4 shrink-0">
          <div className="space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#5B3FD6] flex items-center gap-1.5">
              {mode === 'book' ? (
                <>
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Autoagendamento · Disponibilidade em Tempo Real</span>
                </>
              ) : (
                <>
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Remarcar Horário</span>
                </>
              )}
            </p>
            <h2 className="font-display font-extrabold text-xl text-[#141519]">
              {mode === 'book'
                ? `Agendar com ${state.activeProfessionalName}`
                : `Novo horário para ${targetSession?.dateLabel} · ${targetSession?.timeLabel}`}
            </h2>
            <p className="text-xs text-[#646874]">
              Sessão de{' '}
              <span className="font-mono font-semibold text-[#141519] tabular-nums">
                {config.sessionDurationMinutes} min
              </span>{' '}
              · Antecedência mínima para remarcação gratuita:{' '}
              <span className="font-mono font-semibold text-[#141519] tabular-nums">
                {policy.cancellationWindowHours}h
              </span>
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela de agendamento"
            className="w-9 h-9 rounded-full bg-[#F7F7FA] hover:bg-[#ECEEF4] text-[#4B4F5C] hover:text-[#141519] flex items-center justify-center transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {/* Transparent Rule / Billing Notice Strip (borderless soft surface) */}
          {mode === 'reschedule' && rescheduleEval ? (
            <div
              data-testid="reschedule-policy-notice"
              className={`rounded-2xl p-4 flex items-start gap-3 ${
                rescheduleEval.isFreeReschedule
                  ? 'bg-[#EAFAD8] text-[#1E4610]'
                  : 'bg-[#FFF2E2] text-[#9A3412]'
              }`}
            >
              {rescheduleEval.isFreeReschedule ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <Info className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <div className="space-y-0.5">
                <p className="text-xs font-bold">{rescheduleEval.badgeLabel}</p>
                <p className="text-xs leading-relaxed opacity-90">
                  {rescheduleEval.summaryLabel}
                </p>
              </div>
            </div>
          ) : (
            <div
              data-testid="booking-billing-notice"
              className={`rounded-2xl p-4 flex items-start gap-3 ${
                usesPackage
                  ? 'bg-[#EAFAD8] text-[#1E4610]'
                  : 'bg-[#EFECFF] text-[#2D205F]'
              }`}
            >
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <p className="text-xs font-bold">
                  {usesPackage
                    ? `${account?.packageName ?? 'Pacote Ativo'} · ${account?.packageRemainingCredits}/${account?.packageTotalCredits} créditos disponíveis`
                    : `Sessão Avulsa · ${formatCurrencyBRL(account?.sessionPrice ?? 240)}`}
                </p>
                <p className="text-xs leading-relaxed opacity-90">
                  {usesPackage
                    ? 'Ao confirmar, 1 crédito do seu pacote será reservado automaticamente. Remarcação gratuita com pelo menos ' +
                      `${policy.cancellationWindowHours}h de antecedência.`
                    : 'Um lançamento avulso pendente será registrado na sua Carteira de Saúde para pagamento direto.'}
                </p>
              </div>
            </div>
          )}

          {/* Step 1: Escolher Data */}
          <div className="space-y-2.5">
            <p className="text-xs font-bold text-[#141519]">
              1. Escolha a data disponível
            </p>
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {bookableDates.map((d) => {
                const isSelected = d.isoDate === selectedDateOption?.isoDate;
                return (
                  <button
                    key={d.isoDate}
                    type="button"
                    data-testid={`schedule-date-${d.isoDate}`}
                    onClick={() => {
                      setSelectedIsoDate(d.isoDate);
                      setSelectedTime('');
                      setErrorMsg(null);
                    }}
                    className={`px-3.5 py-2.5 rounded-2xl text-left transition-colors shrink-0 min-w-[92px] ${
                      isSelected
                        ? 'bg-[#141519] text-white'
                        : 'bg-[#F7F7FA] text-[#141519] hover:bg-[#ECEEF4]'
                    }`}
                  >
                    <p
                      className={`text-[10px] font-semibold uppercase tracking-wide ${
                        isSelected ? 'text-[#C5F88E]' : 'text-[#646874]'
                      }`}
                    >
                      {d.isToday ? 'Hoje' : d.weekdayShort}
                    </p>
                    <p className="font-mono text-xs font-bold tabular-nums mt-0.5">
                      {d.shortDateLabel}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 2: Escolher Horário Livre */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold text-[#141519]">
                2. Selecione um horário livre
              </p>
              {selectedDateOption && (
                <span className="text-[11px] text-[#646874]">
                  {selectedDateOption.weekdayFull}, {selectedDateOption.dateLabel}
                </span>
              )}
            </div>

            {slotsForSelectedDate.length === 0 ? (
              <div className="rounded-2xl bg-[#F7F7FA] p-5 text-center space-y-1">
                <Clock className="w-5 h-5 text-[#9DA3B2] mx-auto" />
                <p className="text-xs font-semibold text-[#141519]">
                  Sem horários restantes para esta data
                </p>
                <p className="text-[11px] text-[#646874]">
                  Selecione outro dia disponível na barra acima.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {morningSlots.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-semibold text-[#646874]">Manhã</p>
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                      {morningSlots.map((slot) => {
                        const isSelected = selectedTime === slot.timeLabel && !slot.occupied;
                        return (
                          <button
                            key={slot.timeLabel}
                            type="button"
                            disabled={slot.occupied}
                            data-testid={`schedule-slot-${slot.timeLabel}`}
                            onClick={() => {
                              setSelectedTime(slot.timeLabel);
                              setErrorMsg(null);
                            }}
                            className={`py-2.5 px-3 rounded-2xl font-mono text-xs font-bold tabular-nums transition-colors ${
                              slot.occupied
                                ? 'bg-[#F7F7FA] text-[#B4B9C6] line-through cursor-not-allowed'
                                : isSelected
                                  ? 'bg-[#141519] text-[#C5F88E]'
                                  : 'bg-[#F7F7FA] text-[#141519] hover:bg-[#EFECFF] hover:text-[#5B3FD6]'
                            }`}
                          >
                            {slot.timeLabel}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {afternoonSlots.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-semibold text-[#646874]">Tarde</p>
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                      {afternoonSlots.map((slot) => {
                        const isSelected = selectedTime === slot.timeLabel && !slot.occupied;
                        return (
                          <button
                            key={slot.timeLabel}
                            type="button"
                            disabled={slot.occupied}
                            data-testid={`schedule-slot-${slot.timeLabel}`}
                            onClick={() => {
                              setSelectedTime(slot.timeLabel);
                              setErrorMsg(null);
                            }}
                            className={`py-2.5 px-3 rounded-2xl font-mono text-xs font-bold tabular-nums transition-colors ${
                              slot.occupied
                                ? 'bg-[#F7F7FA] text-[#B4B9C6] line-through cursor-not-allowed'
                                : isSelected
                                  ? 'bg-[#141519] text-[#C5F88E]'
                                  : 'bg-[#F7F7FA] text-[#141519] hover:bg-[#EFECFF] hover:text-[#5B3FD6]'
                            }`}
                          >
                            {slot.timeLabel}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Step 3: Modalidade (Book Mode) */}
          {mode === 'book' && (
            <div className="space-y-3">
              <p className="text-xs font-bold text-[#141519]">
                3. Modalidade do atendimento
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {MODALITIES.map((opt) => {
                  const Icon = opt.icon;
                  const active = modality === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      data-testid={`schedule-modality-${opt.id}`}
                      onClick={() => setModality(opt.id)}
                      className={`rounded-2xl p-3.5 text-left transition-colors flex items-center gap-3 ${
                        active
                          ? 'bg-[#141519] text-white'
                          : 'bg-[#F7F7FA] text-[#141519] hover:bg-[#ECEEF4]'
                      }`}
                    >
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          active ? 'text-[#C5F88E]' : opt.tint
                        }`}
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold truncate">{opt.label}</p>
                        <p
                          className={`text-[10px] truncate ${
                            active ? 'text-[#D4D7E2]' : 'text-[#646874]'
                          }`}
                        >
                          {opt.sublabel}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="booking-focus-note"
                  className="text-[11px] font-semibold text-[#646874]"
                >
                  Tema ou objetivo para esta sessão (opcional)
                </label>
                <input
                  id="booking-focus-note"
                  type="text"
                  value={focusNote}
                  onChange={(e) => setFocusNote(e.target.value)}
                  placeholder="Ex: Rotina de sono, manejo de ansiedade na semana..."
                  className="w-full rounded-2xl bg-[#F7F7FA] px-4 py-2.5 text-xs text-[#141519] placeholder:text-[#9DA3B2] focus:outline-none focus:ring-2 focus:ring-[#141519]"
                />
              </div>
            </div>
          )}

          {errorMsg && (
            <p className="text-xs font-semibold text-[#B91C1C] bg-[#FEF2F2] rounded-2xl px-4 py-3">
              {errorMsg}
            </p>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-[#F0F1F6] bg-[#FAFAFC] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-[#646874]">
            {selectedDateOption && selectedSlotObj ? (
              <span className="font-mono font-semibold text-[#141519] tabular-nums">
                {selectedDateOption.dateLabel} · {selectedSlotObj.timeLabel}–
                {selectedSlotObj.endTimeLabel}
              </span>
            ) : (
              <span>Selecione data e horário acima</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-full bg-white text-xs font-semibold text-[#646874] hover:text-[#141519] transition-colors"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              disabled={!selectedSlotObj}
              data-testid="confirm-self-schedule-btn"
              className="px-5 py-2.5 rounded-full bg-[#141519] text-[#C5F88E] text-xs font-bold hover:bg-[#2a2c34] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
            >
              {mode === 'book'
                ? 'Confirmar Agendamento'
                : rescheduleEval?.isFreeReschedule
                  ? 'Confirmar Remarcação Gratuita'
                  : 'Solicitar Remarcação'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
