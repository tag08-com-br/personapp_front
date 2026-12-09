import type { AudioCaptureData, PhotoAttachmentData } from '@/src/entities';

export function triggerSubtleHaptic(kind: 'flip' | 'step' | 'celebrate' = 'step'): boolean {
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') {
    return false;
  }
  try {
    if (kind === 'flip') return navigator.vibrate(14);
    if (kind === 'celebrate') return navigator.vibrate([18, 30, 26]);
    return navigator.vibrate(12);
  } catch {
    return false;
  }
}

export function createSoftChimeWavDataUrl(durationSec = 2): string {
  const sampleRate = 8000;
  const numSamples = Math.max(4000, Math.min(24000, Math.round(durationSec * sampleRate)));
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i += 1) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + numSamples * 2, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(36, 'data');
  view.setUint32(40, numSamples * 2, true);

  for (let i = 0; i < numSamples; i += 1) {
    const t = i / sampleRate;
    const envelope = Math.sin((Math.PI * i) / numSamples);
    const wave =
      (Math.sin(2 * Math.PI * 330 * t) * 0.4 + Math.sin(2 * Math.PI * 440 * t) * 0.25) *
      envelope *
      0.18;
    view.setInt16(44 + i * 2, Math.max(-32767, Math.min(32767, Math.round(wave * 32767))), true);
  }

  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return `data:audio/wav;base64,${btoa(binary)}`;
}

export function organizeAutoTranscript(params: {
  rawTranscript?: string;
  durationSeconds: number;
  blockTitle: string;
}): string {
  const cleaned = params.rawTranscript?.trim();
  if (cleaned) return cleaned;
  return `Desabafo em áudio (${params.durationSeconds}s) sobre "${params.blockTitle}": percebi a tensão aumentar no fim da tarde, fiz uma pausa curta e consegui organizar melhor o que preciso levar para a sessão.`;
}

export function buildAudioCapturePayload(params: {
  durationSeconds: number;
  rawTranscript?: string;
  blockTitle: string;
  audioUrl?: string;
}): AudioCaptureData {
  const safeDuration = Math.max(1, params.durationSeconds);
  const peaks = Array.from({ length: 16 }, (_, idx) => {
    const base = 28 + ((idx * 19 + safeDuration * 11) % 58);
    return Math.min(92, Math.max(22, base));
  });

  return {
    durationSeconds: safeDuration,
    transcript: organizeAutoTranscript({
      rawTranscript: params.rawTranscript,
      durationSeconds: safeDuration,
      blockTitle: params.blockTitle,
    }),
    audioUrl: params.audioUrl || createSoftChimeWavDataUrl(Math.min(3, safeDuration)),
    waveformPeaks: peaks,
  };
}

export function readImageFileAsPhotoData(file: File): Promise<PhotoAttachmentData> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      resolve({
        name: file.name,
        dataUrl: String(reader.result || ''),
        caption: 'Registro visual anexado pelo paciente',
      });
    };
    reader.onerror = () => reject(new Error('Não foi possível ler a imagem selecionada.'));
    reader.readAsDataURL(file);
  });
}

export function createQuickSnapshotPhotoData(label = 'Registro de Caderno / Ambiente'): PhotoAttachmentData {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="280" viewBox="0 0 480 280">
    <rect width="480" height="280" rx="24" fill="#EFECFF"/>
    <rect x="36" y="34" width="408" height="212" rx="18" fill="#FFFFFF" stroke="#C7B8FF" stroke-width="2"/>
    <circle cx="96" cy="96" r="24" fill="#D6F9A7"/>
    <rect x="138" y="80" width="240" height="14" rx="7" fill="#141519"/>
    <rect x="138" y="106" width="168" height="10" rx="5" fill="#646874" opacity="0.45"/>
    <rect x="72" y="148" width="336" height="10" rx="5" fill="#646874" opacity="0.25"/>
    <rect x="72" y="170" width="290" height="10" rx="5" fill="#646874" opacity="0.25"/>
    <rect x="72" y="198" width="150" height="22" rx="11" fill="#B8F57B"/>
  </svg>`;
  return {
    name: 'registro-ambiente.svg',
    dataUrl: `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`,
    caption: label,
  };
}
