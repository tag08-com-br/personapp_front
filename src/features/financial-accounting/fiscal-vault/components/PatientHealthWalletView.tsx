import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Download,
  FileCheck2,
  FileText,
  Package,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  buildReimbursementDossier,
  formatSignedMinutes,
} from '@/packages/core/src/index';
import { formatCurrencyBRL } from '@/packages/utils/src/index';
import { usePersonappData } from '@/src/app/PersonappContext';
import { PackageCheckoutModal } from '../../billing-engine/components/PackageCheckoutModal';
import {
  buildPatientWalletAttendanceAndIrpf,
  getCanonicalPatientCpf,
} from '../../utils/sessionFinanceCircuitLogic';

interface PatientHealthWalletViewProps {
  onNotify?: (msg: string) => void;
}

function downloadTextFile(filename: string, content: string) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function PatientHealthWalletView({ onNotify }: PatientHealthWalletViewProps) {
  const { state, purchasePatientPackage, markPatientWalletViewed } = usePersonappData();
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [dossierGenerated, setDossierGenerated] = useState(false);

  useEffect(() => {
    markPatientWalletViewed();
  }, [markPatientWalletViewed]);

  const patientId = state.patient.id;
  const patientCpf = getCanonicalPatientCpf(patientId);
  const account = state.patientSessionAccounts.find((a) => a.patientId === patientId);
  const patientDocs = useMemo(
    () => state.fiscalDocuments.filter((d) => d.patientId === patientId),
    [state.fiscalDocuments, patientId],
  );
  const walletSummary = useMemo(
    () =>
      buildPatientWalletAttendanceAndIrpf({
        patientId,
        patientName: state.patient.name,
        professionalRegistry: state.taxProfile.registryCode,
        professionalTaxId: state.taxProfile.cnpjOrCpf,
        fiscalDocuments: state.fiscalDocuments,
        financials: state.financials,
        sessions: state.clinicalSessions,
        recentSessionIds: state.recentCompletedSessionIds ?? [],
      }),
    [
      patientId,
      state.patient.name,
      state.taxProfile.registryCode,
      state.taxProfile.cnpjOrCpf,
      state.fiscalDocuments,
      state.financials,
      state.clinicalSessions,
      state.recentCompletedSessionIds,
    ],
  );
  const dossier = useMemo(
    () =>
      buildReimbursementDossier({
        patientId,
        patientName: state.patient.name,
        patientCpf,
        documents: state.fiscalDocuments,
        sessions: state.clinicalSessions,
        generatedAtLabel: '04 Dez 2026',
      }),
    [patientId, state.patient.name, patientCpf, state.fiscalDocuments, state.clinicalSessions],
  );

  const usedSessionsCount = account
    ? Math.max(0, account.packageTotalCredits - account.packageRemainingCredits)
    : 0;

  const handleDownloadIrpfPackage = () => {
    const lines = [
      `PERSONAPP - COFRE FISCAL IRPF 2026`,
      `Paciente: ${state.patient.name} | CPF: ${patientCpf}`,
      `Total acumulado 100% dedutivel no ano: ${formatCurrencyBRL(walletSummary.totalDeductibleUpdated)}`,
      `Restituicao estimada (aliquota 27,5%): ${formatCurrencyBRL(walletSummary.estimatedIrpfRefund275)}`,
      `----------------------------------------------------------------`,
      ...patientDocs.map(
        (d) =>
          `${d.numberCode} | ${d.issuedAtLabel} | ${formatCurrencyBRL(d.grossAmount)} | ${d.professionalName} (${d.professionalRegistry} · ${d.professionalTaxId}) | Verif: ${d.verificationCode}`,
      ),
    ];
    downloadTextFile('personapp-cofre-irpf-2026.txt', lines.join('\n'));
    onNotify?.('Pacote anual de recibos para Declaração do IRPF baixado com sucesso!');
  };

  const handleGenerateAndOpenDossier = () => {
    setDossierGenerated(true);
    onNotify?.(
      `Dossiê de Reembolso ${dossier.bundleCode} montado com ${dossier.includedDocumentsCount} recibo(s) e ${dossier.includedSessionsCount} relatório(s) de comparecimento.`,
    );
  };

  const handleDownloadDossier = () => {
    downloadTextFile(`${dossier.bundleCode}.txt`, dossier.exportTextContent);
    onNotify?.(`Pacote de Reembolso ${dossier.bundleCode} baixado pronto para envio ao convênio!`);
  };

  return (
    <div className="space-y-6">
      {/* Hero IRPF Deductible Vault */}
      <section
        aria-label="Cofre fiscal e economia no Imposto de Renda"
        className="rounded-3xl bg-[#F8FDF2] border border-[#CDEEA5] p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-6"
      >
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E4610]">
            <ShieldCheck className="w-4 h-4" />
            <span>Cofre Fiscal IRPF · Saúde Mental 100% Dedutível</span>
          </div>
          <h2 className="font-display font-extrabold text-xl sm:text-2xl text-[#141519] tracking-tight leading-snug">
            Você já acumulou{' '}
            <span
              data-testid="patient-deductible-total"
              className="font-mono tabular-nums underline decoration-[#84CC16] decoration-4 underline-offset-4"
            >
              {formatCurrencyBRL(walletSummary.totalDeductibleUpdated)}
            </span>{' '}
            em recibos dedutíveis este ano
          </h2>
          <p className="text-xs sm:text-sm text-[#4B4F5C] leading-relaxed">
            Você possui{' '}
            <strong className="text-[#141519]">
              {walletSummary.issuedDocumentsCount} comprovante(s) fiscal(is) emitido(s)
            </strong>
            {walletSummary.pendingFiscalSessionsCount > 0 && (
              <>
                {' '}e{' '}
                <strong className="text-[#5B3FD6]">
                  {walletSummary.pendingFiscalSessionsCount} sessão(ões) concluída(s) em emissão fiscal
                </strong>
              </>
            )}
            . Na alíquota máxima (27,5%), isso representa até{' '}
            <strong className="font-mono tabular-nums text-[#1E4610]">
              {formatCurrencyBRL(walletSummary.estimatedIrpfRefund275)}
            </strong>{' '}
            de restituição ou abatimento no seu Imposto de Renda.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleDownloadIrpfPackage}
            className="px-5 py-3 rounded-full bg-[#141519] text-white text-xs font-semibold hover:bg-[#2a2c34] inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span>Baixar Pacote IRPF (Declaração)</span>
          </button>
          <button
            type="button"
            onClick={handleGenerateAndOpenDossier}
            className="px-5 py-2.5 rounded-full bg-white border border-[#141519] text-[#141519] text-xs font-semibold hover:bg-[#F7F7FA] inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4 text-[#5B3FD6]" />
            <span>Gerar Pacote de Reembolso</span>
          </button>
        </div>
      </section>

      {/* Transparência de Pacotes & Dossiê de Reembolso */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Transparência de Pacotes e Saldo */}
        <section
          aria-label="Transparência de pacotes e saldo de sessões"
          className="lg:col-span-6 bg-white rounded-3xl border border-[#E6E8EF] p-5 sm:p-6 flex flex-col justify-between gap-5"
        >
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-[#EFECFF] flex items-center justify-center text-[#5B3FD6]">
                  <Package className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-base text-[#141519]">
                    Meu Pacote e Saldo de Sessões
                  </h3>
                  <p className="text-xs text-[#646874]">
                    {account?.packageName ?? 'Sessão Avulsa'} · Renovação em{' '}
                    {account?.nextRenewalDateLabel ?? 'Sob demanda'}
                  </p>
                </div>
              </div>
              <span className="font-mono text-xs font-bold text-[#5B3FD6] tabular-nums">
                Banco {formatSignedMinutes(account?.minuteBankDelta ?? 0)}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-2xl bg-[#F7F7FA] p-3.5">
                <p className="text-[11px] text-[#646874]">Sessões pagas</p>
                <p className="font-mono text-xl font-bold tabular-nums text-[#141519] mt-0.5">
                  {account?.packageTotalCredits ?? 0}
                </p>
              </div>
              <div className="rounded-2xl bg-[#F7F7FA] p-3.5">
                <p className="text-[11px] text-[#646874]">Utilizadas</p>
                <p className="font-mono text-xl font-bold tabular-nums text-[#646874] mt-0.5">
                  {usedSessionsCount}
                </p>
              </div>
              <div className="rounded-2xl bg-[#F3FCE9] p-3.5">
                <p className="text-[11px] text-[#1E4610]">Créditos restantes</p>
                <p
                  data-testid="patient-remaining-credits"
                  className="font-mono text-xl font-bold tabular-nums text-[#16A34A] mt-0.5"
                >
                  {account?.packageRemainingCredits ?? 0}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs text-[#4B4F5C]">
              <Clock className="w-4 h-4 text-[#5B3FD6] shrink-0" />
              <span>
                Valor por sessão no pacote:{' '}
                <strong className="font-mono text-[#141519]">
                  {formatCurrencyBRL(account?.sessionPrice ?? 240)}
                </strong>{' '}
                · Cancelamento gratuito até {state.sessionPolicy.cancellationWindowHours}h antes.
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setCheckoutOpen(true)}
            className="w-full py-3 px-4 rounded-full bg-[#141519] text-white text-xs font-semibold hover:bg-[#2a2c34] transition-colors"
          >
            Adquirir Pacote (4 ou 8 Sessões) · Pix Direto, TED ou Maquininha
          </button>
        </section>

        {/* Dossiê de Reembolso para Plano de Saúde */}
        <section
          aria-label="Dossiê de reembolso para plano de saúde"
          className="lg:col-span-6 bg-white rounded-3xl border border-[#E6E8EF] p-5 sm:p-6 flex flex-col justify-between gap-5"
        >
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-[#F7F7FA] flex items-center justify-center text-[#141519]">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-base text-[#141519]">
                    Dossiê de Reembolso (Plano de Saúde)
                  </h3>
                  <p className="text-xs text-[#646874]">
                    Agrupa Recibos/NFS-e + Relatório Oficial de Comparecimento + CRP/CNPJ em 1 clique.
                  </p>
                </div>
              </div>
            </div>

            {dossierGenerated ? (
              <div
                data-testid="reimbursement-dossier-preview"
                className="rounded-2xl bg-[#F7F7FA] p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E6E8EF]/80">
                  <span className="font-mono text-xs font-bold text-[#5B3FD6]">
                    {dossier.bundleCode}
                  </span>
                  <span className="font-mono text-xs font-bold tabular-nums text-[#16A34A]">
                    {formatCurrencyBRL(dossier.totalReimbursableAmount)} reembolsável
                  </span>
                </div>
                <ul className="space-y-1.5 text-xs text-[#4B4F5C]">
                  {dossier.checklist.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                <p className="text-[11px] font-mono text-[#646874] pt-1">
                  Profissional: {dossier.professionalName} · {dossier.professionalRegistry} ·{' '}
                  {dossier.professionalTaxId}
                </p>
              </div>
            ) : (
              <div className="rounded-2xl bg-[#F7F7FA] p-4 space-y-2">
                <p className="text-xs font-semibold text-[#141519]">
                  O que acompanha o seu Pacote de Reembolso:
                </p>
                <ul className="space-y-1.5 text-xs text-[#4B4F5C]">
                  {dossier.checklist.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {!dossierGenerated ? (
              <button
                type="button"
                onClick={handleGenerateAndOpenDossier}
                className="w-full py-3 px-4 rounded-full bg-[#5B3FD6] text-white text-xs font-semibold hover:bg-[#4c32bc] transition-colors"
              >
                Gerar Pacote de Reembolso
              </button>
            ) : (
              <button
                type="button"
                onClick={handleDownloadDossier}
                className="w-full py-3 px-4 rounded-full bg-[#16A34A] text-white text-xs font-semibold hover:bg-[#15803d] inline-flex items-center justify-center gap-2 transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>Baixar Dossiê Completo ({dossier.bundleCode})</span>
              </button>
            )}
          </div>
        </section>
      </div>

      {/* Comprovantes Oficiais de Comparecimento (Gerados ao concluir cada sessão) */}
      <section
        aria-label="Comprovantes oficiais de comparecimento para reembolso e IRPF"
        data-testid="patient-attendance-certificates"
        className="bg-white rounded-3xl border border-[#E6E8EF] overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-[#E6E8EF] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="font-display font-bold text-sm text-[#141519]">
              Comprovantes Oficiais de Comparecimento ({walletSummary.attendanceCertificates.length})
            </h3>
            <p className="text-xs text-[#646874]">
              Emitidos automaticamente ao encerrar cada sessão para reembolso de plano de saúde e comprovação IRPF.
            </p>
          </div>
          <span className="font-mono text-xs font-bold tabular-nums text-[#1E4610]">
            Acumulado dedutível: {formatCurrencyBRL(walletSummary.totalDeductibleUpdated)}
          </span>
        </div>

        <div className="divide-y divide-[#E6E8EF]">
          {walletSummary.attendanceCertificates.map((cert) => (
            <div
              key={cert.id}
              className={`px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                cert.isRecent ? 'bg-[#F8FDF2]/70' : 'hover:bg-[#F7F7FA]/60'
              }`}
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[#141519]">
                    {cert.certificateCode}
                  </span>
                  {cert.isRecent && (
                    <span className="px-2 py-0.5 rounded-md bg-[#C5F88E] text-[#1E4610] text-[10px] font-bold uppercase tracking-wide">
                      Novo
                    </span>
                  )}
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] font-semibold ${
                      cert.fiscalStatus === 'emitido'
                        ? 'bg-[#EAFAD8] text-[#1E4610]'
                        : 'bg-[#EFECFF] text-[#3B2696]'
                    }`}
                  >
                    {cert.fiscalStatus === 'emitido'
                      ? `Fiscal emitido · ${cert.fiscalNumberCode}`
                      : 'Em fila fiscal (NFS-e / Receita Saúde)'}
                  </span>
                </div>
                <p className="text-xs text-[#141519] font-medium">
                  {cert.dateLabel} às {cert.timeLabel} · {cert.durationMinutes} min ·{' '}
                  {cert.modalityLabel}
                </p>
                <p className="text-[11px] text-[#646874] font-mono">
                  {cert.professionalName} ({cert.professionalRegistry})
                  {cert.channelLogId ? ` · Log ${cert.channelLogId}` : ''}
                </p>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <span className="font-mono text-xs font-bold tabular-nums text-[#141519]">
                  {formatCurrencyBRL(cert.amount)}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    downloadTextFile(`${cert.certificateCode}.txt`, cert.exportText);
                    onNotify?.(
                      `Comprovante de Comparecimento ${cert.certificateCode} baixado com sucesso.`,
                    );
                  }}
                  className="px-3.5 py-1.5 rounded-full border border-[#E6E8EF] bg-white text-xs font-medium text-[#141519] hover:border-[#141519] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Comprovante</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Cofre de Recibos e NFS-e Validados */}
      <section
        aria-label="Lista de comprovantes fiscais validados para IRPF"
        className="bg-white rounded-3xl border border-[#E6E8EF] overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-[#E6E8EF] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="font-display font-bold text-sm text-[#141519]">
              Meus Comprovantes Fiscais / IRPF ({patientDocs.length})
            </h3>
            <p className="text-xs text-[#646874]">
              Sempre que sua terapeuta emite uma NFS-e ou Recibo Receita Saúde, ele aparece automaticamente aqui.
            </p>
          </div>
          <span className="font-mono text-xs font-bold tabular-nums text-[#16A34A]">
            Emitidos: {formatCurrencyBRL(walletSummary.issuedFiscalTotal)}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E6E8EF] text-[11px] uppercase tracking-wide text-[#646874] bg-[#F7F7FA]">
                <th className="py-3 px-5 font-semibold">Documento</th>
                <th className="py-3 px-4 font-semibold">Profissional & Registro</th>
                <th className="py-3 px-4 font-semibold">Descrição</th>
                <th className="py-3 px-4 font-semibold">Data</th>
                <th className="py-3 px-4 font-semibold text-right">Valor</th>
                <th className="py-3 px-5 font-semibold text-right">Download</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6E8EF] text-sm">
              {patientDocs.map((doc) => (
                <tr key={doc.id} className="hover:bg-[#F7F7FA]/60 transition-colors">
                  <td className="py-3.5 px-5 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <FileCheck2 className="w-4 h-4 text-[#16A34A] shrink-0" />
                      <div>
                        <p className="font-mono text-xs font-bold text-[#141519]">
                          {doc.numberCode}
                        </p>
                        <p className="text-[11px] text-[#646874]">{doc.verificationCode}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <p className="text-xs font-semibold text-[#141519]">{doc.professionalName}</p>
                    <p className="font-mono text-[11px] text-[#646874]">
                      {doc.professionalRegistry} · {doc.professionalTaxId}
                    </p>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-[#4B4F5C] max-w-xs">
                    {doc.serviceDescription}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-xs tabular-nums text-[#646874] whitespace-nowrap">
                    {doc.issuedAtLabel}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-xs font-bold text-right tabular-nums text-[#141519] whitespace-nowrap">
                    {formatCurrencyBRL(doc.grossAmount)}
                  </td>
                  <td className="py-3.5 px-5 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => {
                        downloadTextFile(
                          `${doc.numberCode.replace(/[^a-zA-Z0-9-]/g, '_')}.txt`,
                          `${doc.numberCode} | ${doc.professionalName} (${doc.professionalRegistry} - ${doc.professionalTaxId}) | Paciente: ${doc.patientName} (CPF ${doc.patientCpf}) | Valor: ${formatCurrencyBRL(doc.grossAmount)} | ${doc.serviceDescription}`,
                        );
                        onNotify?.(`Comprovante ${doc.numberCode} baixado.`);
                      }}
                      className="px-3 py-1.5 rounded-full border border-[#E6E8EF] text-xs font-medium text-[#141519] hover:border-[#141519] inline-flex items-center gap-1"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Recibo</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <PackageCheckoutModal
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        patientName={state.patient.name}
        unitSessionPrice={account?.sessionPrice ?? 240}
        viewerRole="paciente"
        cancellationWindowHours={state.sessionPolicy.cancellationWindowHours}
        onConfirmPurchase={(payload) => {
          const res = purchasePatientPackage({
            patientId,
            ...payload,
          });
          if (res.ok) {
            onNotify?.(
              res.status === 'pago'
                ? `Pacote de ${payload.sessionsQuantity} sessões confirmado! Créditos liberados na sua Carteira.${res.autoIssuedCode ? ` Recibo ${res.autoIssuedCode} (IF-04) disponível no Cofre IRPF.` : ''}`
                : `Pacote de ${payload.sessionsQuantity} sessões registrado como Pendente. O recibo será liberado após a confirmação.`,
            );
          }
          return res;
        }}
      />
    </div>
  );
}
