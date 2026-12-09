import type {
  ClinicalSessionRecord,
  ProfessionalAvailabilityConfig,
  WeekdayKey,
} from './types';

export interface WeekdayMeta {
  key: WeekdayKey;
  shortLabel: string;
  fullLabel: string;
  jsDay: number; // 1 = Mon ... 6 = Sat
}

export const WEEKDAY_ORDER: WeekdayMeta[] = [
  { key: 'seg', shortLabel: 'Seg', fullLabel: 'Segunda-feira', jsDay: 1 },
  { key: 'ter', shortLabel: 'Ter', fullLabel: 'Terça-feira', jsDay: 2 },
  { key: 'qua', shortLabel: 'Qua', fullLabel: 'Quarta-feira', jsDay: 3 },
  { key: 'qui', shortLabel: 'Qui', fullLabel: 'Quinta-feira', jsDay: 4 },
  { key: 'sex', shortLabel: 'Sex', fullLabel: 'Sexta-feira', jsDay: 5 },
  { key: 'sab', shortLabel: 'Sáb', fullLabel: 'Sábado', jsDay: 6 },
];

export const SEED_AVAILABILITY_CONFIG: ProfessionalAvailabilityConfig = {
  activeDays: ['seg', 'ter', 'qua', 'qui', 'sex'],
  morningWindow: {
    enabled: true,
    start: '08:00',
    end: '12:00',
  },
  afternoonWindow: {
    enabled: true,
    start: '14:00',
    end: '18:00',
  },
  sessionDurationMinutes: 50,
  bufferMinutes: 10,
  officeHoursStart: '08:00',
  officeHoursEnd: '19:00',
  quietHoursEnabled: true,
  simulateOutsideOfficeHours: false,
};

const MONTH_SHORT_PT = [
  'Jan',
  'Fev',
  'Mar',
  'Abr',
  'Mai',
  'Jun',
  'Jul',
  'Ago',
  'Set',
  'Out',
  'Nov',
  'Dez',
];

// Canonical app anchor: Friday, 04 Dec 2026 at 12:00
export const ANCHOR_ISO_DATE = '2026-12-04';
export const ANCHOR_DATE_LABEL = '04 Dez 2026';
export const ANCHOR_MINUTES_OF_DAY = 12 * 60;

export function parseTimeToMinutes(timeStr: string): number {
  const [hRaw, mRaw] = timeStr.split(':');
  const h = Number(hRaw);
  const m = Number(mRaw);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return 0;
  return Math.max(0, Math.min(23 * 60 + 59, h * 60 + m));
}

export function formatMinutesToTime(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.round(totalMinutes)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function normalizeAvailabilityConfig(
  raw?: Partial<ProfessionalAvailabilityConfig> | null,
): ProfessionalAvailabilityConfig {
  if (!raw) return { ...SEED_AVAILABILITY_CONFIG };
  const validDays = Array.isArray(raw.activeDays)
    ? raw.activeDays.filter((d): d is WeekdayKey =>
        WEEKDAY_ORDER.some((meta) => meta.key === d),
      )
    : SEED_AVAILABILITY_CONFIG.activeDays;

  return {
    activeDays: validDays.length > 0 ? validDays : [...SEED_AVAILABILITY_CONFIG.activeDays],
    morningWindow: {
      enabled: raw.morningWindow?.enabled ?? SEED_AVAILABILITY_CONFIG.morningWindow.enabled,
      start: raw.morningWindow?.start || SEED_AVAILABILITY_CONFIG.morningWindow.start,
      end: raw.morningWindow?.end || SEED_AVAILABILITY_CONFIG.morningWindow.end,
    },
    afternoonWindow: {
      enabled: raw.afternoonWindow?.enabled ?? SEED_AVAILABILITY_CONFIG.afternoonWindow.enabled,
      start: raw.afternoonWindow?.start || SEED_AVAILABILITY_CONFIG.afternoonWindow.start,
      end: raw.afternoonWindow?.end || SEED_AVAILABILITY_CONFIG.afternoonWindow.end,
    },
    sessionDurationMinutes:
      raw.sessionDurationMinutes && raw.sessionDurationMinutes >= 20
        ? raw.sessionDurationMinutes
        : SEED_AVAILABILITY_CONFIG.sessionDurationMinutes,
    bufferMinutes:
      typeof raw.bufferMinutes === 'number' && raw.bufferMinutes >= 0
        ? raw.bufferMinutes
        : SEED_AVAILABILITY_CONFIG.bufferMinutes,
    officeHoursStart: raw.officeHoursStart || SEED_AVAILABILITY_CONFIG.officeHoursStart,
    officeHoursEnd: raw.officeHoursEnd || SEED_AVAILABILITY_CONFIG.officeHoursEnd,
    quietHoursEnabled: raw.quietHoursEnabled ?? SEED_AVAILABILITY_CONFIG.quietHoursEnabled,
    simulateOutsideOfficeHours: Boolean(raw.simulateOutsideOfficeHours),
  };
}

export interface BookableDateOption {
  isoDate: string;
  dateLabel: string;
  shortDateLabel: string;
  weekdayKey: WeekdayKey;
  weekdayShort: string;
  weekdayFull: string;
  isToday: boolean;
  daysFromAnchor: number;
}

export function generateBookableDates(
  config: ProfessionalAvailabilityConfig,
  daysHorizon = 14,
): BookableDateOption[] {
  const activeSet = new Set(config.activeDays);
  const [y, m, d] = ANCHOR_ISO_DATE.split('-').map(Number);
  const anchorUtc = Date.UTC(y, m - 1, d, 12, 0, 0);
  const results: BookableDateOption[] = [];

  for (let offset = 0; offset < daysHorizon; offset += 1) {
    const dt = new Date(anchorUtc + offset * 24 * 60 * 60 * 1000);
    const jsDay = dt.getUTCDay(); // 0 = Sun, 1 = Mon ... 6 = Sat
    const meta = WEEKDAY_ORDER.find((w) => w.jsDay === jsDay);
    if (!meta || !activeSet.has(meta.key)) continue;

    const dayNum = String(dt.getUTCDate()).padStart(2, '0');
    const monthShort = MONTH_SHORT_PT[dt.getUTCMonth()];
    const yearNum = dt.getUTCFullYear();
    const isoDate = `${yearNum}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${dayNum}`;

    results.push({
      isoDate,
      dateLabel: `${dayNum} ${monthShort} ${yearNum}`,
      shortDateLabel: `${dayNum} ${monthShort}`,
      weekdayKey: meta.key,
      weekdayShort: meta.shortLabel,
      weekdayFull: meta.fullLabel,
      isToday: offset === 0,
      daysFromAnchor: offset,
    });
  }

  return results;
}

export interface AvailableTimeSlot {
  timeLabel: string;
  endTimeLabel: string;
  period: 'manha' | 'tarde';
  hoursFromAnchor: number;
  occupied: boolean;
}

function buildWindowSlots(params: {
  start: string;
  end: string;
  durationMinutes: number;
  bufferMinutes: number;
  period: 'manha' | 'tarde';
}): Array<{ startMin: number; endMin: number; period: 'manha' | 'tarde' }> {
  const startMin = parseTimeToMinutes(params.start);
  const endMin = parseTimeToMinutes(params.end);
  const duration = Math.max(20, params.durationMinutes);
  const step = Math.max(15, duration + Math.max(0, params.bufferMinutes));

  const slots: Array<{ startMin: number; endMin: number; period: 'manha' | 'tarde' }> = [];
  if (endMin <= startMin) return slots;

  for (let cursor = startMin; cursor + duration <= endMin; cursor += step) {
    slots.push({
      startMin: cursor,
      endMin: cursor + duration,
      period: params.period,
    });
  }
  return slots;
}

export function generateAvailableTimeSlots(params: {
  config: ProfessionalAvailabilityConfig;
  dateOption: BookableDateOption;
  existingSessions: ClinicalSessionRecord[];
  excludeSessionId?: string;
}): AvailableTimeSlot[] {
  const { config, dateOption, existingSessions, excludeSessionId } = params;
  const duration = Math.max(20, config.sessionDurationMinutes);
  const buffer = Math.max(0, config.bufferMinutes);

  const rawWindows = [
    ...(config.morningWindow.enabled
      ? buildWindowSlots({
          start: config.morningWindow.start,
          end: config.morningWindow.end,
          durationMinutes: duration,
          bufferMinutes: buffer,
          period: 'manha',
        })
      : []),
    ...(config.afternoonWindow.enabled
      ? buildWindowSlots({
          start: config.afternoonWindow.start,
          end: config.afternoonWindow.end,
          durationMinutes: duration,
          bufferMinutes: buffer,
          period: 'tarde',
        })
      : []),
  ];

  const occupiedRanges = existingSessions
    .filter(
      (s) =>
        s.id !== excludeSessionId &&
        s.status !== 'falta' &&
        s.dateLabel === dateOption.dateLabel,
    )
    .map((s) => {
      const sStart = parseTimeToMinutes(s.timeLabel);
      const sDuration = s.contractedMinutes || duration;
      return { start: sStart, end: sStart + sDuration };
    });

  return rawWindows
    .filter((slot) => {
      // On anchor today (12:00 reference), skip slots already in the past
      if (dateOption.isToday && slot.startMin < ANCHOR_MINUTES_OF_DAY + 30) {
        return false;
      }
      return true;
    })
    .map((slot) => {
      const hasOverlap = occupiedRanges.some(
        (range) => slot.startMin < range.end && slot.endMin > range.start,
      );
      const hoursFromAnchor = Math.max(
        1,
        Math.round(
          (dateOption.daysFromAnchor * 24 * 60 + (slot.startMin - ANCHOR_MINUTES_OF_DAY)) / 60,
        ),
      );
      return {
        timeLabel: formatMinutesToTime(slot.startMin),
        endTimeLabel: formatMinutesToTime(slot.endMin),
        period: slot.period,
        hoursFromAnchor,
        occupied: hasOverlap,
      };
    });
}

export function countDailyAndWeeklySlots(config: ProfessionalAvailabilityConfig): {
  perDay: number;
  perWeek: number;
} {
  const morningCount = config.morningWindow.enabled
    ? buildWindowSlots({
        start: config.morningWindow.start,
        end: config.morningWindow.end,
        durationMinutes: config.sessionDurationMinutes,
        bufferMinutes: config.bufferMinutes,
        period: 'manha',
      }).length
    : 0;
  const afternoonCount = config.afternoonWindow.enabled
    ? buildWindowSlots({
        start: config.afternoonWindow.start,
        end: config.afternoonWindow.end,
        durationMinutes: config.sessionDurationMinutes,
        bufferMinutes: config.bufferMinutes,
        period: 'tarde',
      }).length
    : 0;
  const perDay = morningCount + afternoonCount;
  return {
    perDay,
    perWeek: perDay * config.activeDays.length,
  };
}

export interface ReschedulePolicyEvaluation {
  isFreeReschedule: boolean;
  requiresProfessionalApproval: boolean;
  cancellationWindowHours: number;
  hoursUntilSession: number;
  badgeLabel: string;
  summaryLabel: string;
}

export function evaluateReschedulePolicy(params: {
  hoursUntilSession: number;
  cancellationWindowHours: number;
  professionalName?: string;
}): ReschedulePolicyEvaluation {
  const proName = params.professionalName || 'o profissional';
  const windowHours = Math.max(1, params.cancellationWindowHours);
  const isFreeReschedule = params.hoursUntilSession >= windowHours;

  if (isFreeReschedule) {
    return {
      isFreeReschedule: true,
      requiresProfessionalApproval: false,
      cancellationWindowHours: windowHours,
      hoursUntilSession: params.hoursUntilSession,
      badgeLabel: `Remarcação gratuita (≥ ${windowHours}h)`,
      summaryLabel: `Dentro da antecedência mínima de ${windowHours}h — novo horário confirmado na hora, sem perda de crédito.`,
    };
  }

  return {
    isFreeReschedule: false,
    requiresProfessionalApproval: true,
    cancellationWindowHours: windowHours,
    hoursUntilSession: params.hoursUntilSession,
    badgeLabel: `Menos de ${windowHours}h · Requer aceite`,
    summaryLabel: `Faltam menos de ${windowHours}h para esta sessão. O novo horário será enviado para aprovação de ${proName}, conforme política de cancelamento.`,
  };
}

export function formatActiveDaysLabel(activeDays: WeekdayKey[]): string {
  const ordered = WEEKDAY_ORDER.filter((m) => activeDays.includes(m.key));
  if (ordered.length === 0) return 'Sem dias ativos';
  if (ordered.length === 1) return ordered[0].shortLabel;

  // Check if contiguous range
  const indices = ordered.map((m) => WEEKDAY_ORDER.findIndex((w) => w.key === m.key));
  const isContiguous = indices.every(
    (idx, i) => i === 0 || idx === indices[i - 1] + 1,
  );
  if (isContiguous && ordered.length >= 3) {
    return `${ordered[0].shortLabel}–${ordered[ordered.length - 1].shortLabel}`;
  }
  return ordered.map((m) => m.shortLabel).join(', ');
}

export interface QuietHoursEvaluation {
  isQuietNow: boolean;
  reason: 'active_hours' | 'manual_out_of_office' | 'outside_schedule' | 'simulated_preview';
  officeHoursLabel: string;
  nextReturnLabel: string;
  patientBannerText: string;
  compactStatusLabel: string;
}

export function evaluateQuietHoursStatus(params: {
  config: ProfessionalAvailabilityConfig;
  manualOutOfOffice: boolean;
  professionalName: string;
  currentMinutesOfDay?: number;
  currentJsDay?: number; // 0 = Sun ... 6 = Sat
}): QuietHoursEvaluation {
  const { config, manualOutOfOffice, professionalName } = params;
  const daysLabel = formatActiveDaysLabel(config.activeDays);
  const officeHoursLabel = `${daysLabel}, ${config.officeHoursStart} às ${config.officeHoursEnd}`;

  const now = new Date();
  const currentMinutes =
    typeof params.currentMinutesOfDay === 'number'
      ? params.currentMinutesOfDay
      : now.getHours() * 60 + now.getMinutes();
  const currentJsDay =
    typeof params.currentJsDay === 'number' ? params.currentJsDay : now.getDay();

  const startMin = parseTimeToMinutes(config.officeHoursStart);
  const endMin = parseTimeToMinutes(config.officeHoursEnd);
  const activeJsDays = new Set(
    WEEKDAY_ORDER.filter((w) => config.activeDays.includes(w.key)).map((w) => w.jsDay),
  );

  const isTodayActiveDay = activeJsDays.has(currentJsDay);
  const isWithinClockWindow = currentMinutes >= startMin && currentMinutes < endMin;
  const isOutsideSchedule =
    config.quietHoursEnabled && (!isTodayActiveDay || !isWithinClockWindow);

  // Compute next return label
  let nextReturnLabel = `próximo dia útil às ${config.officeHoursStart}`;
  if (
    isTodayActiveDay &&
    currentMinutes < startMin &&
    !manualOutOfOffice &&
    !config.simulateOutsideOfficeHours
  ) {
    nextReturnLabel = `hoje às ${config.officeHoursStart}`;
  } else if (activeJsDays.size > 0) {
    for (let offset = 1; offset <= 7; offset += 1) {
      const candidateDay = (currentJsDay + offset) % 7;
      if (activeJsDays.has(candidateDay)) {
        if (offset === 1) {
          nextReturnLabel = `amanhã às ${config.officeHoursStart}`;
        } else {
          const meta = WEEKDAY_ORDER.find((w) => w.jsDay === candidateDay);
          nextReturnLabel = `${(meta?.fullLabel ?? 'próximo dia útil').toLowerCase()} às ${config.officeHoursStart}`;
        }
        break;
      }
    }
  }

  let reason: QuietHoursEvaluation['reason'] = 'active_hours';
  if (manualOutOfOffice) {
    reason = 'manual_out_of_office';
  } else if (config.simulateOutsideOfficeHours) {
    reason = 'simulated_preview';
  } else if (isOutsideSchedule) {
    reason = 'outside_schedule';
  }

  const isQuietNow = reason !== 'active_hours';

  const patientBannerText = isQuietNow
    ? `Fora do expediente (${officeHoursLabel}) · Pode enviar sua mensagem normalmente; ${professionalName} responderá a partir de ${nextReturnLabel}.`
    : `Expediente de respostas: ${officeHoursLabel} · Mensagens acompanhadas dentro do horário combinado.`;

  const compactStatusLabel = isQuietNow
    ? `Fora de expediente · retorno ${nextReturnLabel}`
    : `Em expediente · ${config.officeHoursStart}–${config.officeHoursEnd}`;

  return {
    isQuietNow,
    reason,
    officeHoursLabel,
    nextReturnLabel,
    patientBannerText,
    compactStatusLabel,
  };
}
