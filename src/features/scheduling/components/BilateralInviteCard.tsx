import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Link2,
  Lock,
  QrCode,
  RefreshCw,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { usePersonappData } from '@/src/app/PersonappContext';
import {
  canRoleAcceptBilateralInvite,
  findInviteByCodeOrLink,
} from '@/packages/core/src/index';
import type { BilateralInviteRecord, UserRole } from '@/src/entities';

function DeterministicInviteQrSvg({ code }: { code: string }) {
  const size = 15;
  const cells = useMemo(() => {
    let seed = 0;
    for (let i = 0; i < code.length; i += 1) {
      seed = (seed * 31 + code.charCodeAt(i)) % 999983;
    }

    const isFinder = (r: number, c: number) => {
      const topLeft = r < 4 && c < 4;
      const topRight = r < 4 && c >= size - 4;
      const bottomLeft = r >= size - 4 && c < 4;
      return topLeft || topRight || bottomLeft;
    };

    const isFinderFill = (r: number, c: number) => {
      const localR = r >= size - 4 ? r - (size - 4) : r;
      const localC = c >= size - 4 ? c - (size - 4) : c;
      if (localR === 0 || localR === 3 || localC === 0 || localC === 3) return true;
      return localR >= 1 && localR <= 2 && localC >= 1 && localC <= 2;
    };

    const grid: boolean[] = [];
    for (let r = 0; r < size; r += 1) {
      for (let c = 0; c < size; c += 1) {
        if (isFinder(r, c)) {
          grid.push(isFinderFill(r, c));
        } else {
          const val = (seed + r * 17 + c * 29 + r * c * 7) % 5;
          grid.push(val === 0 || val === 2);
        }
      }
    }
    return grid;
  }, [code]);

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={`QR Code do convite ${code}`}
      className="w-20 h-20 rounded-xl bg-white p-1.5 shrink-0"
    >
      {cells.map((filled, idx) => {
        if (!filled) return null;
        const r = Math.floor(idx / size);
        const c = idx % size;
        return <rect key={`${r}-${c}`} x={c} y={r} width={0.92} height={0.92} fill="#141519" />;
      })}
    </svg>
  );
}

export function BilateralInviteCard({
  viewerRole,
  onNotify,
  testIdPrefix = 'bilateral-invite',
}: {
  viewerRole: UserRole;
  onNotify?: (msg: string) => void;
  testIdPrefix?: string;
}) {
  const {
    state,
    generateBilateralInvite,
    acceptBilateralInvite,
    declineBilateralInvite,
    respondToEthicalContactRequest,
  } = usePersonappData();

  const outboundDirection =
    viewerRole === 'profissional'
      ? 'profissional_para_paciente'
      : 'paciente_para_profissional';

  const outboundInvites = useMemo(
    () => state.bilateralInvites.filter((inv) => inv.direction === outboundDirection),
    [state.bilateralInvites, outboundDirection],
  );

  const activeOutboundInvite =
    outboundInvites.find((inv) => inv.status === 'aguardando_aceite') ?? outboundInvites[0];

  const incomingInvites = useMemo(
    () =>
      state.bilateralInvites.filter((inv) => {
        if (inv.status !== 'aguardando_aceite') return false;
        if (!canRoleAcceptBilateralInvite(inv, viewerRole)) return false;
        // Hide unaddressed generic pro template from patient's personal inbox unless typed via code
        if (viewerRole === 'paciente' && inv.targetName === 'Paciente externo') return false;
        return true;
      }),
    [state.bilateralInvites, viewerRole],
  );

  const pendingContactRequests = useMemo(
    () => state.ethicalContactRequests.filter((r) => r.status === 'aguardando_aceite'),
    [state.ethicalContactRequests],
  );

  const [targetNameInput, setTargetNameInput] = useState('');
  const [redeemCodeInput, setRedeemCodeInput] = useState('');
  const [validatedInvite, setValidatedInvite] = useState<BilateralInviteRecord | null>(null);
  const [redeemError, setRedeemError] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<'link' | 'code' | null>(null);

  const copyText = (value: string, field: 'link' | 'code', label: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(value).catch(() => {});
    }
    setCopiedField(field);
    setTimeout(() => setCopiedField((prev) => (prev === field ? null : prev)), 2000);
    onNotify?.(`${label} copiado: ${value}`);
  };

  const handleGenerateInvite = () => {
    const created = generateBilateralInvite({
      direction: outboundDirection,
      targetName: targetNameInput.trim() || undefined,
    });
    setTargetNameInput('');
    onNotify?.(`Convite ${created.code} gerado. Compartilhe com aceite explícito da outra parte.`);
  };

  const handleValidateCode = () => {
    setRedeemError(null);
    const found = findInviteByCodeOrLink(state.bilateralInvites, redeemCodeInput);
    if (!found) {
      setValidatedInvite(null);
      setRedeemError('Código ou link de convite não localizado.');
      return;
    }
    if (found.status !== 'aguardando_aceite') {
      setValidatedInvite(null);
      setRedeemError('Este convite já foi respondido anteriormente.');
      return;
    }
    if (!canRoleAcceptBilateralInvite(found, viewerRole)) {
      setValidatedInvite(null);
      setRedeemError(
        'Este convite foi gerado para o outro perfil e aguarda o aceite explícito da outra parte.',
      );
      return;
    }
    setValidatedInvite(found);
  };

  const handleConfirmValidatedInvite = () => {
    if (!validatedInvite) return;
    const res = acceptBilateralInvite(validatedInvite.id, viewerRole);
    if (res.ok) {
      onNotify?.(
        `Aceite explícito confirmado! Vínculo ativo com ${validatedInvite.senderName}.`,
      );
      setValidatedInvite(null);
      setRedeemCodeInput('');
    } else if (res.reason) {
      setRedeemError(res.reason);
    }
  };

  return (
    <section
      aria-label="Convite bilateral por link, código ou QR"
      data-testid={`${testIdPrefix}-card`}
      className="bg-white rounded-3xl border border-[#E6E8EF] p-6 space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[#5B3FD6] flex items-center gap-1.5">
            <UserPlus className="w-3.5 h-3.5" />
            <span>Convite Bilateral Protegido</span>
          </p>
          <h2 className="font-display font-bold text-lg text-[#141519] mt-0.5">
            Convidar por Link ou Código
          </h2>
          <p className="text-xs text-[#646874] mt-0.5 leading-relaxed">
            {viewerRole === 'profissional'
              ? 'Convide um paciente externo para acompanhamento seguro ou aceite um código recebido. Nenhum dado clínico é liberado sem aceite explícito do paciente.'
              : 'Convide seu psicólogo ou psiquiatra atual para conectar-se com você ou valide um código recebido. Seus dados só são compartilhados após seu aceite explícito.'}
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#1E4610] bg-[#EAFAD8] px-3 py-1.5 rounded-full shrink-0">
          <Lock className="w-3.5 h-3.5 shrink-0" />
          <span>Exige aceite mútuo</span>
        </span>
      </div>

      {/* Outbound Invite Generator + Copyable Link / Code / QR */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-7 rounded-2xl bg-[#F7F7FA] p-4 space-y-4">
          {activeOutboundInvite && (
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
              <DeterministicInviteQrSvg code={activeOutboundInvite.code} />

              <div className="flex-1 min-w-0 space-y-2 w-full">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-[#646874] flex items-center gap-1">
                    <QrCode className="w-3.5 h-3.5" />
                    <span>Seu código de convite ativo</span>
                  </span>
                  <span className="font-mono text-sm font-bold text-[#141519]">
                    {activeOutboundInvite.code}
                  </span>
                </div>

                <p className="font-mono text-[11px] text-[#4B4F5C] truncate bg-white rounded-xl px-3 py-1.5">
                  {activeOutboundInvite.inviteUrl}
                </p>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    data-testid={`${testIdPrefix}-copy-link-btn`}
                    onClick={() =>
                      copyText(activeOutboundInvite.inviteUrl, 'link', 'Link de convite')
                    }
                    className="px-3.5 py-1.5 rounded-full bg-[#141519] text-white text-xs font-medium hover:bg-[#2a2c34] inline-flex items-center gap-1.5 transition-colors"
                  >
                    {copiedField === 'link' ? (
                      <Check className="w-3.5 h-3.5 text-[#B8F57B]" />
                    ) : (
                      <Link2 className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedField === 'link' ? 'Link copiado!' : 'Copiar Link'}</span>
                  </button>

                  <button
                    type="button"
                    data-testid={`${testIdPrefix}-copy-code-btn`}
                    onClick={() =>
                      copyText(activeOutboundInvite.code, 'code', 'Código de convite')
                    }
                    className="px-3.5 py-1.5 rounded-full bg-white text-xs font-medium text-[#141519] hover:bg-[#ECEEF5] inline-flex items-center gap-1.5 transition-colors"
                  >
                    {copiedField === 'code' ? (
                      <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedField === 'code' ? 'Código copiado!' : 'Copiar Código'}</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className="pt-3 border-t border-[#E6E8EF]/80 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <input
              type="text"
              value={targetNameInput}
              onChange={(e) => setTargetNameInput(e.target.value)}
              aria-label={
                viewerRole === 'profissional'
                  ? 'Nome do paciente externo (opcional)'
                  : 'Nome do profissional convidado (opcional)'
              }
              placeholder={
                viewerRole === 'profissional'
                  ? 'Nome do paciente externo (opcional)'
                  : 'Nome do seu terapeuta atual (opcional)'
              }
              className="flex-1 px-3.5 py-2 rounded-full bg-white text-xs text-[#141519] focus:outline-none focus:ring-1 focus:ring-[#141519]"
            />
            <button
              type="button"
              data-testid={`${testIdPrefix}-generate-btn`}
              onClick={handleGenerateInvite}
              className="px-4 py-2 rounded-full bg-white hover:bg-[#141519] hover:text-white text-xs font-semibold text-[#141519] inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Gerar Novo Código</span>
            </button>
          </div>
        </div>

        {/* Redeem Received Code / Link with Explicit Acceptance */}
        <div className="xl:col-span-5 rounded-2xl bg-[#F7F7FA] p-4 space-y-3 flex flex-col justify-between">
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#141519]">
              Recebeu um código ou link de convite?
            </p>
            <p className="text-[11px] text-[#646874]">
              {viewerRole === 'profissional'
                ? 'Cole o código do paciente (ex.: PERS-PAC-4912) para validar o aceite.'
                : 'Cole o código enviado pelo profissional (ex.: PERS-EXT-3092) para revisar antes de aceitar.'}
            </p>
            <div className="flex items-center gap-2">
              <input
                type="text"
                data-testid={`${testIdPrefix}-redeem-input`}
                value={redeemCodeInput}
                onChange={(e) => setRedeemCodeInput(e.target.value)}
                placeholder={
                  viewerRole === 'profissional' ? 'PERS-PAC-4912' : 'PERS-EXT-3092'
                }
                className="flex-1 min-w-0 px-3.5 py-2 rounded-full bg-white text-xs font-mono text-[#141519] focus:outline-none focus:ring-1 focus:ring-[#141519]"
              />
              <button
                type="button"
                data-testid={`${testIdPrefix}-validate-btn`}
                onClick={handleValidateCode}
                className="px-3.5 py-2 rounded-full bg-[#141519] text-white text-xs font-medium hover:bg-[#2a2c34] whitespace-nowrap"
              >
                Validar
              </button>
            </div>
          </div>

          {redeemError && <p className="text-[11px] font-medium text-[#DC2626]">{redeemError}</p>}

          {validatedInvite && (
            <div
              data-testid={`${testIdPrefix}-confirm-box`}
              className="rounded-xl bg-[#EAFAD8] p-3 space-y-2"
            >
              <p className="text-xs font-semibold text-[#1E4610] flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>
                  Convite de {validatedInvite.senderName} ({validatedInvite.senderRoleLabel})
                </span>
              </p>
              <p className="text-[11px] text-[#1E4610]/90">
                Nenhum dado clínico foi compartilhado ainda. Confirme abaixo para ativar o vínculo.
              </p>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setValidatedInvite(null)}
                  className="px-3 py-1 rounded-full bg-white text-[11px] font-medium text-[#646874]"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  data-testid={`${testIdPrefix}-confirm-accept-btn`}
                  onClick={handleConfirmValidatedInvite}
                  className="px-3.5 py-1 rounded-full bg-[#1E4610] text-white text-[11px] font-semibold"
                >
                  Confirmar Aceite Explícito
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Pending Bilateral Invites & Contact Requests Inbox */}
      {(incomingInvites.length > 0 || pendingContactRequests.length > 0) && (
        <div className="pt-4 border-t border-[#F0F1F6] space-y-2">
          <p className="text-xs font-semibold text-[#141519]">
            {viewerRole === 'profissional'
              ? 'Pedidos de Contato & Convites Recebidos (Aguardando Seu Aceite)'
              : 'Convites & Solicitações Aguardando Aceite'}
          </p>

          <div className="divide-y divide-[#F0F1F6]">
            {viewerRole === 'profissional' &&
              pendingContactRequests.map((req) => (
                <div
                  key={req.id}
                  data-testid={`pending-contact-request-${req.id}`}
                  className="py-3.5 px-3 -mx-3 rounded-2xl bg-[#FAF9FF] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-xs font-bold text-[#141519]">
                        Pedido de Contato · {req.patientName}
                      </p>
                      <span className="text-[11px] font-medium text-[#5B3FD6]">
                        Sem anamnese ou diário anexados
                      </span>
                    </div>
                    <p className="text-xs text-[#4B4F5C]">
                      Contato básico: <span className="font-mono">{req.patientBasicContact}</span>
                      {req.optionalInitialMessage ? ` · "${req.optionalInitialMessage}"` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        respondToEthicalContactRequest(req.id, 'recusado');
                        onNotify?.(`Pedido de contato de ${req.patientName} recusado.`);
                      }}
                      className="px-3 py-1.5 rounded-full bg-white text-xs font-medium text-[#646874] hover:text-[#141519]"
                    >
                      Recusar
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        respondToEthicalContactRequest(req.id, 'aceito');
                        onNotify?.(
                          `Contato de ${req.patientName} aceito! Vínculo habilitado conforme permissões do paciente.`,
                        );
                      }}
                      className="px-4 py-1.5 rounded-full bg-[#141519] text-white text-xs font-semibold hover:bg-[#2a2c34]"
                    >
                      Aceitar Contato
                    </button>
                  </div>
                </div>
              ))}

            {viewerRole === 'paciente' &&
              pendingContactRequests.map((req) => (
                <div
                  key={req.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-0.5">
                    <p className="text-xs font-bold text-[#141519]">
                      Pedido enviado para {req.professionalName}
                    </p>
                    <p className="text-[11px] text-[#646874]">
                      Aguardando aceite explícito · Nenhum horário reservado e nenhum dado clínico enviado.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      respondToEthicalContactRequest(req.id, 'cancelado');
                      onNotify?.(`Pedido de contato com ${req.professionalName} cancelado.`);
                    }}
                    className="px-3.5 py-1.5 rounded-full bg-[#F7F7FA] text-xs font-medium text-[#646874] hover:text-[#141519] shrink-0"
                  >
                    Cancelar pedido
                  </button>
                </div>
              ))}

            {incomingInvites.map((inv) => (
              <div
                key={inv.id}
                data-testid={`pending-bilateral-invite-${inv.code}`}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-0.5">
                  <p className="text-xs font-bold text-[#141519]">
                    Convite {inv.code} · {inv.senderName} ({inv.senderRoleLabel}
                    {inv.senderRegistryCode ? ` · ${inv.senderRegistryCode}` : ''})
                  </p>
                  <p className="text-[11px] text-[#646874]">
                    Enviado em {inv.createdAtLabel} · Só libera compartilhamento conforme seus escopos após o aceite.
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      declineBilateralInvite(inv.id);
                      onNotify?.(`Convite ${inv.code} recusado.`);
                    }}
                    className="px-3 py-1.5 rounded-full bg-[#F7F7FA] text-xs font-medium text-[#646874] hover:text-[#141519]"
                  >
                    Recusar
                  </button>
                  <button
                    type="button"
                    data-testid={`accept-invite-btn-${inv.code}`}
                    onClick={() => {
                      const res = acceptBilateralInvite(inv.id, viewerRole);
                      if (res.ok) {
                        onNotify?.(
                          `Aceite explícito confirmado com ${inv.senderName} (${inv.code}).`,
                        );
                      } else if (res.reason) {
                        onNotify?.(res.reason);
                      }
                    }}
                    className="px-4 py-1.5 rounded-full bg-[#141519] text-white text-xs font-semibold hover:bg-[#2a2c34]"
                  >
                    Aceitar Convite
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
