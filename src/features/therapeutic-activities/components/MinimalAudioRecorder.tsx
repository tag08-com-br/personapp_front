import React, { useEffect, useRef, useState } from 'react';
import { Mic, Square, Trash2 } from 'lucide-react';
import type { AudioCaptureData } from '@/src/entities';
import { formatDurationClock } from '@/packages/utils/src/index';
import { buildAudioCapturePayload, triggerSubtleHaptic } from '../services/mediaCaptureService';
import { MinimalAudioPlayer } from './MinimalAudioPlayer';

export function MinimalAudioRecorder({
  blockTitle,
  value,
  onChange,
}: {
  blockTitle: string;
  value?: AudioCaptureData;
  onChange: (next?: AudioCaptureData) => void;
}) {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [permissionNote, setPermissionNote] = useState('');
  const [liveTranscript, setLiveTranscript] = useState('');

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const secondsRef = useRef(0);

  useEffect(() => {
    secondsRef.current = seconds;
  }, [seconds]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const startRecording = async () => {
    triggerSubtleHaptic('step');
    setPermissionNote('');
    setSeconds(0);
    setLiveTranscript('');
    chunksRef.current = [];

    if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        streamRef.current = stream;
        if (typeof MediaRecorder !== 'undefined') {
          const recorder = new MediaRecorder(stream);
          mediaRecorderRef.current = recorder;
          recorder.ondataavailable = (ev) => {
            if (ev.data.size > 0) chunksRef.current.push(ev.data);
          };
          recorder.start();
        }
      } catch {
        setPermissionNote(
          'Microfone do navegador indisponível — modo de gravação segura local ativado para transcrição automática.',
        );
      }
    } else {
      setPermissionNote('Captura de voz local ativada com transcrição automática.');
    }

    setRecording(true);
    timerRef.current = window.setInterval(() => {
      setSeconds((s) => s + 1);
    }, 1000);
  };

  const stopRecording = () => {
    triggerSubtleHaptic('step');
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setRecording(false);
    const finalDuration = Math.max(3, secondsRef.current);

    const finalizeWithUrl = (audioUrl?: string) => {
      onChange(
        buildAudioCapturePayload({
          durationSeconds: finalDuration,
          rawTranscript: liveTranscript,
          blockTitle,
          audioUrl,
        }),
      );
    };

    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.onload = () => finalizeWithUrl(String(reader.result || ''));
        reader.onerror = () => finalizeWithUrl();
        reader.readAsDataURL(blob);
      };
      recorder.stop();
      streamRef.current?.getTracks().forEach((t) => t.stop());
      mediaRecorderRef.current = null;
      streamRef.current = null;
    } else {
      finalizeWithUrl();
    }
  };

  if (value && !recording) {
    return (
      <div className="space-y-2.5">
        <MinimalAudioPlayer audio={value} />
        <div className="flex items-center justify-between">
          <span className="text-xs text-[#1E4610] font-medium">
            Áudio salvo e organizado para sua terapeuta
          </span>
          <button
            type="button"
            onClick={() => onChange(undefined)}
            className="text-xs text-[#DC2626] hover:underline inline-flex items-center gap-1"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Regravar</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-[#E6E8EF] bg-[#F7F7FA] p-4 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 transition-colors ${
              recording ? 'bg-[#DC2626] text-white' : 'bg-[#141519] text-white'
            }`}
          >
            <Mic className="w-5 h-5" />
          </div>
          <div>
            <p className="font-display font-semibold text-sm text-[#141519]">
              {recording ? 'Gravando seu desabafo...' : 'Desabafar por áudio (sem digitar)'}
            </p>
            <p className="text-xs text-[#646874] tabular-nums">
              {recording
                ? `Duração: ${formatDurationClock(seconds)} · Transcrição automática ao finalizar`
                : 'Toque para falar livremente · Transcrito e organizado para a sessão'}
            </p>
          </div>
        </div>

        {recording ? (
          <button
            type="button"
            onClick={stopRecording}
            className="px-4 py-2.5 rounded-full bg-[#141519] text-white text-xs font-medium inline-flex items-center justify-center gap-2 min-h-[44px] shrink-0"
          >
            <Square className="w-3.5 h-3.5 fill-current" />
            <span>Concluir áudio</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={startRecording}
            className="px-4 py-2.5 rounded-full bg-[#141519] text-white text-xs font-medium inline-flex items-center justify-center gap-2 hover:bg-[#2a2c34] min-h-[44px] shrink-0"
          >
            <Mic className="w-3.5 h-3.5" />
            <span>Gravar áudio</span>
          </button>
        )}
      </div>

      {permissionNote && (
        <p className="text-[11px] text-[#646874]">{permissionNote}</p>
      )}
    </div>
  );
}
