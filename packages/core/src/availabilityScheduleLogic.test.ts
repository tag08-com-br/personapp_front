import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SEED_AVAILABILITY_CONFIG,
  countDailyAndWeeklySlots,
  evaluateQuietHoursStatus,
  evaluateReschedulePolicy,
  formatActiveDaysLabel,
  generateAvailableTimeSlots,
  generateBookableDates,
} from './availabilityScheduleLogic';
import { SEED_CLINICAL_SESSIONS } from './seedData';

test('generateBookableDates respects active weekdays (Mon–Fri vs Mon–Sat)', () => {
  const weekdayDates = generateBookableDates(SEED_AVAILABILITY_CONFIG, 14);
  assert.ok(weekdayDates.length > 0);
  assert.equal(
    weekdayDates.some((d) => d.weekdayKey === 'sab'),
    false,
  );

  const withSaturday = generateBookableDates(
    { ...SEED_AVAILABILITY_CONFIG, activeDays: ['seg', 'ter', 'qua', 'qui', 'sex', 'sab'] },
    14,
  );
  assert.equal(
    withSaturday.some((d) => d.weekdayKey === 'sab'),
    true,
  );
});

test('generateAvailableTimeSlots builds morning and afternoon slots with duration + buffer and marks conflicts occupied', () => {
  const dates = generateBookableDates(SEED_AVAILABILITY_CONFIG, 14);
  const todayOption = dates[0]; // 04 Dez 2026
  const mondayOption = dates.find((d) => d.weekdayKey === 'seg')!;

  const mondaySlots = generateAvailableTimeSlots({
    config: SEED_AVAILABILITY_CONFIG,
    dateOption: mondayOption,
    existingSessions: SEED_CLINICAL_SESSIONS,
  });

  // 08:00-12:00 with 50+10 = 60min step => 08:00, 09:00, 10:00, 11:00 (4 slots)
  // 14:00-18:00 with 50+10 = 60min step => 14:00, 15:00, 16:00, 17:00 (4 slots)
  assert.equal(mondaySlots.length, 8);
  assert.equal(mondaySlots[0].timeLabel, '08:00');
  assert.equal(mondaySlots[0].endTimeLabel, '08:50');
  assert.equal(mondaySlots[4].timeLabel, '14:00');
  assert.equal(mondaySlots.every((s) => !s.occupied), true);

  // Today (04 Dez 2026) has occupied sessions at 14:00 (50m), 15:30 (50m), 17:00 (50m)
  const todaySlots = generateAvailableTimeSlots({
    config: SEED_AVAILABILITY_CONFIG,
    dateOption: todayOption,
    existingSessions: SEED_CLINICAL_SESSIONS,
  });
  const slot14 = todaySlots.find((s) => s.timeLabel === '14:00');
  const slot15 = todaySlots.find((s) => s.timeLabel === '15:00');
  const slot17 = todaySlots.find((s) => s.timeLabel === '17:00');
  assert.equal(slot14?.occupied, true);
  assert.equal(slot15?.occupied, true); // 15:00-15:50 overlaps 15:30-16:20
  assert.equal(slot17?.occupied, true);

  // Adjusting duration to 60 min + 15 min buffer reduces slot count dynamically
  const counts = countDailyAndWeeklySlots({
    ...SEED_AVAILABILITY_CONFIG,
    sessionDurationMinutes: 60,
    bufferMinutes: 15,
  });
  assert.equal(counts.perDay, 6); // 3 morning + 3 afternoon
  assert.equal(counts.perWeek, 30);
});

test('evaluateReschedulePolicy differentiates free notice window (>=24h) vs short-notice (<24h)', () => {
  const freeEval = evaluateReschedulePolicy({
    hoursUntilSession: 48,
    cancellationWindowHours: 24,
    professionalName: 'Dra. Camila Mendes',
  });
  assert.equal(freeEval.isFreeReschedule, true);
  assert.equal(freeEval.requiresProfessionalApproval, false);

  const shortNoticeEval = evaluateReschedulePolicy({
    hoursUntilSession: 2,
    cancellationWindowHours: 24,
    professionalName: 'Dra. Camila Mendes',
  });
  assert.equal(shortNoticeEval.isFreeReschedule, false);
  assert.equal(shortNoticeEval.requiresProfessionalApproval, true);
  assert.ok(shortNoticeEval.summaryLabel.includes('24h'));
});

test('evaluateQuietHoursStatus computes active hours, outside hours, next return time, and manual override', () => {
  assert.equal(formatActiveDaysLabel(['seg', 'ter', 'qua', 'qui', 'sex']), 'Seg–Sex');
  assert.equal(formatActiveDaysLabel(['seg', 'qua', 'sex']), 'Seg, Qua, Sex');

  // Inside office hours (Wednesday 10:30, 08:00–19:00)
  const inside = evaluateQuietHoursStatus({
    config: SEED_AVAILABILITY_CONFIG,
    manualOutOfOffice: false,
    professionalName: 'Dra. Camila Mendes',
    currentMinutesOfDay: 10 * 60 + 30,
    currentJsDay: 3, // Wed
  });
  assert.equal(inside.isQuietNow, false);
  assert.equal(inside.reason, 'active_hours');

  // Outside office hours (Friday 21:00 -> next active day Monday 08:00)
  const outsideFridayNight = evaluateQuietHoursStatus({
    config: SEED_AVAILABILITY_CONFIG,
    manualOutOfOffice: false,
    professionalName: 'Dra. Camila Mendes',
    currentMinutesOfDay: 21 * 60,
    currentJsDay: 5, // Fri
  });
  assert.equal(outsideFridayNight.isQuietNow, true);
  assert.equal(outsideFridayNight.reason, 'outside_schedule');
  assert.equal(outsideFridayNight.nextReturnLabel, 'segunda-feira às 08:00');
  assert.ok(outsideFridayNight.patientBannerText.includes('08:00 às 19:00'));

  // Manual override forces Quiet Hours even at 10:30
  const manualOverride = evaluateQuietHoursStatus({
    config: SEED_AVAILABILITY_CONFIG,
    manualOutOfOffice: true,
    professionalName: 'Dra. Camila Mendes',
    currentMinutesOfDay: 10 * 60 + 30,
    currentJsDay: 3,
  });
  assert.equal(manualOverride.isQuietNow, true);
  assert.equal(manualOverride.reason, 'manual_out_of_office');
});
