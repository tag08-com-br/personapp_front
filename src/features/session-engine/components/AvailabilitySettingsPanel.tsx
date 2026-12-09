import React, { useMemo } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  Clock,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
} from 'lucide-react';
import { usePersonappData } from '@/src/app/PersonappContext';
import type { WeekdayKey } from '@/src/entities';
import {
  WEEKDAY_ORDER,
  countDailyAndWeeklySlots,
  evaluateQuietHoursStatus,
  formatActiveDaysLabel,
  generateAvailableTimeSlots,
  generateBookableDates,
} from '@/packages/core/src/index';

interface AvailabilitySettingsPanelProps {
  onNotify?: (message: string) => void;
}

export function AvailabilitySettingsPanel({ onNotify }: AvailabilitySettingsPanelProps) {
  const {
    state,
    updateAvailabilityConfig,
    updateSessionPolicy,
    toggleSmartChatOutOfOffice,
  } = usePersonappData();

  const config = state.availabilityConfig;
  const policy = state.sessionPolicy;

  const slotCounts = useMemo(() => countDailyAndWeeklySlots(config), [config]);

  const previewSlots = useMemo(() => {
    const dates = generateBookableDates(config, 14);
    const sampleDate = dates.find((d) => !d.isToday) ?? dates[0];
    if (!sampleDate) return [];
    return generateAvailableTimeSlots({
      config,
      dateOption: sampleDate,
      existingSessions: [],
    });
  }, [config]);

  const quietStatus = useMemo(
    () =>
      evaluateQuietHoursStatus({
        config,
        manualOutOfOffice: state.smartChatOutOfOffice,
        professionalName: state.activeProfessionalName,
      }),
    [config, state.smartChatOutOfOffice, state.activeProfessionalName],
  );

  const handleToggleDay = (dayKey: WeekdayKey) => {
    const exists = config.activeDays.includes(dayKey);
    if (exists && config.activeDays.length === 1) {
      onNotify?.('Mantenha pelo menos 1 dia ativo na grade semanal.');
      return;
    }
    const nextDays = exists
      ? config.activeDays.filter((d) => d !== dayKey)
      : WEEKDAY_ORDER.map((w) => w.key).filter(
          (k) => config.activeDays.includes(k) || k === dayKey,
        );
    updateAvailabilityConfig({ activeDays: nextDays });
    onNotify?.(`Dias ativos atualizados: ${formatActiveDaysLabel(nextDays)}.`);
  };

  return (
    <div
      data-testid="availability-settings-panel"
      className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
    >
      {/* Left 7 cols: Grade Semanal, Faixas de Horário, Duração & Intervalo */}
      <section
        aria-label="Grade semanal de atendimento"
        className="lg:col-span-7 bg-white rounded-3xl border border-[#E6E8EF] p-6 space-y-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#EFECFF] text-[#5B3FD6] flex items-center justify-center shrink-0">
              <CalendarClock className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display font-bold text-base text-[#141519]">
                Grade Semanal de Atendimento
              </h2>
              <p className="text-xs text-[#646874]">
                Os horários configurados aqui alimentam em tempo real o autoagendamento do paciente.
              </p>
            </div>
          </div>

          <span
            data-testid="availability-slot-capacity"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#EAFAD8] text-[#1E4610] font-mono text-xs font-bold tabular-nums self-start sm:self-center shrink-0"
          >
            <span>{slotCounts.perDay} vagas/dia</span>
            <span>·</span>
            <span>{slotCounts.perWeek}/sem</span>
          </span>
        </div>

        {/* Dias Ativos (Seg a Sáb) */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-[#141519]">
              Dias disponíveis para atendimento (Seg a Sáb)
            </p>
            <span className="text-[11px] font-medium text-[#646874]">
              {formatActiveDaysLabel(config.activeDays)}
            </span>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {WEEKDAY_ORDER.map((day) => {
              const active = config.activeDays.includes(day.key);
              return (
                <button
                  key={day.key}
                  type="button"
                  onClick={() => handleToggleDay(day.key)}
                  data-testid={`availability-day-${day.key}`}
                  aria-pressed={active}
                  className={`py-2.5 rounded-full text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-[#141519] text-[#C5F88E]'
                      : 'bg-[#F7F7FA] text-[#646874] hover:bg-[#ECEEF4] hover:text-[#141519]'
                  }`}
                >
                  {day.shortLabel}
                </button>
              );
            })}
          </div>
        </div>

        {/* Faixas de Horário (Manhã & Tarde) — clean hairline divide, zero nested borders */}
        <div className="divide-y divide-[#F0F1F6] border-t border-[#F0F1F6]">
          {/* Manhã */}
          <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                role="switch"
                aria-checked={config.morningWindow.enabled}
                data-testid="toggle-morning-window"
                onClick={() =>
                  updateAvailabilityConfig({
                    morningWindow: {
                      ...config.morningWindow,
                      enabled: !config.morningWindow.enabled,
                    },
                  })
                }
                className={`w-10 h-6 rounded-full transition-colors p-0.5 flex items-center shrink-0 ${
                  config.morningWindow.enabled ? 'bg-[#141519] justify-end' : 'bg-[#D4D7E2] justify-start'
                }`}
              >
                <span className="w-5 h-5 rounded-full bg-white shadow-sm block" />
              </button>
              <div>
                <p className="text-sm font-semibold text-[#141519] flex items-center gap-1.5">
                  <Sun className="w-3.5 h-3.5 text-[#D97706]" />
                  <span>Turno da Manhã</span>
                </p>
                <p className="text-[11px] text-[#646874]">
                  Atendimentos matutinos
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="time"
                aria-label="Início turno da manhã"
                data-testid="morning-start-input"
                value={config.morningWindow.start}
                disabled={!config.morningWindow.enabled}
                onChange={(e) =>
                  updateAvailabilityConfig({
                    morningWindow: { ...config.morningWindow, start: e.target.value },
                  })
                }
                className="bg-[#F7F7FA] disabled:opacity-50 rounded-xl px-3 py-2 font-mono text-xs font-semibold text-[#141519] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#141519]"
              />
              <span className="text-xs text-[#646874]">às</span>
              <input
                type="time"
                aria-label="Fim turno da manhã"
                data-testid="morning-end-input"
                value={config.morningWindow.end}
                disabled={!config.morningWindow.enabled}
                onChange={(e) =>
                  updateAvailabilityConfig({
                    morningWindow: { ...config.morningWindow, end: e.target.value },
                  })
                }
                className="bg-[#F7F7FA] disabled:opacity-50 rounded-xl px-3 py-2 font-mono text-xs font-semibold text-[#141519] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#141519]"
              />
            </div>
          </div>

          {/* Tarde */}
          <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                role="switch"
                aria-checked={config.afternoonWindow.enabled}
                data-testid="toggle-afternoon-window"
                onClick={() =>
                  updateAvailabilityConfig({
                    afternoonWindow: {
                      ...config.afternoonWindow,
                      enabled: !config.afternoonWindow.enabled,
                    },
                  })
                }
                className={`w-10 h-6 rounded-full transition-colors p-0.5 flex items-center shrink-0 ${
                  config.afternoonWindow.enabled ? 'bg-[#141519] justify-end' : 'bg-[#D4D7E2] justify-start'
                }`}
              >
                <span className="w-5 h-5 rounded-full bg-white shadow-sm block" />
              </button>
              <div>
                <p className="text-sm font-semibold text-[#141519] flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#5B3FD6]" />
                  <span>Turno da Tarde</span>
                </p>
                <p className="text-[11px] text-[#646874]">
                  Atendimentos vespertinos
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="time"
                aria-label="Início turno da tarde"
                data-testid="afternoon-start-input"
                value={config.afternoonWindow.start}
                disabled={!config.afternoonWindow.enabled}
                onChange={(e) =>
                  updateAvailabilityConfig({
                    afternoonWindow: { ...config.afternoonWindow, start: e.target.value },
                  })
                }
                className="bg-[#F7F7FA] disabled:opacity-50 rounded-xl px-3 py-2 font-mono text-xs font-semibold text-[#141519] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#141519]"
              />
              <span className="text-xs text-[#646874]">às</span>
              <input
                type="time"
                aria-label="Fim turno da tarde"
                data-testid="afternoon-end-input"
                value={config.afternoonWindow.end}
                disabled={!config.afternoonWindow.enabled}
                onChange={(e) =>
                  updateAvailabilityConfig({
                    afternoonWindow: { ...config.afternoonWindow, end: e.target.value },
                  })
                }
                className="bg-[#F7F7FA] disabled:opacity-50 rounded-xl px-3 py-2 font-mono text-xs font-semibold text-[#141519] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#141519]"
              />
            </div>
          </div>
        </div>

        {/* Duração da Sessão & Intervalo (Buffer) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-2xl bg-[#F7F7FA] p-4 space-y-2.5">
            <p className="text-xs font-semibold text-[#141519]">
              Duração padrão da sessão
            </p>
            <div className="flex items-center gap-1.5">
              {[45, 50, 60].map((mins) => (
                <button
                  key={mins}
                  type="button"
                  data-testid={`availability-duration-${mins}`}
                  onClick={() => {
                    updateAvailabilityConfig({ sessionDurationMinutes: mins });
                    onNotify?.(`Duração padrão ajustada para ${mins} min.`);
                  }}
                  className={`flex-1 py-2 rounded-full font-mono text-xs font-semibold tabular-nums transition-colors ${
                    config.sessionDurationMinutes === mins
                      ? 'bg-[#141519] text-white'
                      : 'bg-white text-[#646874] hover:text-[#141519]'
                  }`}
                >
                  {mins}m
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-[#F7F7FA] p-4 space-y-2.5">
            <p className="text-xs font-semibold text-[#141519]">
              Intervalo entre atendimentos
            </p>
            <div className="flex items-center gap-1.5">
              {[0, 10, 15, 20].map((buf) => (
                <button
                  key={buf}
                  type="button"
                  data-testid={`availability-buffer-${buf}`}
                  onClick={() => {
                    updateAvailabilityConfig({ bufferMinutes: buf });
                    onNotify?.(`Intervalo entre sessões definido para ${buf} min.`);
                  }}
                  className={`flex-1 py-2 rounded-full font-mono text-xs font-semibold tabular-nums transition-colors ${
                    config.bufferMinutes === buf
                      ? 'bg-[#141519] text-white'
                      : 'bg-white text-[#646874] hover:text-[#141519]'
                  }`}
                >
                  {buf}m
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Live Slot Preview */}
        <div className="rounded-2xl bg-[#F7F7FA] p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-[#141519] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#5B3FD6]" />
              <span>Grade gerada automaticamente para um dia livre</span>
            </p>
            <span className="font-mono text-[11px] text-[#646874] tabular-nums">
              {config.sessionDurationMinutes}m + {config.bufferMinutes}m pausa
            </span>
          </div>
          {previewSlots.length === 0 ? (
            <p className="text-xs text-[#9A3412]">
              Ative ao menos um turno com faixa suficiente para a duração selecionada.
            </p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {previewSlots.map((slot) => (
                <span
                  key={slot.timeLabel}
                  className="px-2.5 py-1 rounded-full bg-white text-[#141519] font-mono text-[11px] font-semibold tabular-nums"
                >
                  {slot.timeLabel}–{slot.endTimeLabel}
                </span>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Right 5 cols: Regras de Cancelamento & Expediente / Quiet Hours */}
      <div className="lg:col-span-5 space-y-6">
        {/* Cancelamento & Remarcação */}
        <section
          aria-label="Regras de cancelamento e remarcação"
          className="bg-white rounded-3xl border border-[#E6E8EF] p-6 space-y-4"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#FFF2E2] text-[#9A3412] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display font-bold text-base text-[#141519]">
                Cancelamento &amp; Remarcação
              </h2>
              <p className="text-xs text-[#646874]">
                Antecedência mínima sem perda de crédito ou cobrança de falta.
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-[#F7F7FA] p-4 space-y-3">
            <div className="flex items-center gap-1.5">
              {[12, 24, 48].map((hours) => (
                <button
                  key={hours}
                  type="button"
                  data-testid={`availability-cancel-window-${hours}`}
                  onClick={() => {
                    updateSessionPolicy({ cancellationWindowHours: hours });
                    onNotify?.(`Antecedência mínima ajustada para ${hours}h antes.`);
                  }}
                  className={`flex-1 py-2 rounded-full font-mono text-xs font-semibold tabular-nums transition-colors ${
                    policy.cancellationWindowHours === hours
                      ? 'bg-[#141519] text-[#C5F88E]'
                      : 'bg-white text-[#646874] hover:text-[#141519]'
                  }`}
                >
                  {hours}h antes
                </button>
              ))}
            </div>

            <div className="space-y-1.5 text-[11px] text-[#4B4F5C] leading-relaxed">
              <p className="flex items-start gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#1E4610] shrink-0 mt-0.5" />
                <span>
                  <strong>≥ {policy.cancellationWindowHours}h:</strong> paciente remarca diretamente para outro horário livre sem perda de crédito.
                </span>
              </p>
              <p className="flex items-start gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#9A3412] shrink-0 mt-0.5" />
                <span>
                  <strong>&lt; {policy.cancellationWindowHours}h:</strong> solicitação vai para seu aceite na Agenda antes de alterar o horário.
                </span>
              </p>
            </div>
          </div>
        </section>

        {/* Expediente & Quiet Hours Ético */}
        <section
          aria-label="Horário de expediente e Quiet Hours"
          className="bg-white rounded-3xl border border-[#E6E8EF] p-6 space-y-4"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#141519] text-[#C5F88E] flex items-center justify-center shrink-0">
              <Moon className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display font-bold text-base text-[#141519]">
                Expediente &amp; Quiet Hours Ético
              </h2>
              <p className="text-xs text-[#646874]">
                Protege seu descanso exibindo previsão de retorno no SmartChat sem bloquear o paciente.
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 rounded-2xl bg-[#F7F7FA] p-4">
            <span className="text-xs font-semibold text-[#141519]">
              Janela de expediente
            </span>
            <div className="flex items-center gap-2">
              <input
                type="time"
                aria-label="Início do expediente"
                data-testid="office-hours-start-input"
                value={config.officeHoursStart}
                onChange={(e) =>
                  updateAvailabilityConfig({ officeHoursStart: e.target.value })
                }
                className="bg-white rounded-xl px-2.5 py-1.5 font-mono text-xs font-semibold text-[#141519] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#141519]"
              />
              <span className="text-xs text-[#646874]">às</span>
              <input
                type="time"
                aria-label="Fim do expediente"
                data-testid="office-hours-end-input"
                value={config.officeHoursEnd}
                onChange={(e) =>
                  updateAvailabilityConfig({ officeHoursEnd: e.target.value })
                }
                className="bg-white rounded-xl px-2.5 py-1.5 font-mono text-xs font-semibold text-[#141519] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#141519]"
              />
            </div>
          </div>

          <div className="divide-y divide-[#F0F1F6]">
            <div className="py-3 first:pt-0 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#141519]">
                  Aviso automático fora do expediente
                </p>
                <p className="text-[11px] text-[#646874]">
                  Ativa o banner acolhedor no Chat fora do horário configurado.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={config.quietHoursEnabled}
                data-testid="toggle-quiet-hours-enabled"
                onClick={() => {
                  const next = !config.quietHoursEnabled;
                  updateAvailabilityConfig({ quietHoursEnabled: next });
                  onNotify?.(
                    next
                      ? 'Quiet Hours automático ativado.'
                      : 'Quiet Hours automático pausado.',
                  );
                }}
                className={`w-10 h-6 rounded-full transition-colors p-0.5 flex items-center shrink-0 ${
                  config.quietHoursEnabled
                    ? 'bg-[#141519] justify-end'
                    : 'bg-[#D4D7E2] justify-start'
                }`}
              >
                <span className="w-5 h-5 rounded-full bg-white shadow-sm block" />
              </button>
            </div>

            <div className="py-3 last:pb-0 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#141519]">
                  Modo Fora de Expediente imediato
                </p>
                <p className="text-[11px] text-[#646874]">
                  Ativa agora no SmartChat mesmo durante o horário comercial.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={state.smartChatOutOfOffice}
                data-testid="availability-out-of-office-toggle"
                onClick={() => {
                  toggleSmartChatOutOfOffice();
                  onNotify?.(
                    !state.smartChatOutOfOffice
                      ? 'Modo Fora de Expediente ativado no SmartChat.'
                      : 'Modo Fora de Expediente manual desligado.',
                  );
                }}
                className={`w-10 h-6 rounded-full transition-colors p-0.5 flex items-center shrink-0 ${
                  state.smartChatOutOfOffice
                    ? 'bg-[#C2410C] justify-end'
                    : 'bg-[#D4D7E2] justify-start'
                }`}
              >
                <span className="w-5 h-5 rounded-full bg-white shadow-sm block" />
              </button>
            </div>
          </div>

          {/* Live Patient Banner Preview */}
          <div
            data-testid="quiet-hours-live-preview"
            className={`rounded-2xl p-4 space-y-1.5 ${
              quietStatus.isQuietNow
                ? 'bg-[#FFF7ED] text-[#9A3412]'
                : 'bg-[#F7F7FA] text-[#4B4F5C]'
            }`}
          >
            <p className="text-[11px] font-bold uppercase tracking-wide flex items-center gap-1.5">
              <Moon className="w-3.5 h-3.5 shrink-0" />
              <span>
                Prévia no Chat do Paciente ·{' '}
                {quietStatus.isQuietNow ? 'Quiet Hours Ativo' : 'Em Expediente'}
              </span>
            </p>
            <p className="text-xs leading-relaxed">{quietStatus.patientBannerText}</p>
          </div>
        </section>
      </div>
    </div>
  );
}
