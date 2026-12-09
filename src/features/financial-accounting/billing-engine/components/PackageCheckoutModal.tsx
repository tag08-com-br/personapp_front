import React, { useMemo, useState } from 'react';
import {
  Banknote,
  CheckCircle2,
  CreditCard,
  FileText,
  Landmark,
  QrCode,
  X,
} from 'lucide-react';
import type { AdministrativePaymentMethod, PaymentMethod } from '@/src/entities';
import {
  ADMINISTRATIVE_PAYMENT_METHODS,
  calculatePaymentFeeBreakdown,
} from '@/packages/core/src/index';
import { formatCurrencyBRL } from '@/packages/utils/src/index';

interface PackageCheckoutModalProps {
  open: boolean;
  onClose: () => void;
  patientName: string;
  unitSessionPrice: number;
  viewerRole: 'paciente' | 'profissional';
  cancellationWindowHours?: number;
  onConfirmPurchase: (payload: {
    sessionsQuantity: number;
    method: PaymentMethod;
    installments?: number;
    settlementStatus?: 'pago' | 'pendente' | 'parcial';
    paidAmount?: number;
  }) => {
    ok: boolean;
    grossAmount: number;
    netReceivedAmount: number;
    status: 'pago' | 'pendente' | 'parcial';
    autoIssuedCode?: string;
  };
}

const METHOD_ICONS: Record<AdministrativePaymentMethod, React.ComponentType<{ className?: string }>> = {
  pix_direto: QrCode,
  transferencia_ted: Landmark,
  cartao_externo: CreditCard,
  dinheiro: Banknote,
};

export function PackageCheckoutModal({
  open,
  onClose,
  patientName,
  unitSessionPrice,
  viewerRole,
  cancellationWindowHours = 24,
  onConfirmPurchase,
}: PackageCheckoutModalProps) {
  const [sessionsQuantity, setSessionsQuantity] = useState<number>(4);
  const [method, setMethod] = useState<AdministrativePaymentMethod>('pix_direto');
  const [settlementStatus, setSettlementStatus] = useState<'pago' | 'pendente' | 'parcial'>('pago');
  const [acceptedPackageTerm, setAcceptedPackageTerm] = useState<boolean>(true);

  const grossAmount = sessionsQuantity * unitSessionPrice;
  const breakdown = useMemo(
    () =>
      calculatePaymentFeeBreakdown({
        grossAmount,
        method,
      }),
    [grossAmount, method],
  );

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!acceptedPackageTerm) return;
    const resolvedStatus: 'pago' | 'pendente' | 'parcial' =
      viewerRole === 'profissional' ? settlementStatus : 'pago';

    const res = onConfirmPurchase({
      sessionsQuantity,
      method,
      settlementStatus: resolvedStatus,
      paidAmount: resolvedStatus === 'parcial' ? Math.round(grossAmount * 0.5 * 100) / 100 : undefined,
    });
    if (res.ok) {
      onClose();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Registro administrativo de pacote de sessões"
      className="fixed inset-0 z-50 bg-[#141519]/45 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="bg-white rounded-3xl border border-[#E6E8EF] w-full max-w-lg overflow-hidden shadow-xl my-auto">
        <div className="px-6 py-5 border-b border-[#E6E8EF] flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#646874]">
              Controle Administrativo · Repasse Direto ao Profissional
            </p>
            <h2 className="font-display font-bold text-lg text-[#141519]">
              {viewerRole === 'paciente'
                ? 'Adquirir Pacote de Sessões'
                : `Registrar Pacote · ${patientName}`}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela de pacote"
            className="w-9 h-9 rounded-full border border-[#E6E8EF] flex items-center justify-center text-[#646874] hover:text-[#141519] hover:border-[#141519] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Quantidade de sessões */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-[#141519] block">
              Tamanho do pacote
            </label>
            <div className="grid grid-cols-2 gap-3">
              {[4, 8].map((qty) => {
                const active = sessionsQuantity === qty;
                return (
                  <button
                    key={qty}
                    type="button"
                    onClick={() => setSessionsQuantity(qty)}
                    className={`p-3.5 rounded-2xl border text-left transition-colors ${
                      active
                        ? 'bg-[#141519] text-white border-[#141519]'
                        : 'bg-[#F7F7FA] text-[#141519] border-[#E6E8EF] hover:border-[#141519]'
                    }`}
                  >
                    <p className="font-display font-bold text-sm">{qty} Sessões</p>
                    <p
                      className={`font-mono text-xs tabular-nums mt-0.5 ${
                        active ? 'text-white/80' : 'text-[#646874]'
                      }`}
                    >
                      {formatCurrencyBRL(qty * unitSessionPrice)} · {formatCurrencyBRL(unitSessionPrice)}/sessão
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Meio de pagamento administrativo */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-[#141519] block">
              Forma de pagamento combinado
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              {ADMINISTRATIVE_PAYMENT_METHODS.map((item) => {
                const Icon = METHOD_ICONS[item.id];
                const active = method === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setMethod(item.id)}
                    className={`p-3 rounded-2xl border text-left transition-colors flex items-start gap-2.5 ${
                      active
                        ? 'bg-[#EFECFF] border-[#5B3FD6] text-[#141519]'
                        : 'bg-white border-[#E6E8EF] text-[#141519] hover:border-[#141519]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0 mt-0.5 text-[#5B3FD6]" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold leading-snug">{item.label}</p>
                      <p className="text-[11px] text-[#646874] mt-0.5 leading-snug">
                        {item.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Status inicial para lançamento do profissional */}
          {viewerRole === 'profissional' && (
            <div className="space-y-2">
              <label className="text-xs font-semibold text-[#141519] block">
                Situação do recebimento
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'pago', label: 'Quitado (100%)' },
                    { id: 'parcial', label: 'Parcial (50%)' },
                    { id: 'pendente', label: 'Pendente' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSettlementStatus(opt.id)}
                    className={`px-3 py-2 rounded-xl border text-xs font-semibold transition-colors ${
                      settlementStatus === opt.id
                        ? 'bg-[#141519] text-white border-[#141519]'
                        : 'bg-[#F7F7FA] text-[#4B4F5C] border-[#E6E8EF] hover:border-[#141519]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Termo de Ciência do Pacote */}
          <div
            aria-label="Termo de Ciência do Pacote"
            className="rounded-2xl bg-[#F7F7FA] border border-[#E6E8EF] p-4 space-y-2.5"
          >
            <div className="flex items-center gap-2 text-xs font-bold text-[#141519]">
              <FileText className="w-3.5 h-3.5 text-[#5B3FD6]" />
              <span>Termo de Ciência do Pacote</span>
            </div>
            <ul className="text-[11px] text-[#4B4F5C] space-y-1 leading-relaxed">
              <li>
                <strong>Validade:</strong> Os créditos do pacote têm validade de 60 dias a partir da contratação.
              </li>
              <li>
                <strong>Faltas e Cancelamentos:</strong> Desmarcações com menos de {cancellationWindowHours}h de antecedência consomem 1 crédito.
              </li>
              <li>
                <strong>Banco de Minutos:</strong> Minutos excedentes ou não utilizados em sessão são compensados no Banco de Minutos.
              </li>
            </ul>
            <label className="flex items-center gap-2 pt-1 text-xs font-medium text-[#141519] cursor-pointer">
              <input
                type="checkbox"
                checked={acceptedPackageTerm}
                onChange={(e) => setAcceptedPackageTerm(e.target.checked)}
                className="rounded border-[#E6E8EF]"
              />
              <span>Li e concordo com o Termo de Ciência do Pacote</span>
            </label>
          </div>

          {/* Resumo transparente */}
          <div className="rounded-2xl bg-[#F8FDF2] border border-[#CDEEA5] p-4 space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#4B4F5C]">
                Valor do pacote ({sessionsQuantity} sessões · {breakdown.methodLabel})
              </span>
              <span className="font-mono font-bold tabular-nums text-[#141519]">
                {formatCurrencyBRL(breakdown.grossAmount)}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs text-[#1E4610]">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A]" />
                {settlementStatus === 'pago' || viewerRole === 'paciente'
                  ? 'Créditos ativados + Recibo Financeiro (IF-04) liberado na Carteira'
                  : 'Créditos reservados · Recibo liberado ao registrar quitação'}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-full border border-[#E6E8EF] text-xs font-medium text-[#646874] hover:text-[#141519]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={!acceptedPackageTerm}
              className={`px-5 py-2.5 rounded-full text-xs font-semibold transition-colors ${
                acceptedPackageTerm
                  ? 'bg-[#141519] text-white hover:bg-[#2a2c34]'
                  : 'bg-[#E6E8EF] text-[#646874] cursor-not-allowed'
              }`}
            >
              Confirmar Pacote · {formatCurrencyBRL(breakdown.grossAmount)}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
