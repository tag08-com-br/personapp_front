import React, { useEffect, useRef, useState } from 'react';
import { FileText, Pause, Play, Volume2 } from 'lucide-react';
import type { AudioCaptureData } from '@/src/entities';
import { formatDurationClock } from '@/packages/utils/src/index';

export function MinimalAudioPlayer({
  audio,
  compact = false,
}: {
  audio: AudioCaptureData;
  compact?: boolean;
}) {
  const [playing, setPlaying] = useState(false);
  const [showTranscript, setShowTranscript] = useState(!compact);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    const onEnded = () => setPlaying(false);
    el.addEventListener('ended', onEnded);
    return () => el.removeEventListener('ended', onEnded);
  }, []);

  const togglePlay = async () => {
    const el = audioRef.current;
    if (!el) {
      setPlaying((p) => !p);
      return;
    }
    if (playing) {
      el.pause();
      setPlaying(false);
    } else {
      try {
        await el.play();
        setPlaying(true);
      } catch {
        setPlaying(true);
        window.setTimeout(() => setPlaying(false), 1800);
      }
    }
  };

  return (
    <div className="rounded-2xl bg-[#F7F7FA] border border-[#E6E8EF] p-3.5 space-y-2.5">
      {audio.audioUrl && (
        <audio ref={audioRef} src={audio.audioUrl} preload="metadata" className="hidden" />
      )}

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={togglePlay}
          aria-label={playing ? 'Pausar áudio' : 'Reproduzir áudio'}
          className="w-10 h-10 rounded-full bg-[#141519] text-white flex items-center justify-center shrink-0 hover:bg-[#2a2c34] transition-colors"
        >
          {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
        </button>

        <div className="flex-1 flex items-center gap-1 h-7" aria-hidden="true">
          {audio.waveformPeaks.map((peak, idx) => (
            <span
              key={idx}
              className={`flex-1 rounded-full transition-colors ${
                playing ? 'bg-[#8E77F5]' : 'bg-[#141519]/35'
              }`}
              style={{ height: `${Math.max(20, peak)}%` }}
            />
          ))}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs font-mono tabular-nums text-[#141519]">
            {formatDurationClock(audio.durationSeconds)}
          </span>
          <button
            type="button"
            onClick={() => setShowTranscript((v) => !v)}
            className="text-[11px] font-medium text-[#646874] hover:text-[#141519] inline-flex items-center gap-1"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>{showTranscript ? 'Ocultar texto' : 'Transcrição'}</span>
          </button>
        </div>
      </div>

      {showTranscript && (
        <div className="pt-2 border-t border-[#E6E8EF] text-xs text-[#141519] leading-relaxed">
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#646874] mr-1.5">
            <Volume2 className="w-3 h-3" />
            Transcrição automática:
          </span>
          <span>"{audio.transcript}"</span>
        </div>
      )}
    </div>
  );
}
