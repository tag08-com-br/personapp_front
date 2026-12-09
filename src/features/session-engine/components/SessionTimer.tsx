import React, { useEffect, useState } from 'react';
import { Clock, Pause, Play } from 'lucide-react';
import type { ClinicalSessionRecord, PatientSessionAccount } from '@/src/entities';
import {
  calculateMinuteBankDelta,
  formatSignedMinutes,
} from '@/packages/core/src/index';

export interface SessionTimerProps {
  session: ClinicalSessionRecord;
  account: PatientSessionAccount | undefined;
  isProfessional: boolean;
  elapsedSecondsRef: React.MutableRefObject<number>;
  onSelectDurationPreset: (minutes: number) => void;
  onToggleCompensateBank: () => void;
}

/**
 * Isolated Session Timer + Minute Bank Preview.
 * Owns its own 1-second interval state so ticking NEVER re-renders SessionEngineWorkspace,
 * video/audio stage, clinical notes, or the patient timeline.
 */
export const SessionTimer = React.memo(function SessionTimer({
  session,
  account,
  isProfessional,
  elapsedSecondsRef,
  onSelectDurationPreset,
  onToggleCompensateBank,
}: SessionTimerProps) {
  const isClosed = session.status === 'concluida' || session.status === 'falta';

  const getInitialSeconds = () => {
    const initialMins =
      session.status === 'concluida'
        ? session.actualDurationMinutes ?? session.contractedMinutes
        : session.status === 'falta'
          ? 0
          : session.actualDurationMinutes ?? session.contractedMinutes;
    return initialMins * 60;
  };

  const [elapsedSeconds, setElapsedSeconds] = useState<number>(() => {
    const initial = getInitialSeconds();
    elapsedSecondsRef.current = initial;
    return initial;
  });

  const [timerRunning, setTimerRunning] = useState<boolean>(
    session.status === 'em_andamento',
  );

  // Sync timer when switching session or transitioning status / explicit preset
  useEffect(() => {
    const initial = getInitialSeconds();
    setElapsedSeconds(initial);
    elapsedSecondsRef.current = initial;
    setTimerRunning(session.status === 'em_andamento');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session.id, session.status, session.actualDurationMinutes]);

  // Isolated 1-second tick — scoped strictly to this component
  useEffect(() => {
    if (!timerRunning || session.status !== 'em_andamento') return;
    const id = window.setInterval(() => {
      setElapsedSeconds((prev) => {
        const next = prev + 1;
        elapsedSecondsRef.current = next;
        return next;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, session.status, elapsedSecondsRef]);

  const elapsedMinutes =
    session.status === 'concluida'
      ? session.actualDurationMinutes ?? session.contractedMinutes
      : session.status === 'falta'
        ? 0
        : Math.max(0, Math.round(elapsedSeconds / 60));

  const mm = String(Math.floor(elapsedSeconds / 60)).padStart(2, '0');
  const ss = String(elapsedSeconds % 60).padStart(2, '0');

  const previewMinuteBank = calculateMinuteBankDelta({
    contractedMinutes: session.contractedMinutes,
    actualMinutes:
      session.status === 'em_andamento'
        ? Math.max(1, elapsedMinutes)
        : session.contractedMinutes,
    previousBankDelta: account?.minuteBankDelta ?? 0,
    applyToBank: session.compensateMinuteBank,
  });

  const handlePresetClick = (mins: number) => {
    const secs = mins * 60;
    setElapsedSeconds(secs);
    elapsedSecondsRef.current = secs;
    onSelectDurationPreset(mins);
  };

  return (
    <>
      {/* Official Timer */}
      <div className="lg:col-span-5 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2.5 bg-[#F7F7FA] rounded-2xl px-3.5 py-2.5">
          <Clock className="w-4 h-4 text-[#141519] shrink-0" />
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wide text-[#646874]">
              Cronômetro Oficial · Contratado {session.contractedMinutes}m
            </p>
            <p
              data-testid="official-session-timer"
              className="font-mono font-bold text-lg text-[#141519] tabular-nums leading-tight"
            >
              {session.status === 'concluida'
                ? `${String(session.actualDurationMinutes ?? session.contractedMinutes).padStart(2, '0')}:00`
                : session.status === 'falta'
                  ? '00:00'
                  : `${mm}:${ss}`}
            </p>
          </div>
          {session.status === 'em_andamento' && isProfessional && (
            <button
              type="button"
              onClick={() => setTimerRunning((prev) => !prev)}
              aria-label={
                timerRunning ? 'Pausar cronômetro oficial' : 'Retomar cronômetro oficial'
              }
              className="ml-1 w-8 h-8 rounded-full bg-[#141519] text-white flex items-center justify-center hover:bg-[#2a2c34] shrink-0"
            >
              {timerRunning ? (
                <Pause className="w-3.5 h-3.5" />
              ) : (
                <Play className="w-3.5 h-3.5" />
              )}
            </button>
          )}
        </div>

        {/* Quick duration presets when live so Minute Bank delta can be demonstrated cleanly */}
        {session.status === 'em_andamento' && isProfessional && (
          <div
            className="flex items-center gap-1.5"
            role="group"
            aria-label="Ajustar tempo real da sessão"
          >
            {[42, 50, 58].map((mins) => (
              <button
                key={mins}
                type="button"
                onClick={() => handlePresetClick(mins)}
                className={`px-2.5 py-1.5 rounded-full text-[11px] font-mono font-medium transition-colors whitespace-nowrap ${
                  elapsedMinutes === mins
                    ? 'bg-[#141519] text-white'
                    : 'bg-[#F7F7FA] text-[#141519] hover:bg-[#ECEEF4]'
                }`}
              >
                {mins}m
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Banco de Minutos */}
      <div className="lg:col-span-4 flex items-center justify-between gap-3 bg-[#F7F7FA] rounded-2xl px-3.5 py-2.5">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wide text-[#646874]">
            Banco de Minutos · {session.patientName.split(' ')[0]}
          </p>
          <div className="flex items-baseline gap-2 mt-0.5">
            <span
              data-testid="minute-bank-balance"
              className="font-mono font-bold text-sm text-[#141519] tabular-nums"
            >
              Saldo: {formatSignedMinutes(account?.minuteBankDelta ?? 0)}
            </span>
            {session.status === 'em_andamento' && previewMinuteBank.sessionDelta !== 0 && (
              <span className="text-[11px] font-mono text-[#5B3FD6] tabular-nums">
                (esta sessão: {previewMinuteBank.formattedSessionDelta})
              </span>
            )}
          </div>
        </div>

        {!isClosed && isProfessional && (
          <label className="inline-flex items-center gap-1.5 text-[11px] text-[#141519] cursor-pointer select-none shrink-0">
            <input
              type="checkbox"
              checked={session.compensateMinuteBank}
              onChange={onToggleCompensateBank}
              className="rounded border-[#C5C8D4] accent-[#141519]"
            />
            <span>Compensar</span>
          </label>
        )}
      </div>
    </>
  );
});
