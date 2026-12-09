import React, { useState } from 'react';
import { ArrowRight, Clock, ShieldCheck, Sparkles } from 'lucide-react';
import { TherapeuticBuddy } from '@/src/shared/ui';
import { useAnamnesis } from '../hooks/useAnamnesis';
import { DynamicFormBuilder } from './DynamicFormBuilder';

export function AnamnesisInviteScreen() {
  const { patient, baseQuestions, skipBaseAnamnesis, submitAnamnesis } = useAnamnesis();
  const [showForm, setShowForm] = useState(false);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
      <div className="bg-white rounded-3xl border border-[#E6E8EF] overflow-hidden">
        <div className="bg-[#D6F9A7] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6 border-b border-[#141519]/10">
          <div className="space-y-3 max-w-xl">
            <div className="flex items-center gap-2 text-xs font-medium text-[#1E4610]">
              <Sparkles className="w-4 h-4" />
              <span>Boas-vindas, {patient.name} · Etapa opcional de perfil</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-[#141519] leading-tight">
              Vamos montar seu Mapa Inicial de Cuidado?
            </h1>
            <p className="text-sm text-[#141519]/80 leading-relaxed">
              Responder à sua anamnese base ajuda a personalizar sua trilha terapêutica e poupa tempo na sua primeira conversa com especialistas. Leva cerca de 2 minutos e você ganha{' '}
              <strong className="font-mono">+80 XP</strong> na jornada.
            </p>
          </div>

          <div className="flex items-center gap-4 self-end sm:self-center shrink-0">
            <TherapeuticBuddy size={96} />
          </div>
        </div>

        <div className="p-6 sm:p-8">
          {!showForm ? (
            <div className="space-y-6">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-[#646874]">
                  <span>Preparação da sua trilha</span>
                  <span className="font-mono tabular-nums text-[#141519] font-medium">
                    Etapa 1 de 2 · 0%
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-[#F2F3F7] overflow-hidden">
                  <div className="h-full w-1/5 rounded-full bg-[#141519]" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-4 rounded-2xl bg-[#F7F7FA] border border-[#E6E8EF] space-y-1">
                  <p className="font-display font-bold text-sm text-[#141519]">
                    Sem pressa ou pressão
                  </p>
                  <p className="text-xs text-[#646874]">
                    Você pode responder agora ou pular e completar depois no seu perfil.
                  </p>
                </div>
                <div className="p-4 rounded-2xl bg-[#EFECFF] border border-[#141519]/5 space-y-1">
                  <p className="font-display font-bold text-sm text-[#141519]">
                    Evolução ao longo do tempo
                  </p>
                  <p className="text-xs text-[#2D205F]">
                    Suas versões ficam salvas para você comparar sua jornada.
                  </p>
                </div>
                <div className="p-4 rounded-2xl bg-[#FFF2E2] border border-[#141519]/5 space-y-1">
                  <p className="font-display font-bold text-sm text-[#141519] flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-[#5A320A]" />
                    <span>Sigilo garantido</span>
                  </p>
                  <p className="text-xs text-[#5A320A]">
                    Seus dados só são vistos por especialistas que você autorizar.
                  </p>
                </div>
              </div>

              <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={skipBaseAnamnesis}
                  className="px-5 py-3 rounded-full border border-[#E6E8EF] text-xs font-medium text-[#646874] hover:text-[#141519] hover:bg-[#F7F7FA] transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>Pular por agora</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowForm(true)}
                  className="px-6 py-3 rounded-full bg-[#141519] text-white text-xs font-medium hover:bg-[#2a2c34] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <span>Responder Anamnese Inicial</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : (
            <DynamicFormBuilder
              title="Anamnese Inicial · Seu Mapa de Cuidado"
              subtitle="Perguntas rápidas para personalizar sua trilha e contextualizar futuros atendimentos."
              questions={baseQuestions}
              xpReward={80}
              submitLabel="Concluir Anamnese e Ir para Trilha"
              secondaryLabel="Fazer depois"
              onSecondaryAction={skipBaseAnamnesis}
              onSubmit={(answers) => {
                submitAnamnesis({
                  kind: 'base',
                  title: 'Anamnese Inicial',
                  answers,
                });
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}
