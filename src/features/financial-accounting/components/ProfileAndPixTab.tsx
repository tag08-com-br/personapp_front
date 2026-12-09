import React, { useState } from 'react';
import {
  Building2,
  Check,
  Copy,
  KeyRound,
  Landmark,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { usePersonappData } from '@/src/app/PersonappContext';

interface ProfileAndPixTabProps {
  onNotify?: (msg: string) => void;
}

const PIX_STORAGE_KEY = 'personapp_direct_pix_v1';

interface DirectPixConfig {
  pixKeyType: 'cnpj_cpf' | 'email' | 'telefone' | 'aleatoria';
  pixKeyValue: string;
  beneficiaryName: string;
  bankLabel: string;
}

function loadPixConfig(defaultTaxId: string): DirectPixConfig {
  try {
    const raw = localStorage.getItem(PIX_STORAGE_KEY);
    if (raw) return JSON.parse(raw) as DirectPixConfig;
  } catch {
    // ignore storage errors
  }
  return {
    pixKeyType: 'cnpj_cpf',
    pixKeyValue: defaultTaxId,
    beneficiaryName: 'Dra. Helena Duarte · Psicologia Clínica',
    bankLabel: 'Banco Itaú Unibanco (341) · Conta Profissional',
  };
}

export function ProfileAndPixTab({ onNotify }: ProfileAndPixTabProps) {
  const { state, updateTaxProfile } = usePersonappData();
  const isPj = state.taxProfile.regime === 'pj_simples_fator_r';

  const [pixConfig, setPixConfig] = useState<DirectPixConfig>(() =>
    loadPixConfig(state.taxProfile.cnpjOrCpf),
  );
  const [copiedPix, setCopiedPix] = useState(false);

  const handleSavePix = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      localStorage.setItem(PIX_STORAGE_KEY, JSON.stringify(pixConfig));
    } catch {
      // ignore storage errors
    }
    onNotify?.('Chave Pix Direto salva para exibição nos avisos de pagamento.');
  };

  const handleCopyPix = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(pixConfig.pixKeyValue).catch(() => {});
    }
    setCopiedPix(true);
    setTimeout(() => setCopiedPix(false), 2000);
    onNotify?.(`Chave Pix copiada: ${pixConfig.pixKeyValue}`);
  };

  return (
    <div
      data-testid="profile-and-pix-tab"
      className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
    >
      {/* Left 7 cols: Chave Pix Direto (100% repasse ao profissional) */}
      <section className="lg:col-span-7 bg-white rounded-3xl border border-[#E6E8EF] p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-[#EAFAD8] text-[#1E4610] flex items-center justify-center shrink-0">
              <KeyRound className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-display font-bold text-base text-[#141519]">
                Recebimento via Pix Direto
              </h2>
              <p className="text-xs text-[#646874]">
                O paciente transfere diretamente para sua conta, sem retenção ou taxa de intermediação.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCopyPix}
            className="px-3.5 py-1.5 rounded-full bg-[#141519] text-white text-xs font-semibold hover:bg-[#2a2c34] inline-flex items-center gap-1.5 transition-colors"
          >
            {copiedPix ? (
              <Check className="w-3.5 h-3.5 text-[#B8F57B]" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            <span>{copiedPix ? 'Chave copiada!' : 'Copiar Chave Pix'}</span>
          </button>
        </div>

        <form onSubmit={handleSavePix} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <label className="sm:col-span-4 space-y-1">
              <span className="text-[11px] font-semibold text-[#646874] block">Tipo de chave</span>
              <select
                value={pixConfig.pixKeyType}
                onChange={(e) =>
                  setPixConfig((prev) => ({
                    ...prev,
                    pixKeyType: e.target.value as DirectPixConfig['pixKeyType'],
                  }))
                }
                className="w-full px-3.5 py-2.5 rounded-2xl bg-[#F7F7FA] text-xs font-medium text-[#141519] focus:outline-none focus:ring-1 focus:ring-[#141519]"
              >
                <option value="cnpj_cpf">CNPJ / CPF</option>
                <option value="email">E-mail</option>
                <option value="telefone">Telefone</option>
                <option value="aleatoria">Chave Aleatória</option>
              </select>
            </label>

            <label className="sm:col-span-8 space-y-1">
              <span className="text-[11px] font-semibold text-[#646874] block">
                Chave Pix exibida ao paciente
              </span>
              <input
                type="text"
                value={pixConfig.pixKeyValue}
                onChange={(e) =>
                  setPixConfig((prev) => ({ ...prev, pixKeyValue: e.target.value }))
                }
                className="w-full px-3.5 py-2.5 rounded-2xl bg-[#F7F7FA] font-mono text-xs text-[#141519] focus:outline-none focus:ring-1 focus:ring-[#141519]"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="text-[11px] font-semibold text-[#646874] block">
                Titular / Razão Social
              </span>
              <input
                type="text"
                value={pixConfig.beneficiaryName}
                onChange={(e) =>
                  setPixConfig((prev) => ({ ...prev, beneficiaryName: e.target.value }))
                }
                className="w-full px-3.5 py-2.5 rounded-2xl bg-[#F7F7FA] text-xs text-[#141519] focus:outline-none focus:ring-1 focus:ring-[#141519]"
              />
            </label>

            <label className="space-y-1">
              <span className="text-[11px] font-semibold text-[#646874] block">
                Instituição Bancária
              </span>
              <input
                type="text"
                value={pixConfig.bankLabel}
                onChange={(e) =>
                  setPixConfig((prev) => ({ ...prev, bankLabel: e.target.value }))
                }
                className="w-full px-3.5 py-2.5 rounded-2xl bg-[#F7F7FA] text-xs text-[#141519] focus:outline-none focus:ring-1 focus:ring-[#141519]"
              />
            </label>
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-[#1E4610] font-medium inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>Repasse 100% direto · Zero taxa de subadquirência</span>
            </span>
            <button
              type="submit"
              className="px-5 py-2 rounded-full bg-[#141519] text-white text-xs font-semibold hover:bg-[#2a2c34] transition-colors"
            >
              Salvar Dados Pix
            </button>
          </div>
        </form>
      </section>

      {/* Right 5 cols: Perfil Fiscal & Credencial de Conselho */}
      <section className="lg:col-span-5 bg-white rounded-3xl border border-[#E6E8EF] p-6 space-y-5">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-2xl bg-[#EFECFF] text-[#5B3FD6] flex items-center justify-center shrink-0">
            <Landmark className="w-4 h-4" />
          </div>
          <div>
            <h2 className="font-display font-bold text-base text-[#141519]">
              Perfil Tributário &amp; Credencial
            </h2>
            <p className="text-xs text-[#646874]">
              Dados impressos automaticamente em Recibos IF-04 e NFS-e.
            </p>
          </div>
        </div>

        <div className="divide-y divide-[#F0F1F6] text-xs">
          <div className="py-3 first:pt-0 flex items-center justify-between gap-3">
            <span className="text-[#646874]">Registro de Conselho</span>
            <span className="font-mono font-semibold text-[#141519]">
              {state.taxProfile.registryCode}
            </span>
          </div>
          <div className="py-3 flex items-center justify-between gap-3">
            <span className="text-[#646874]">Documento Fiscal (CNPJ/CPF)</span>
            <span className="font-mono font-semibold text-[#141519]">
              {state.taxProfile.cnpjOrCpf}
            </span>
          </div>
          <div className="py-3 last:pb-0 flex items-center justify-between gap-3">
            <span className="text-[#646874]">Emissão automática ao quitar</span>
            <span className="font-semibold text-[#1E4610]">
              {state.taxProfile.autoEmitOnPayment ? 'Ativada' : 'Manual / em lote'}
            </span>
          </div>
        </div>

        <div className="rounded-2xl bg-[#F7F7FA] p-4 space-y-2.5">
          <p className="text-xs font-semibold text-[#141519]">Regime Tributário Ativo</p>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                updateTaxProfile({ regime: 'pj_simples_fator_r' });
                onNotify?.('Regime atualizado para PJ · Simples Nacional (Fator R).');
              }}
              className={`flex-1 py-2 px-3 rounded-full text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                isPj ? 'bg-[#141519] text-white' : 'bg-white text-[#646874] hover:text-[#141519]'
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>PJ · Simples</span>
            </button>
            <button
              type="button"
              onClick={() => {
                updateTaxProfile({ regime: 'pf_carne_leao' });
                onNotify?.('Regime atualizado para PF · Carnê-Leão / Receita Saúde.');
              }}
              className={`flex-1 py-2 px-3 rounded-full text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                !isPj ? 'bg-[#141519] text-white' : 'bg-white text-[#646874] hover:text-[#141519]'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>PF · Carnê-Leão</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
