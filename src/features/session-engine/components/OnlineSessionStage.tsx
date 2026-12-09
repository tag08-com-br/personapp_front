import React, { useState } from 'react';
import {
  Ban,
  Mic,
  MicOff,
  PhoneCall,
  ShieldCheck,
  Video,
  VideoOff,
} from 'lucide-react';
import type { ClinicalSessionRecord } from '@/src/entities';

export function OnlineSessionStage({
  session,
  isProfessional,
  remoteName,
  remoteAvatar,
  selfName,
  selfAvatar,
}: {
  session: ClinicalSessionRecord;
  isProfessional: boolean;
  remoteName: string;
  remoteAvatar?: string;
  selfName: string;
  selfAvatar?: string;
}) {
  const [micMuted, setMicMuted] = useState(false);
  const [camOff, setCamOff] = useState(false);

  const isAudioOnly = session.modality === 'online_audio';
  const isLive = session.status === 'em_andamento';

  return (
    <div className="space-y-4">
      <div className="bg-[#141519] text-white rounded-3xl overflow-hidden border border-[#272932]">
        {/* Stage Header */}
        <div className="px-5 py-3.5 border-b border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            {isAudioOnly ? (
              <PhoneCall className="w-4 h-4 text-[#C3AEFF]" />
            ) : (
              <Video className="w-4 h-4 text-[#C5F88E]" />
            )}
            <span className="font-display font-semibold">
              {isAudioOnly
                ? 'Ligação Criptografada de Áudio no App'
                : 'Sala de Vídeo Criptografada Ponta a Ponta'}
            </span>
          </div>
          <div className="flex items-center gap-2 text-[11px] text-white/70 font-mono">
            <ShieldCheck className="w-3.5 h-3.5 text-[#C5F88E]" />
            <span>
              {session.proof.channelLogId
                ? `Log ${session.proof.channelLogId}`
                : 'Aguardando início para gerar log'}
            </span>
          </div>
        </div>

        {/* Visual Stage */}
        {isAudioOnly ? (
          <div className="px-6 py-10 flex flex-col items-center justify-center text-center space-y-5 bg-gradient-to-b from-[#1A1C24] to-[#141519]">
            <div className="flex items-center gap-6">
              <div className="flex flex-col items-center gap-2">
                {remoteAvatar ? (
                  <img
                    src={remoteAvatar}
                    alt={remoteName}
                    className="w-20 h-20 rounded-full object-cover border-2 border-[#C3AEFF]"
                  />
                ) : (
                  <div className="w-20 h-20 rounded-full bg-[#C3AEFF] text-[#141519] font-display font-bold text-xl flex items-center justify-center">
                    {remoteName.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <span className="text-xs font-medium text-white">{remoteName}</span>
              </div>

              <div className="flex items-end gap-1 h-8" aria-hidden="true">
                {[14, 24, 18, 30, 22, 16, 26].map((h, i) => (
                  <span
                    key={i}
                    className="w-1.5 rounded-full bg-[#C3AEFF]/80"
                    style={{ height: `${isLive && !micMuted ? h : 6}px` }}
                  />
                ))}
              </div>

              <div className="flex flex-col items-center gap-2">
                {selfAvatar ? (
                  <img
                    src={selfAvatar}
                    alt={selfName}
                    className="w-20 h-20 rounded-full object-cover border-2 border-white/25"
                  />
                ) : (
                  <div className="w-20 h-20 rounded-full bg-white/15 text-white font-display font-bold text-xl flex items-center justify-center">
                    {selfName.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <span className="text-xs text-white/75">{selfName}</span>
              </div>
            </div>

            <div className="space-y-1">
              <p className="font-display font-semibold text-sm text-white">
                {isLive
                  ? 'Áudio ativo · Entrada e permanência registradas automaticamente'
                  : 'Canal de áudio pronto para iniciar a sessão'}
              </p>
              <p className="text-xs text-white/65">
                Câmera desligada por escolha da modalidade Online · Áudio.
              </p>
            </div>
          </div>
        ) : (
          <div className="relative aspect-[16/10] bg-[#1E2028] overflow-hidden">
            {remoteAvatar ? (
              <img
                src={remoteAvatar}
                alt={`Vídeo de ${remoteName}`}
                className="w-full h-full object-cover object-top opacity-95"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-[#232530]">
                <div className="w-24 h-24 rounded-full bg-[#C3AEFF] text-[#141519] font-display font-bold text-3xl flex items-center justify-center">
                  {remoteName.slice(0, 2).toUpperCase()}
                </div>
              </div>
            )}

            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/25 pointer-events-none" />

            {/* Remote participant caption */}
            <div className="absolute bottom-4 left-4 text-white">
              <p className="font-display font-bold text-sm">{remoteName}</p>
              <p className="text-[11px] text-white/75">
                {isLive
                  ? `Em atendimento · Iniciada às ${session.proof.startedAtLabel ?? session.timeLabel}`
                  : isProfessional
                    ? 'Sala preparada · Clique em "Iniciar Sessão" acima para conectar'
                    : 'Sala pronta · Aguardando início da especialista'}
              </p>
            </div>

            {/* Self Picture-in-Picture */}
            <div className="absolute top-4 right-4 w-28 sm:w-36 aspect-[4/3] rounded-2xl overflow-hidden border border-white/25 bg-[#141519] shadow-lg">
              {!camOff && selfAvatar ? (
                <img
                  src={selfAvatar}
                  alt={selfName}
                  className="w-full h-full object-cover object-top"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-white/70 text-[11px] gap-1">
                  <VideoOff className="w-4 h-4" />
                  <span>Câmera desligada</span>
                </div>
              )}
              <span className="absolute bottom-1.5 left-2 text-[10px] font-medium text-white drop-shadow">
                Você
              </span>
            </div>
          </div>
        )}

        {/* Controls Footer */}
        <div className="px-5 py-3.5 bg-[#141519] border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMicMuted((prev) => !prev)}
              aria-label={micMuted ? 'Ativar microfone' : 'Silenciar microfone'}
              className={`px-3.5 py-2 rounded-full text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                micMuted
                  ? 'bg-[#FFD5BA] text-[#141519]'
                  : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              {micMuted ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
              <span>{micMuted ? 'Microfone mudo' : 'Microfone ativo'}</span>
            </button>

            {!isAudioOnly && (
              <button
                type="button"
                onClick={() => setCamOff((prev) => !prev)}
                aria-label={camOff ? 'Ligar câmera' : 'Desligar câmera'}
                className={`px-3.5 py-2 rounded-full text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                  camOff
                    ? 'bg-[#FFD5BA] text-[#141519]'
                    : 'bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                {camOff ? <VideoOff className="w-3.5 h-3.5" /> : <Video className="w-3.5 h-3.5" />}
                <span>{camOff ? 'Câmera desligada' : 'Câmera ativa'}</span>
              </button>
            )}
          </div>

          <span className="text-[11px] text-white/65">
            Comprovação automática de entrada/saída ativa
          </span>
        </div>
      </div>

      {/* Explicit Policy Rule: Chat strictly blocked as a session channel */}
      <div className="rounded-2xl bg-[#F7F7FA] px-4 py-3 flex items-start gap-2.5">
        <Ban className="w-4 h-4 text-[#646874] shrink-0 mt-0.5" />
        <p className="text-xs text-[#4B4F5C] leading-relaxed">
          <strong className="text-[#141519]">Chat bloqueado como canal de sessão:</strong> sessões
          online no Personapp ocorrem exclusivamente por Vídeo ou Áudio dentro do aplicativo. Use a
          aba <em>Recados Rápidos</em> na lateral apenas para avisos pontuais (ex: link de leitura ou
          atraso).
        </p>
      </div>
    </div>
  );
}
