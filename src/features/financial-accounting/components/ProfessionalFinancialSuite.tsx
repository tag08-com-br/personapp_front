import React, { Suspense, lazy } from 'react';
import { Briefcase, CreditCard, FileCheck2, KeyRound, TrendingUp } from 'lucide-react';
import { useNavigation } from '@/src/app/NavigationContext';
import { ChunkLoadingFallback } from '@/src/shared/ui';

// Sub-tabs loaded lazily on demand so tax/fiscal/billing chunks stay isolated
const CashflowAndTaxTab = lazy(() =>
  import('../tax-intelligence/components/CashflowAndTaxTab').then((m) => ({
    default: m.CashflowAndTaxTab,
  })),
);
const BillingAndPackagesTab = lazy(() =>
  import('../billing-engine/components/BillingAndPackagesTab').then((m) => ({
    default: m.BillingAndPackagesTab,
  })),
);
const ProfessionalFiscalCentralTab = lazy(() =>
  import('../fiscal-vault/components/ProfessionalFiscalCentralTab').then((m) => ({
    default: m.ProfessionalFiscalCentralTab,
  })),
);
const ServicesAndAgreementsTab = lazy(() =>
  import('./ServicesAndAgreementsTab').then((m) => ({
    default: m.ServicesAndAgreementsTab,
  })),
);
const ProfileAndPixTab = lazy(() =>
  import('./ProfileAndPixTab').then((m) => ({
    default: m.ProfileAndPixTab,
  })),
);

export function ProfessionalFinancialSuite({ onNotify }: { onNotify?: (msg: string) => void }) {
  const { financialSubTab: activeSubTab, setFinancialSubTab: setActiveSubTab } = useNavigation();

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-[#141519] tracking-tight">
            Inteligência Financeira e Contábil
          </h1>
          <p className="text-sm text-[#646874]">
            Fluxo de caixa real, controle administrativo direto, Cofre de Impostos (PF/PJ), Acordos e Pix Direto.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Seções do módulo financeiro"
          className="inline-flex max-w-full overflow-x-auto items-center gap-1 p-1 bg-white border border-[#E6E8EF] rounded-full"
        >
          {(
            [
              { id: 'fluxo', label: 'Fluxo de Caixa Real', icon: TrendingUp },
              { id: 'cobrancas', label: 'Cobranças & Pacotes', icon: CreditCard },
              { id: 'fiscal', label: 'Central Fiscal', icon: FileCheck2 },
              { id: 'servicos', label: 'Serviços & Acordos', icon: Briefcase },
              { id: 'perfil_pix', label: 'Perfil & Pix', icon: KeyRound },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeSubTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                data-testid={`financial-subtab-${tab.id}`}
                onClick={() => setActiveSubTab(tab.id)}
                className={`px-3.5 py-2 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#141519] text-white'
                    : 'text-[#646874] hover:text-[#141519]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <Suspense fallback={<ChunkLoadingFallback label="Carregando inteligência financeira..." compact />}>
        {activeSubTab === 'fluxo' && <CashflowAndTaxTab onNotify={onNotify} />}
        {activeSubTab === 'cobrancas' && <BillingAndPackagesTab onNotify={onNotify} />}
        {activeSubTab === 'fiscal' && <ProfessionalFiscalCentralTab onNotify={onNotify} />}
        {activeSubTab === 'servicos' && <ServicesAndAgreementsTab onNotify={onNotify} />}
        {activeSubTab === 'perfil_pix' && <ProfileAndPixTab onNotify={onNotify} />}
      </Suspense>
    </div>
  );
}
