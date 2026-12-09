import React, { useState } from 'react';
import {
  ArrowRightLeft,
  CheckCircle2,
  ClipboardList,
  FileBadge,
  FileText,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import type { ClinicalDocument, PatientSummary } from '@/src/entities';
import { useAnamnesis } from '@/src/features/anamnesis/hooks/useAnamnesis';

interface ClinicalAnamnesisDocsPanelProps {
  patient: PatientSummary;
  documents: ClinicalDocument[];
  anamnesisRestricted?: boolean;
  onOpenAnamnesisBuilder: () => void;
  onGenerateClinicalDocument?: (kind: 'declaracao' | 'transferencia') => ClinicalDocument | null;
  colSpanClass?: string;
}

export const ClinicalAnamnesisDocsPanel = React.memo(function ClinicalAnamnesisDocsPanel({
  patient,
  documents,
  anamnesisRestricted = false,
  onOpenAnamnesisBuilder,
  onGenerateClinicalDocument,
  colSpanClass = 'xl:col-span-5',
}: ClinicalAnamnesisDocsPanelProps) {
  const { getHistoryForPatientId, getPendingForPatientId } = useAnamnesis();
  const patientAnamnesisHistory = getHistoryForPatientId(patient.id);
  const patientPendingAnamneses = getPendingForPatientId(patient.id);
  const [expandedDocId, setExpandedDocId] = useState<string | null>(null);

  const handleGenerate = (kind: 'declaracao' | 'transferencia') => {
    const created = onGenerateClinicalDocument?.(kind);
    if (created) {
      setExpandedDocId(created.id);
    }
  };

  return (
    <section
      className={`${colSpanClass} bg-white rounded-3xl border border-[#E6E8EF] p-6 space-y-6`}
    >
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display font-bold text-base text-[#141519] flex items-center gap-2">
            <ClipboardList className="w-4 h-4" />
            <span>Anamnese do Paciente</span>
          </h2>
          <button
            type="button"
            onClick={onOpenAnamnesisBuilder}
            className="text-xs font-semibold text-[#141519] hover:underline"
          >
            + Nova etapa
          </button>
        </div>

        {anamnesisRestricted ? (
          <div
            data-testid="privacy-restricted-anamnesis"
            className="p-4 rounded-2xl bg-[#F7F7FA] flex items-start gap-2.5"
          >
            <Lock className="w-4 h-4 text-[#646874] shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-semibold text-[#141519]">
                Conteúdo protegido pelo paciente (LGPD)
              </p>
              <p className="text-[11px] text-[#646874] mt-0.5 leading-relaxed">
                {patient.name} desativou o compartilhamento das respostas da anamnese base para este vínculo.
              </p>
            </div>
          </div>
        ) : (
          <>
            {patientPendingAnamneses.length > 0 && (
              <div className="space-y-2">
                {patientPendingAnamneses.map((req) => (
                  <div
                    key={req.id}
                    className="p-3.5 rounded-2xl bg-[#FFF2E2] text-xs"
                  >
                    <p className="font-semibold text-[#141519]">Pendente: {req.title}</p>
                    <p className="text-[#5A320A] mt-0.5">
                      Enviada em {req.createdAtLabel} · Aguardando resposta do paciente
                    </p>
                  </div>
                ))}
              </div>
            )}

            {patientAnamnesisHistory.length === 0 ? (
              <p className="text-xs text-[#646874]">
                Nenhuma anamnese respondida por {patient.name} ainda.
              </p>
            ) : (
              <div className="divide-y divide-[#F0F1F6]">
                {patientAnamnesisHistory.map((item) => (
                  <div key={item.id} className="py-3.5 first:pt-0 last:pb-0 space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#141519]">
                        {item.kind === 'custom'
                          ? `${item.title} (Personalizada)`
                          : `${item.title} · v${item.version}`}
                      </span>
                      <span className="text-[#646874] font-mono tabular-nums">
                        {item.completedAtLabel}
                      </span>
                    </div>
                    <div className="space-y-1">
                      {item.answers.slice(0, 3).map((ans) => (
                        <p key={ans.questionId} className="text-[11px] text-[#646874]">
                          <strong className="text-[#141519]">{ans.questionPrompt}:</strong>{' '}
                          {typeof ans.value === 'boolean'
                            ? ans.value
                              ? 'Sim'
                              : 'Não'
                            : Array.isArray(ans.value)
                              ? ans.value.join(', ')
                              : String(ans.value)}
                        </p>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {/* Clinical Documents & Transfer of Care Package (Strictly separated from Financial Receipts - IF-04) */}
      <div className="pt-4 border-t border-[#F0F1F6] space-y-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display font-bold text-base text-[#141519] flex items-center gap-2">
              <FileText className="w-4 h-4" />
              <span>Documentos Clínicos &amp; Transferência de Cuidado</span>
            </h2>
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-[#EFECFF] text-[#5B3FD6]">
              <ShieldCheck className="w-3 h-3" />
              <span>Separado de Recibos Fiscais (IF-04)</span>
            </span>
          </div>

          {onGenerateClinicalDocument && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                data-testid="generate-declaration-btn"
                onClick={() => handleGenerate('declaracao')}
                className="px-3.5 py-2 rounded-full bg-[#F7F7FA] hover:bg-[#ECEEF4] text-xs font-semibold text-[#141519] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <FileBadge className="w-3.5 h-3.5 text-[#141519]" />
                <span>Gerar Declaração de Acompanhamento</span>
              </button>
              <button
                type="button"
                data-testid="generate-transfer-btn"
                onClick={() => handleGenerate('transferencia')}
                className="px-3.5 py-2 rounded-full bg-[#141519] hover:bg-[#2a2c34] text-white text-xs font-semibold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <ArrowRightLeft className="w-3.5 h-3.5 text-[#D6F9A7]" />
                <span>Resumo de Transferência (Alta)</span>
              </button>
            </div>
          )}
        </div>

        <div className="divide-y divide-[#F0F1F6]">
          {documents.map((doc) => {
            const isExpanded = expandedDocId === doc.id;
            const hasDetails = Boolean(doc.contentSummary);
            return (
              <div key={doc.id} className="py-3 first:pt-0 last:pb-0 space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#141519] truncate">{doc.title}</p>
                    <p className="text-xs text-[#646874]">
                      {doc.category} · {doc.dateLabel} ·{' '}
                      <span className="font-mono">{doc.sizeLabel}</span>
                    </p>
                  </div>
                  {hasDetails ? (
                    <button
                      type="button"
                      onClick={() => setExpandedDocId(isExpanded ? null : doc.id)}
                      className="text-xs font-semibold text-[#5B3FD6] hover:underline shrink-0"
                    >
                      {isExpanded ? 'Ocultar' : 'Ver síntese'}
                    </button>
                  ) : (
                    <span className="text-xs font-medium text-[#141519] shrink-0">PDF</span>
                  )}
                </div>

                {isExpanded && doc.contentSummary && (
                  <div
                    data-testid={`clinical-doc-preview-${doc.id}`}
                    className="rounded-2xl bg-[#F7F7FA] p-3.5 space-y-2 text-xs"
                  >
                    <p className="text-[#141519] leading-relaxed">{doc.contentSummary}</p>

                    {doc.authorizedScopesIncluded && doc.authorizedScopesIncluded.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#1E4610]">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          <strong>Escopos LGPD incluídos:</strong>{' '}
                          {doc.authorizedScopesIncluded.join(' · ')}
                        </span>
                      </div>
                    )}

                    {doc.omittedScopesNotice && doc.omittedScopesNotice.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#646874]">
                        <Lock className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          <strong>Omitido por privacidade:</strong>{' '}
                          {doc.omittedScopesNotice.join(' · ')}
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
});

