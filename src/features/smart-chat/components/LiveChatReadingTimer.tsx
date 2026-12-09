import React, { useEffect, useState } from 'react';
import { Clock, Pause, Play } from 'lucide-react';

interface LiveChatReadingTimerProps {
  threadId: string;
}

/**
 * Isolated hidden reading/response timer for the Professional chat monitor.
 * Keeps 1-second ticks strictly local so typing or reading in chat never re-renders the thread stream.
 */
export const LiveChatReadingTimer = React.memo(function LiveChatReadingTimer({
  threadId,
}: LiveChatReadingTimerProps) {
  const [seconds, setSeconds] = useState(0);
  const [running, setRunning] = useState(true);

  useEffect(() => {
    setSeconds(0);
    setRunning(true);
  }, [threadId]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
  const ss = String(seconds % 60).padStart(2, '0');

  return (
    <div
      data-testid="chat-isolated-reading-timer"
      className="flex items-center justify-between gap-2 pt-2 border-t border-[#E6E8EF] text-[11px]"
    >
      <span className="inline-flex items-center gap-1.5 text-[#646874]">
        <Clock className="w-3 h-3 text-[#5B3FD6]" />
        <span>Leitura ativa nesta conversa</span>
      </span>
      <div className="flex items-center gap-1.5">
        <span className="font-mono font-semibold tabular-nums text-[#141519]">
          {mm}:{ss}
        </span>
        <button
          type="button"
          onClick={() => setRunning((prev) => !prev)}
          aria-label={running ? 'Pausar contador de leitura' : 'Retomar contador de leitura'}
          className="w-5 h-5 rounded-full bg-white border border-[#E6E8EF] hover:border-[#141519] flex items-center justify-center text-[#141519]"
        >
          {running ? <Pause className="w-2.5 h-2.5" /> : <Play className="w-2.5 h-2.5" />}
        </button>
      </div>
    </div>
  );
});
