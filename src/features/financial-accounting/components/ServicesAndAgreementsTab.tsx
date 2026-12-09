import React from 'react';
import {
  Briefcase,
  CheckCircle2,
  Clock,
  FileCheck2,
  ShieldCheck,
} from 'lucide-react';
import { usePersonappData } from '@/src/app/PersonappContext';
import { formatSignedMinutes } from '@/packages/core/src/index';
import { formatCurrencyBRL } from '@/packages/utils/src/index';

interface ServicesAndAgreementsTabProps {
  onNotify?: (msg: string) => void;
}

export function ServicesAndAgreementsTab({ onNotify }: ServicesAndAgreementsTabProps) {
  const { state, updateSessionPolicy } = usePersonappData();
  const policy = state.sessionPolicy;

  const serviceCatalog = [
    {
      id: 'srv-terapia-individual',
      name: 'Sessão de Psicoterapia Individual (Online / Presencial)',
      duration: `${policy.defaultContractedMinutes} min`,
      price: 240,
      kind: 'Avulsa ou Pacote',
    },
    {
      id: 'srv-pacote-mensal',
      name: 'Pacote Mensal de Acompanhamento (4 Sessões)',
      duration: `4 × ${policy.defaultContractedMinutes} min`,
      price: 880,
      kind: 'Termo de Ciência ativo',
    },
    {
      id: 'srv-avaliacao-inicial',
      name: 'Avaliação Clínica Inicial & Anamnese Estruturada',
      duration: '60 min',
      price: 280,
      kind: 'Primeira consulta',
    },
  ];

  return (
    <div
      data-testid="services-and-agreements-tab"
      className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
    >
      {/* Left 7 cols: Catálogo de Serviços & Acordos Ativos por Paciente */}
      <div className="lg:col-span-7 space-y-6">
        <section className="bg-white rounded-3xl border border-[#E6E8EF] p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-[#EFECFF] text-[#5B3FD6] flex items-center justify-center shrink-0">
              <Briefcase className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-display font-bold text-base text-[#141519]">
                Catálogo de Serviços Clínicos
              </h2>
              <p className="text-xs text-[#646874]">
                Valores e durações padrão aplicados no agendamento e nos recibos fiscais.
              </p>
            </div>
          </div>

          <div className="divide-y divide-[#F0F1F6]">
            {serviceCatalog.map((srv) => (
              <div
                key={srv.id}
                className="py-3.5 first:pt-1 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#141519]">{srv.name}</p>
                  <p className="text-xs text-[#646874]">
                    {srv.duration} · {srv.kind}
                  </p>
                </div>
                <span className="font-mono text-sm font-bold tabular-nums text-[#141519] shrink-0">
                  {formatCurrencyBRL(srv.price)}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-white rounded-3xl border border-[#E6E8EF] p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-[#EAFAD8] text-[#1E4610] flex items-center justify-center shrink-0">
              <FileCheck2 className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-display font-bold text-base text-[#141519]">
                Acordos Terapêuticos Ativos ({state.patientSessionAccounts.length})
              </h2>
              <p className="text-xs text-[#646874]">
                Modalidade financeira, banco de minutos e saldo contratado por paciente.
              </p>
            </div>
          </div>

          <div className="divide-y divide-[#F0F1F6]">
            {state.patientSessionAccounts.map((acc) => (
              <div
                key={acc.patientId}
                className="py-3.5 first:pt-1 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#141519]">{acc.patientName}</p>
                  <p className="text-xs text-[#646874]">
                    {acc.billingMode === 'pacote'
                      ? `${acc.packageName ?? 'Pacote'} · ${acc.packageRemainingCredits}/${acc.packageTotalCredits} sessões restantes`
                      : `Sessão Avulsa · ${formatCurrencyBRL(acc.sessionPrice)}`}
                  </p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-xs font-mono font-semibold text-[#5B3FD6] tabular-nums">
                    Banco {formatSignedMinutes(acc.minuteBankDelta)}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1E4610] bg-[#EAFAD8] px-2.5 py-0.5 rounded-full">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>Acordo ativo</span>
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Right 5 cols: Regras do Contrato Terapêutico & Política de Faltas */}
      <section className="lg:col-span-5 bg-white rounded-3xl border border-[#E6E8EF] p-6 space-y-5">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-2xl bg-[#FFF2E2] text-[#A23B1B] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div>
            <h2 className="font-display font-bold text-base text-[#141519]">
              Regras de Acordo &amp; Faltas
            </h2>
            <p className="text-xs text-[#646874]">
              Políticas aplicadas automaticamente no Motor de Sessões e no Termo de Ciência.
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl bg-[#F7F7FA] p-4 space-y-2.5">
            <p className="text-xs font-semibold text-[#141519] flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#5B3FD6]" />
              <span>Janela mínima para remarcação sem cobrança</span>
            </p>
            <div className="flex items-center gap-1.5">
              {[12, 24, 48].map((hours) => (
                <button
                  key={hours}
                  type="button"
                  onClick={() => {
                    updateSessionPolicy({ cancellationWindowHours: hours });
                    onNotify?.(`Janela de cancelamento ajustada para ${hours}h.`);
                  }}
                  className={`flex-1 py-2 rounded-full text-xs font-semibold transition-colors ${
                    policy.cancellationWindowHours === hours
                      ? 'bg-[#141519] text-white'
                      : 'bg-white text-[#646874] hover:text-[#141519]'
                  }`}
                >
                  {hours}h antes
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-[#F7F7FA] p-4 space-y-2.5">
            <p className="text-xs font-semibold text-[#141519]">
              Duração padrão contratada por sessão
            </p>
            <div className="flex items-center gap-1.5">
              {[45, 50, 60].map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => {
                    updateSessionPolicy({ defaultContractedMinutes: mins });
                    onNotify?.(`Duração padrão definida para ${mins} min.`);
                  }}
                  className={`flex-1 py-2 rounded-full font-mono text-xs font-semibold transition-colors ${
                    policy.defaultContractedMinutes === mins
                      ? 'bg-[#141519] text-white'
                      : 'bg-white text-[#646874] hover:text-[#141519]'
                  }`}
                >
                  {mins} min
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-[#F7F7FA] p-4 space-y-2.5">
            <p className="text-xs font-semibold text-[#141519]">
              Política de Pendência Financeira na Sala
            </p>
            <div className="flex items-center gap-1.5">
              {(
                [
                  { id: 'alerta_liberacao_manual', label: 'Alerta + Liberação' },
                  { id: 'bloqueio_automatico', label: 'Bloqueio Automático' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    updateSessionPolicy({ financialGatePolicy: opt.id });
                    onNotify?.(`Política da sala atualizada para "${opt.label}".`);
                  }}
                  className={`flex-1 py-2 rounded-full text-xs font-semibold transition-colors ${
                    policy.financialGatePolicy === opt.id
                      ? 'bg-[#141519] text-white'
                      : 'bg-white text-[#646874] hover:text-[#141519]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <p className="text-[11px] text-[#646874] leading-relaxed">
              No modo <strong>Alerta + Liberação</strong>, o profissional visualiza a pendência no cabeçalho e pode liberar o atendimento sem interromper o acolhimento clínico.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
