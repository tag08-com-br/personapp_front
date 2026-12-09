import React, { useState } from 'react';
import { ChevronDown, ChevronUp, ClipboardList, History, RefreshCw } from 'lucide-react';
import { useAnamnesis } from '../hooks/useAnamnesis';

function formatAnswerValue(val: string | string[] | number | boolean): string {
  if (typeof val === 'boolean') return val ? 'Sim' : 'Não';
  if (Array.isArray(val)) return val.join(', ');
  return String(val);
}

export function AnamnesisProfileSection() {
  const {
    anamnesisCompleted,
    latestBaseSubmission,
    patientHistory,
    pendingRequests,
    openAnamnesisModal,
  } = useAnamnesis();

  const [expandedId, setExpandedId] = useState<string | null>(null);

  return (
    <section
      aria-label="Minha Anamnese e Histórico"
      className="bg-white rounded-3xl border border-[#E6E8EF] p-6 space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-lg text-[#141519]">Minha Anamnese</h2>
          <p className="text-sm text-[#646874] mt-0.5">
            {anamnesisCompleted && latestBaseSubmission
              ? `Anamnese Inicial atualizada em ${latestBaseSubmission.completedAtLabel} · Histórico preservado`
              : 'Pendente (Fazer agora) — Complete quando sentir que é um bom momento.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => openAnamnesisModal({ mode: 'base' })}
          className={`px-5 py-2.5 rounded-full text-xs font-medium transition-colors inline-flex items-center gap-2 whitespace-nowrap self-start sm:self-center ${
            anamnesisCompleted
              ? 'border border-[#E6E8EF] bg-[#F7F7FA] text-[#141519] hover:border-[#141519]'
              : 'bg-[#141519] text-white hover:bg-[#2a2c34]'
          }`}
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>{anamnesisCompleted ? 'Atualizar / Refazer' : 'Pendente (Fazer agora)'}</span>
        </button>
      </div>

      {pendingRequests.length > 0 && (
        <div className="p-4 rounded-2xl bg-[#EFECFF] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <ClipboardList className="w-4 h-4 text-[#2D205F] shrink-0" />
            <div>
              <p className="text-xs font-bold text-[#141519]">
                {pendingRequests.length} etapa(s) solicitada(s) por especialista aguardando resposta
              </p>
              <p className="text-[11px] text-[#2D205F]">
                {pendingRequests[0].title} · {pendingRequests[0].professionalName}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => openAnamnesisModal({ mode: 'custom', request: pendingRequests[0] })}
            className="px-4 py-2 rounded-full bg-[#141519] text-white text-xs font-medium whitespace-nowrap self-start sm:self-center"
          >
            Responder etapa
          </button>
        </div>
      )}

      <div className="space-y-2.5">
        <div className="flex items-center gap-2 text-xs font-medium text-[#646874]">
          <History className="w-3.5 h-3.5 text-[#141519]" />
          <span>Histórico de versões ({patientHistory.length})</span>
        </div>

        {patientHistory.length === 0 ? (
          <div className="p-4 rounded-2xl bg-[#F7F7FA] text-xs text-[#646874]">
            Nenhuma anamnese concluída ainda. Assim que preencher seu Mapa Inicial, suas versões aparecerão aqui.
          </div>
        ) : (
          <div className="divide-y divide-[#F0F1F6]">
            {patientHistory.map((item) => {
              const isOpen = expandedId === item.id;
              const label =
                item.kind === 'custom' && item.requestedByName
                  ? `Anamnese solicitada por ${item.requestedByName} (${item.title})`
                  : `${item.title} · Versão ${item.version}`;

              return (
                <div key={item.id}>
                  <button
                    type="button"
                    onClick={() => setExpandedId(isOpen ? null : item.id)}
                    aria-expanded={isOpen}
                    className="w-full px-2 -mx-2 py-3.5 rounded-xl flex items-center justify-between gap-3 text-left hover:bg-[#F7F7FA] transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#141519] truncate">{label}</p>
                      <p className="text-xs text-[#646874] tabular-nums">
                        Concluída em {item.completedAtLabel} · {item.answers.length} resposta(s)
                      </p>
                    </div>
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4 text-[#646874] shrink-0" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-[#646874] shrink-0" />
                    )}
                  </button>

                  {isOpen && (
                    <div className="px-4 py-3.5 mb-2 rounded-2xl space-y-2.5 bg-[#F7F7FA]">
                      {item.answers.map((ans) => (
                        <div key={ans.questionId} className="text-xs space-y-0.5">
                          <p className="font-medium text-[#141519]">{ans.questionPrompt}</p>
                          <p className="text-[#646874]">{formatAnswerValue(ans.value)}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
