import React from 'react';
import { Clock, Eye, Lock, ShieldCheck } from 'lucide-react';
import { AnamnesisProfileSection } from '@/src/features/anamnesis';
import { BilateralInviteCard } from '@/src/features/scheduling';
import {
  getProfessionalCredentialStatusInfo,
  PATIENT_DIRECTORY_PRIVACY_GUARANTEE,
} from '@/packages/core/src/index';
import type {
  PatientSummary,
  PrivacyAuditLogEntry,
  PrivacyPermissions,
  ProfessionalLink,
  ProfessionalProfile,
} from '@/src/entities';
import { Avatar } from '@/src/shared/ui';

const PRIVACY_SCOPE_ITEMS: ReadonlyArray<{
  key: keyof PrivacyPermissions;
  label: string;
  desc: string;
}> = [
  {
    key: 'shareMoodHistory',
    label: 'Histórico de Humor e Check-ins',
    desc: 'Check-ins diários, sono e intensidade emocional',
  },
  {
    key: 'shareActivities',
    label: 'Atividades Gamificadas',
    desc: 'Progresso e respostas das atividades em cards',
  },
  {
    key: 'shareSharedDiaryEntries',
    label: 'Notas Compartilhadas do Diário',
    desc: 'Apenas notas marcadas por você — nunca o diário integral',
  },
  {
    key: 'shareAnamnesis',
    label: 'Anamnese Base',
    desc: 'Respostas iniciais de rotina e objetivos clínicos',
  },
  {
    key: 'sosSafetyAlertOptIn',
    label: 'Sinalização de Apoio / Crise (SOS)',
    desc: 'Opcional: sinalizar pedido de apoio ao profissional de referência',
  },
];

export function PatientPrivacyPanel({
  patient,
  links,
  professionals,
  auditLogs = [],
  onReactivateLink,
  onRevokeLink,
  onTogglePermission,
  onNotify,
}: {
  patient: PatientSummary;
  links: ProfessionalLink[];
  professionals: ProfessionalProfile[];
  auditLogs?: PrivacyAuditLogEntry[];
  onReactivateLink: (proId: string) => void;
  onRevokeLink: (proId: string) => void;
  onTogglePermission: (proId: string, key: keyof PrivacyPermissions) => void;
  onNotify: (msg: string) => void;
}) {
  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-6" aria-label="Perfil e Privacidade">
      <div className="lg:col-span-4 space-y-5">
        <div className="bg-white rounded-3xl border border-[#E6E8EF] p-6 space-y-5">
          <div className="flex items-center gap-4">
            <Avatar src={patient.avatarUrl} name={patient.name} sizeClass="w-16 h-16" />
            <div>
              <h2 className="font-display font-bold text-lg text-[#141519]">{patient.name}</h2>
              <p className="text-xs text-[#646874]">Conta Independente · {patient.age} anos</p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="p-3 rounded-2xl bg-[#EAFAD8] text-center">
              <p className="text-xs text-[#1E4610]">Sequência</p>
              <p className="font-display font-bold text-base tabular-nums text-[#141519]">
                {patient.streakDays}d
              </p>
            </div>
            <div className="p-3 rounded-2xl bg-[#EFECFF] text-center">
              <p className="text-xs text-[#2D205F]">Pontos</p>
              <p className="font-display font-bold text-base tabular-nums text-[#141519]">
                {patient.totalXp} XP
              </p>
            </div>
            <div className="p-3 rounded-2xl bg-[#FFF2E2] text-center">
              <p className="text-xs text-[#5A320A]">Sono Médio</p>
              <p className="font-display font-bold text-base tabular-nums text-[#141519]">7h20</p>
            </div>
          </div>

          <div className="pt-2 border-t border-[#E6E8EF]">
            <p className="text-xs font-medium text-[#141519] mb-2">Focos terapêuticos</p>
            <p className="text-sm text-[#646874]">{patient.focusAreas.join(' · ')}</p>
          </div>
        </div>

        <div
          data-testid="patient-directory-privacy-card"
          className="bg-[#141519] text-white rounded-3xl p-6 space-y-3"
        >
          <div className="flex items-center gap-2 text-[#B8F57B] text-xs font-medium">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>Sua conta é 100% sua · Fora de buscas públicas</span>
          </div>
          <p className="text-sm text-white/85 leading-relaxed">
            Mesmo se você pausar ou encerrar um vínculo clínico, seu histórico emocional, diário pessoal e conquistas permanecem salvos sob seu controle exclusivo.
          </p>
          <p className="pt-2 border-t border-white/15 text-xs text-[#B8F57B] leading-relaxed flex items-start gap-2">
            <Lock className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>{PATIENT_DIRECTORY_PRIVACY_GUARANTEE}</span>
          </p>
        </div>
      </div>

      <div className="lg:col-span-8 space-y-6">
        <AnamnesisProfileSection />

        <div className="bg-white rounded-3xl border border-[#E6E8EF] p-6 space-y-5">
          <div>
            <h2 className="font-display font-bold text-lg text-[#141519]">
              Controle Granular de Vínculos Autorizados
            </h2>
            <p className="text-sm text-[#646874] mt-1">
              Gerencie escopos independentes por profissional vinculado. Alterações refletem imediatamente no Prontuário.
            </p>
          </div>

          <div className="space-y-4">
            {links.map((link) => {
              const pro = professionals.find((p) => p.id === link.professionalId);
              if (!pro) return null;
              const revoked = link.status === 'revogado';
              const credentialInfo = getProfessionalCredentialStatusInfo(pro);

              return (
                <div
                  key={link.professionalId}
                  data-testid={`privacy-link-${pro.id}`}
                  className="rounded-2xl p-5 space-y-4 bg-[#F7F7FA]"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <Avatar src={pro.avatarUrl} name={pro.name} sizeClass="w-12 h-12" />
                      <div className="space-y-1">
                        <h3 className="font-display font-bold text-base text-[#141519]">
                          {pro.name}
                        </h3>
                        <p className="text-xs text-[#646874]">
                          {pro.role} · <span className="font-mono">{pro.registryCode}</span> · Vínculo{' '}
                          {revoked ? 'revogado' : `desde ${link.linkedSince}`}
                        </p>
                        <p
                          className={`inline-flex items-center gap-1.5 text-[11px] font-medium ${
                            credentialInfo.tone === 'verified'
                              ? 'text-[#1E4610]'
                              : credentialInfo.tone === 'under_review'
                                ? 'text-[#5A320A]'
                                : 'text-[#646874]'
                          }`}
                        >
                          {credentialInfo.tone === 'verified' ? (
                            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                          ) : (
                            <Clock className="w-3.5 h-3.5 shrink-0" />
                          )}
                          <span>{credentialInfo.label}</span>
                        </p>
                      </div>
                    </div>

                    {revoked ? (
                      <button
                        type="button"
                        onClick={() => {
                          onReactivateLink(pro.id);
                          onNotify(`Vínculo com ${pro.name} reativado.`);
                        }}
                        className="px-4 py-2 rounded-full bg-[#141519] text-white text-xs font-medium shrink-0"
                      >
                        Reativar vínculo
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          onRevokeLink(pro.id);
                          onNotify(`Acesso de ${pro.name} revogado.`);
                        }}
                        className="px-4 py-2 rounded-full border border-[#DC2626]/30 text-[#DC2626] bg-white text-xs font-medium hover:bg-[#DC2626] hover:text-white transition-colors shrink-0"
                      >
                        Revogar acesso
                      </button>
                    )}
                  </div>

                  {!revoked && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                      {PRIVACY_SCOPE_ITEMS.map((perm) => {
                        const enabled = Boolean(link.permissions[perm.key]);
                        return (
                          <button
                            key={perm.key}
                            type="button"
                            role="switch"
                            aria-checked={enabled}
                            data-testid={`switch-${pro.id}-${perm.key}`}
                            onClick={() => {
                              onTogglePermission(pro.id, perm.key);
                              onNotify(
                                `${perm.label}: ${enabled ? 'ocultado para' : 'autorizado para'} ${pro.name}.`,
                              );
                            }}
                            className={`text-left p-3.5 rounded-2xl transition-colors flex items-start justify-between gap-3 ${
                              enabled
                                ? 'bg-white'
                                : 'bg-[#ECEEF4]/85 opacity-80'
                            }`}
                          >
                            <div>
                              <p className="text-xs font-semibold text-[#141519]">{perm.label}</p>
                              <p className="text-[11px] text-[#646874] mt-0.5 leading-relaxed">
                                {perm.desc}
                              </p>
                            </div>
                            <span
                              className={`w-10 h-6 rounded-full p-0.5 transition-colors flex items-center shrink-0 ${
                                enabled ? 'bg-[#141519] justify-end' : 'bg-[#CBD0DC] justify-start'
                              }`}
                            >
                              <span className="w-5 h-5 rounded-full bg-white shadow-sm" />
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <BilateralInviteCard
          viewerRole="paciente"
          onNotify={onNotify}
          testIdPrefix="patient-invite"
        />

        {/* Transparent LGPD Audit Trail */}
        <section
          aria-label="Registro de Transparência LGPD"
          data-testid="lgpd-audit-trail-card"
          className="bg-white rounded-3xl border border-[#E6E8EF] p-6 space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="font-display font-bold text-base text-[#141519] flex items-center gap-2">
                <Eye className="w-4 h-4 text-[#141519]" />
                <span>Registro de Transparência (Auditoria LGPD)</span>
              </h2>
              <p className="text-xs text-[#646874] mt-0.5">
                Histórico transparente de acessos recentes dos seus profissionais aos dados autorizados.
              </p>
            </div>
            <span className="text-[11px] font-mono text-[#646874] tabular-nums">
              {auditLogs.length} registro(s)
            </span>
          </div>

          {auditLogs.length === 0 ? (
            <p className="text-xs text-[#646874] py-2">
              Nenhum acesso registrado até o momento.
            </p>
          ) : (
            <div className="divide-y divide-[#E6E8EF]">
              {auditLogs.slice(0, 8).map((entry) => (
                <div
                  key={entry.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5"
                >
                  <p className="text-xs text-[#141519]">
                    <span className="font-semibold">{entry.professionalName}</span>{' '}
                    <span className="text-[#4B4F5C]">{entry.actionSummary}</span>
                  </p>
                  <span className="text-[11px] font-mono text-[#646874] tabular-nums shrink-0">
                    {entry.dateTimeLabel}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </section>
  );
}
