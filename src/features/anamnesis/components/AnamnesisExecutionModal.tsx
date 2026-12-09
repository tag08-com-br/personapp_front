import React from 'react';
import { X } from 'lucide-react';
import { useAnamnesis } from '../hooks/useAnamnesis';
import { DynamicFormBuilder } from './DynamicFormBuilder';

export function AnamnesisExecutionModal({
  onCompletedNotice,
}: {
  onCompletedNotice?: (msg: string) => void;
}) {
  const {
    activeAnamnesisModal,
    closeAnamnesisModal,
    baseQuestions,
    submitAnamnesis,
  } = useAnamnesis();

  if (!activeAnamnesisModal) return null;

  const isCustom = activeAnamnesisModal.mode === 'custom' && activeAnamnesisModal.request;
  const req = activeAnamnesisModal.request;

  const title = isCustom && req ? req.title : 'Atualizar Anamnese Inicial';
  const subtitle =
    isCustom && req
      ? `Solicitada por ${req.professionalName} · ${req.subtitle}`
      : 'Suas novas respostas criam uma versão atualizada no histórico, preservando as anteriores.';
  const questions = isCustom && req ? req.questions : baseQuestions;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 bg-[#141519]/45 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-7 shadow-2xl border border-[#E6E8EF]">
        <div className="flex items-center justify-between gap-4 pb-4 mb-4 border-b border-[#E6E8EF]">
          <p className="text-xs font-medium text-[#646874]">
            {isCustom ? 'Etapa Personalizada do Especialista' : 'Mapa Inicial do Paciente'}
          </p>
          <button
            type="button"
            onClick={closeAnamnesisModal}
            aria-label="Fechar anamnese"
            className="w-9 h-9 rounded-full bg-[#F7F7FA] flex items-center justify-center text-[#141519] hover:bg-[#ECEEF4]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <DynamicFormBuilder
          title={title}
          subtitle={subtitle}
          draftKey={req?.id ?? 'base_anamnesis'}
          questions={questions}
          xpReward={isCustom && req ? req.xpReward : 80}
          submitLabel={isCustom ? 'Enviar Respostas ao Especialista' : 'Salvar Nova Versão'}
          secondaryLabel="Cancelar"
          onSecondaryAction={closeAnamnesisModal}
          onSubmit={(answers) => {
            const res = submitAnamnesis({
              kind: isCustom ? 'custom' : 'base',
              title: isCustom && req ? req.title : 'Anamnese Inicial',
              answers,
              requestId: req?.id,
              requestedById: req?.professionalId,
              requestedByName: req?.professionalName,
            });
            onCompletedNotice?.(
              isCustom
                ? `Etapa "${title}" enviada com sucesso! +${res.xpEarned} XP`
                : `Anamnese Inicial (v${res.version}) salva no seu histórico! +${res.xpEarned} XP`,
            );
          }}
        />
      </div>
    </div>
  );
}
