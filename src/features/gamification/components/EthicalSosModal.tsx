import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  HeartHandshake,
  Moon,
  PhoneCall,
  Send,
  ShieldAlert,
  Users,
  Wind,
  X,
} from 'lucide-react';
import {
  getEligibleSosProfessionals,
  isQuietHoursActive,
} from '@/packages/core/src/index';
import { usePersonappData } from '@/src/app/PersonappContext';

const GROUNDING_54321 = [
  { count: '5', label: 'coisas que você consegue ver ao seu redor agora' },
  { count: '4', label: 'superfícies ou texturas que você pode tocar com as mãos' },
  { count: '3', label: 'sons suaves ou distantes que você consegue perceber' },
  { count: '2', label: 'cheiros presentes no ambiente' },
  { count: '1', label: 'respiração lenta soltando os ombros' },
];

type BreathingPhase = 'inspire' | 'segure' | 'expire';

const PHASE_SECONDS: Record<BreathingPhase, number> = {
  inspire: 4,
  segure: 7,
  expire: 8,
};

const PHASE_LABEL: Record<BreathingPhase, string> = {
  inspire: 'Inspire devagar pelo nariz',
  segure: 'Sustente com suavidade',
  expire: 'Expire longo pela boca',
};

export function EthicalSosModal({
  open,
  onClose,
  onNotify,
}: {
  open: boolean;
  onClose: () => void;
  onNotify?: (msg: string) => void;
}) {
  const { state, sendEthicalSosSignal } = usePersonappData();

  const eligiblePros = useMemo(
    () => getEligibleSosProfessionals(state.links, state.professionals),
    [state.links, state.professionals],
  );

  const [activeStep, setActiveStep] = useState<1 | 2 | 3>(1);
  const [breathingRunning, setBreathingRunning] = useState(true);
  const [phase, setPhase] = useState<BreathingPhase>('inspire');
  const [secondsLeft, setSecondsLeft] = useState<number>(4);
  const [checkedGrounding, setCheckedGrounding] = useState<string[]>([]);

  const [selectedProId, setSelectedProId] = useState<string>(
    () => eligiblePros[0]?.professional.id ?? '',
  );
  const [sosNote, setSosNote] = useState('');
  const [sentResult, setSentResult] = useState<{
    proName: string;
    quietHoursActive: boolean;
  } | null>(null);

  useEffect(() => {
    if (!open) return;
    setActiveStep(1);
    setBreathingRunning(true);
    setPhase('inspire');
    setSecondsLeft(4);
    setSentResult(null);
    setSosNote('');
  }, [open]);

  useEffect(() => {
    if (eligiblePros.length > 0 && !eligiblePros.some((e) => e.professional.id === selectedProId)) {
      setSelectedProId(eligiblePros[0].professional.id);
    }
  }, [eligiblePros, selectedProId]);

  useEffect(() => {
    if (!open || !breathingRunning) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev > 1) return prev - 1;
        setPhase((curr) => {
          const next: BreathingPhase =
            curr === 'inspire' ? 'segure' : curr === 'segure' ? 'expire' : 'inspire';
          setSecondsLeft(PHASE_SECONDS[next]);
          return next;
        });
        return 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [open, breathingRunning]);

  if (!open) return null;

  const quietHoursActive = isQuietHoursActive({
    outOfOffice: state.smartChatOutOfOffice,
  });

  const toggleGroundingItem = (count: string) => {
    setCheckedGrounding((prev) =>
      prev.includes(count) ? prev.filter((c) => c !== count) : [...prev, count],
    );
  };

  const handleSendSos = () => {
    const target = eligiblePros.find((e) => e.professional.id === selectedProId) ?? eligiblePros[0];
    if (!target) return;
    const res = sendEthicalSosSignal({
      professionalId: target.professional.id,
      noteSummary: sosNote,
    });
    if (res.ok) {
      setSentResult({
        proName: target.professional.name,
        quietHoursActive: res.quietHoursActive,
      });
      onNotify?.(`Sinalização ética de apoio registrada para ${target.professional.name}.`);
    }
  };

  const circleScale =
    phase === 'inspire' ? 'scale-110 bg-[#D6F9A7]' : phase === 'segure' ? 'scale-110 bg-[#EFECFF]' : 'scale-95 bg-[#F7F7FA]';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Plano de Apoio Imediato"
      data-testid="ethical-sos-modal"
      className="fixed inset-0 z-50 bg-[#141519]/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="bg-white rounded-3xl border border-[#E6E8EF] shadow-2xl w-full max-w-2xl overflow-hidden my-auto">
        {/* Header */}
        <div className="px-6 py-4 bg-[#EFECFF] border-b border-[#DCD2FF] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white text-[#2D205F] flex items-center justify-center shrink-0">
              <HeartHandshake className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display font-bold text-base sm:text-lg text-[#141519]">
                Você não está sozinha neste momento
              </h2>
              <p className="text-xs text-[#2D205F]">
                Respire no seu tempo. Siga os passos abaixo com acolhimento.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar apoio imediato"
            data-testid="sos-close-btn"
            className="w-9 h-9 rounded-full bg-white text-[#141519] hover:bg-[#141519] hover:text-white flex items-center justify-center transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Step Navigation */}
        <div className="px-6 pt-4 pb-2 flex flex-wrap gap-2 border-b border-[#F0F1F6]">
          <button
            type="button"
            onClick={() => setActiveStep(1)}
            className={`px-3.5 py-2 rounded-full text-xs font-semibold transition-colors ${
              activeStep === 1
                ? 'bg-[#141519] text-white'
                : 'bg-[#F7F7FA] text-[#4B4F5C] hover:text-[#141519]'
            }`}
          >
            Passo 1 · Aterramento
          </button>
          <button
            type="button"
            onClick={() => setActiveStep(2)}
            className={`px-3.5 py-2 rounded-full text-xs font-semibold transition-colors ${
              activeStep === 2
                ? 'bg-[#141519] text-white'
                : 'bg-[#F7F7FA] text-[#4B4F5C] hover:text-[#141519]'
            }`}
          >
            Passo 2 · Rede &amp; CVV 188
          </button>
          {eligiblePros.length > 0 && (
            <button
              type="button"
              onClick={() => setActiveStep(3)}
              data-testid="sos-step-3-tab"
              className={`px-3.5 py-2 rounded-full text-xs font-semibold transition-colors ${
                activeStep === 3
                  ? 'bg-[#5B3FD6] text-white'
                  : 'bg-[#EFECFF] text-[#2D205F] hover:bg-[#DCD2FF]'
              }`}
            >
              Passo 3 · Sinalizar Profissional
            </button>
          )}
        </div>

        <div className="p-6 space-y-5 max-h-[70vh] overflow-y-auto">
          {/* STEP 1: Aterramento Imediato */}
          {activeStep === 1 && (
            <div data-testid="sos-step-1-content" className="space-y-5">
              <div className="rounded-3xl bg-[#F7F7FA] border border-[#E6E8EF] p-5 flex flex-col sm:flex-row items-center gap-5">
                <div className="relative w-32 h-32 flex items-center justify-center shrink-0">
                  <div
                    className={`w-28 h-28 rounded-full border-2 border-[#141519]/15 flex flex-col items-center justify-center transition-all duration-1000 ${circleScale}`}
                  >
                    <span className="font-mono font-bold text-2xl tabular-nums text-[#141519]">
                      {secondsLeft}s
                    </span>
                    <span className="text-[10px] font-semibold uppercase tracking-wide text-[#4B4F5C]">
                      {phase}
                    </span>
                  </div>
                </div>

                <div className="space-y-2.5 text-center sm:text-left">
                  <div className="flex items-center justify-center sm:justify-start gap-1.5 text-xs font-semibold text-[#2D205F]">
                    <Wind className="w-4 h-4" />
                    <span>Respiração Guiada 4-7-8</span>
                  </div>
                  <p className="font-display font-bold text-base text-[#141519]">
                    {PHASE_LABEL[phase]}
                  </p>
                  <p className="text-xs text-[#646874]">
                    Solte a mandíbula e acompanhe o ritmo por 3 ciclos para reduzir o pico de ansiedade.
                  </p>
                  <button
                    type="button"
                    onClick={() => setBreathingRunning((prev) => !prev)}
                    className="px-4 py-2 rounded-full bg-white border border-[#E6E8EF] text-xs font-semibold text-[#141519] hover:border-[#141519] transition-colors"
                  >
                    {breathingRunning ? 'Pausar ritmo' : 'Retomar respiração'}
                  </button>
                </div>
              </div>

              <div className="space-y-2.5">
                <p className="text-xs font-semibold text-[#141519]">
                  Aterramento 5-4-3-2-1 (opcional — toque para marcar enquanto observa)
                </p>
                <div className="space-y-2">
                  {GROUNDING_54321.map((item) => {
                    const done = checkedGrounding.includes(item.count);
                    return (
                      <button
                        key={item.count}
                        type="button"
                        onClick={() => toggleGroundingItem(item.count)}
                        className={`w-full text-left px-3.5 py-2.5 rounded-2xl border text-xs flex items-center gap-3 transition-colors ${
                          done
                            ? 'bg-[#EAFAD8] border-[#CDEEA5] text-[#1E4610]'
                            : 'bg-white border-[#E6E8EF] text-[#141519] hover:bg-[#F7F7FA]'
                        }`}
                      >
                        <span className="w-6 h-6 rounded-full bg-[#141519] text-white font-mono font-bold text-[11px] flex items-center justify-center shrink-0">
                          {item.count}
                        </span>
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setActiveStep(2)}
                  className="px-5 py-2.5 rounded-full bg-[#141519] text-white text-xs font-semibold hover:bg-[#2a2c34] transition-colors"
                >
                  Ir para Rede de Apoio e 188
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: Rede de Apoio e Urgência Pública */}
          {activeStep === 2 && (
            <div data-testid="sos-step-2-content" className="space-y-4">
              <div className="rounded-2xl bg-[#FFF7ED] border border-[#FDBA74] p-4 space-y-2">
                <div className="flex items-start gap-2.5">
                  <ShieldAlert className="w-4 h-4 text-[#9A3412] shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="font-display font-bold text-sm text-[#141519]">
                      CVV — Apoio Emocional Gratuito 24h · Ligue 188
                    </p>
                    <p className="text-xs text-[#4B4F5C] leading-relaxed">
                      Se houver risco imediato ou necessidade de conversa urgente agora, acione o{' '}
                      <strong>188 (CVV — telefone ou chat 24h em cvv.org.br)</strong> ou o{' '}
                      <strong>SAMU 192</strong>. O Personapp não substitui serviços de urgência médica ou pronto-socorro.
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 pt-1 pl-6">
                  <a
                    href="tel:188"
                    className="px-4 py-2 rounded-full bg-[#141519] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <PhoneCall className="w-3.5 h-3.5" />
                    <span>Ligar 188 (CVV)</span>
                  </a>
                  <a
                    href="tel:192"
                    className="px-4 py-2 rounded-full bg-white border border-[#E6E8EF] text-[#141519] text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <span>SAMU 192</span>
                  </a>
                </div>
              </div>

              <div className="space-y-2.5">
                <p className="text-xs font-semibold text-[#141519] flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-[#5B3FD6]" />
                  <span>Pessoas de confiança da sua rede pessoal</span>
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {state.trustedContacts.map((contact) => (
                    <div
                      key={contact.id}
                      className="rounded-2xl border border-[#E6E8EF] bg-[#FAFBFD] p-3.5 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="font-display font-bold text-xs text-[#141519] truncate">
                          {contact.name}
                        </p>
                        <p className="text-[11px] text-[#646874] truncate">{contact.relation}</p>
                        <p className="text-xs font-mono text-[#141519] mt-1">
                          {contact.phoneLabel}
                        </p>
                      </div>
                      <a
                        href={`tel:${contact.phoneLabel.replace(/\D/g, '')}`}
                        aria-label={`Ligar para ${contact.name}`}
                        className="w-9 h-9 rounded-full bg-white border border-[#E6E8EF] text-[#141519] hover:bg-[#141519] hover:text-white flex items-center justify-center shrink-0 transition-colors"
                      >
                        <PhoneCall className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  ))}
                </div>
              </div>

              {eligiblePros.length > 0 && (
                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    onClick={() => setActiveStep(3)}
                    className="px-5 py-2.5 rounded-full bg-[#5B3FD6] text-white text-xs font-semibold hover:bg-[#4c32bc] transition-colors"
                  >
                    Avançar para Sinalização Ética
                  </button>
                </div>
              )}
            </div>
          )}

          {/* STEP 3: Opt-in Ethical Signal to Linked Professional */}
          {activeStep === 3 && eligiblePros.length > 0 && (
            <div data-testid="sos-step-3-content" className="space-y-4">
              {quietHoursActive && (
                <div className="rounded-2xl bg-[#FFF7ED] border border-[#FDBA74] p-3.5 flex items-start gap-2.5 text-xs text-[#9A3412]">
                  <Moon className="w-4 h-4 shrink-0 mt-0.5" />
                  <p className="leading-relaxed">
                    <strong>Horário de descanso / fora de expediente:</strong> seu profissional não está em plantão 24h. O aviso ficará destacado com prioridade no painel clínico assim que retomar o expediente. Para urgências imediatas, ligue 188 (CVV).
                  </p>
                </div>
              )}

              {sentResult ? (
                <div
                  data-testid="sos-sent-confirmation"
                  className="rounded-3xl bg-[#F8FDF2] border border-[#CDEEA5] p-5 space-y-2 text-center"
                >
                  <CheckCircle2 className="w-8 h-8 text-[#1E4610] mx-auto" />
                  <p className="font-display font-bold text-base text-[#141519]">
                    Sinalização enviada para {sentResult.proName}
                  </p>
                  <p className="text-xs text-[#4B4F5C] max-w-md mx-auto">
                    Seu pedido foi destacado no painel clínico sem expor suas notas privadas do diário. Continue respirando devagar e mantenha sua rede de apoio por perto.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="block text-xs font-semibold text-[#141519]">
                      Profissional com consentimento SOS ativo (opt-in)
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {eligiblePros.map(({ professional }) => {
                        const selected = selectedProId === professional.id;
                        return (
                          <button
                            key={professional.id}
                            type="button"
                            onClick={() => setSelectedProId(professional.id)}
                            className={`text-left p-3 rounded-2xl border transition-colors ${
                              selected
                                ? 'bg-[#EFECFF] border-[#5B3FD6]'
                                : 'bg-[#F7F7FA] border-[#E6E8EF]'
                            }`}
                          >
                            <p className="text-xs font-bold text-[#141519]">
                              {professional.name}
                            </p>
                            <p className="text-[11px] text-[#646874]">
                              {professional.role} · {professional.registryCode}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="sos-context-note"
                      className="block text-xs font-semibold text-[#141519]"
                    >
                      Recado breve opcional
                    </label>
                    <textarea
                      id="sos-context-note"
                      rows={2}
                      value={sosNote}
                      onChange={(e) => setSosNote(e.target.value)}
                      placeholder="Ex.: Estou com ansiedade intensa hoje e gostaria de alinhar um apoio quando você puder responder."
                      className="w-full px-3.5 py-2.5 rounded-2xl bg-[#F7F7FA] border border-[#E6E8EF] text-xs text-[#141519] focus:outline-none focus:border-[#5B3FD6] resize-none"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={handleSendSos}
                    data-testid="sos-send-signal-btn"
                    className="w-full py-3 px-5 rounded-full bg-[#5B3FD6] text-white text-xs font-semibold hover:bg-[#4c32bc] transition-colors inline-flex items-center justify-center gap-2 min-h-[44px]"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>
                      Enviar sinalização de apoio para{' '}
                      {eligiblePros.find((e) => e.professional.id === selectedProId)
                        ?.professional.name ?? eligiblePros[0].professional.name}
                    </span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
