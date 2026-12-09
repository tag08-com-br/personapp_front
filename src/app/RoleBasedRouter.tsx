import React, { Suspense, lazy, useCallback, useMemo } from 'react';
import type { PatientTab, ProfessionalTab } from '@/src/entities';
import { ChunkLoadingFallback } from '@/src/shared/ui';
import { SmartChatFloatingWidget } from '@/src/features/smart-chat/components/SmartChatFloatingWidget';
import { usePersonapp } from './PersonappContext';

// Strict Role-Based & Module-Based Code Splitting:
// Patient never loads Professional chunks, and heavy modules load strictly on demand.
const AuthScreen = lazy(() =>
  import('@/src/features/auth/components/AuthScreen').then((m) => ({
    default: m.AuthScreen,
  })),
);
const AnamnesisGate = lazy(() =>
  import('@/src/features/anamnesis/components/AnamnesisGate').then((m) => ({
    default: m.AnamnesisGate,
  })),
);
const PatientWorkspace = lazy(() =>
  import('@/src/features/gamification/components/PatientWorkspace').then((m) => ({
    default: m.PatientWorkspace,
  })),
);
const ProfessionalWorkspace = lazy(() =>
  import('@/src/features/clinical-dashboard/components/ProfessionalWorkspace').then((m) => ({
    default: m.ProfessionalWorkspace,
  })),
);
const SessionEngineWorkspace = lazy(() =>
  import('@/src/features/session-engine/components/SessionEngineWorkspace').then((m) => ({
    default: m.SessionEngineWorkspace,
  })),
);

const PATIENT_NAV: Array<{
  id: 'trilha' | 'atividades' | 'atendimento' | 'mensagens' | 'carteira';
  label: string;
}> = [
  { id: 'trilha', label: 'Trilha' },
  { id: 'atividades', label: 'Atividades' },
  { id: 'atendimento', label: 'Sessões' },
  { id: 'mensagens', label: 'Mensagens' },
  { id: 'carteira', label: 'Carteira' },
];

const PROFESSIONAL_NAV: Array<{
  id: 'dashboard' | 'prontuario' | 'financeiro' | 'atendimento';
  label: string;
}> = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'prontuario', label: 'Prontuário' },
  { id: 'financeiro', label: 'Financeiro' },
  { id: 'atendimento', label: 'Sessões' },
];

export function RoleBasedRouter() {
  const {
    state,
    activeRole,
    workspace,
    setWorkspace,
    patientTab,
    setPatientTab,
    professionalTab,
    setProfessionalTab,
    setClinicalViewMode,
    setSessionViewMode,
    isAuthenticated,
    logout,
  } = usePersonapp();

  const isPatient = activeRole === 'paciente';
  const walletHasUpdates = isPatient && (state.walletUnreadUpdatesCount ?? 0) > 0;

  const activeKey = useMemo(
    () =>
      workspace === 'atendimento'
        ? 'atendimento'
        : isPatient
          ? patientTab === 'profissionais' || patientTab === 'privacidade'
            ? 'trilha'
            : patientTab
          : professionalTab,
    [workspace, isPatient, patientTab, professionalTab],
  );

  const handleSelectNav = useCallback(
    (id: string) => {
      if (id === 'atendimento') {
        setSessionViewMode('agenda');
        setWorkspace('atendimento');
        return;
      }
      if (isPatient) {
        setPatientTab(id as PatientTab);
        setWorkspace('paciente');
      } else {
        if (id === 'prontuario') {
          setClinicalViewMode('grid');
        }
        setProfessionalTab(id as ProfessionalTab);
        setWorkspace('profissional');
      }
    },
    [isPatient, setPatientTab, setProfessionalTab, setClinicalViewMode, setSessionViewMode, setWorkspace],
  );

  if (!isAuthenticated) {
    return (
      <Suspense fallback={<ChunkLoadingFallback label="Carregando acesso seguro..." />}>
        <AuthScreen />
      </Suspense>
    );
  }

  const currentNavList = isPatient ? PATIENT_NAV : PROFESSIONAL_NAV;

  return (
    <div className="min-h-screen bg-[#F7F7FA] text-[#141519] flex flex-col">
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-[#E6E8EF]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-12 md:h-16 flex items-center justify-between gap-4 sm:gap-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              handleSelectNav(isPatient ? 'trilha' : 'dashboard');
            }}
            className="text-base sm:text-lg font-display font-extrabold tracking-tight text-[#141519] whitespace-nowrap shrink-0"
          >
            Personapp
          </a>

          <nav
            aria-label={
              isPatient ? 'Navegação principal do paciente' : 'Navegação principal do profissional'
            }
            className="hidden md:flex items-center gap-6"
          >
            {currentNavList.map((item) => {
              const active = activeKey === item.id;
              const showWalletDot = item.id === 'carteira' && walletHasUpdates && !active;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectNav(item.id)}
                  aria-label={showWalletDot ? 'Carteira (novas atualizações)' : item.label}
                  className={`relative inline-flex items-center gap-1.5 text-sm font-medium py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                    active
                      ? 'text-[#141519] border-[#141519]'
                      : 'text-[#646874] border-transparent hover:text-[#141519]'
                  }`}
                >
                  <span>{item.label}</span>
                  {showWalletDot && (
                    <span
                      data-testid="wallet-novelty-dot"
                      aria-hidden="true"
                      className="w-2 h-2 rounded-full bg-[#5B3FD6] ring-2 ring-[#EFECFF]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="md:hidden flex-1 flex justify-center min-w-0">
            <select
              aria-label="Navegação de telas"
              value={activeKey}
              onChange={(e) => handleSelectNav(e.target.value)}
              className="max-w-[175px] w-full px-3 py-1.5 rounded-full bg-[#F7F7FA] border border-[#E6E8EF] text-xs font-medium text-[#141519] focus:outline-none focus:border-[#141519] truncate"
            >
              {currentNavList.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>

          <div className="shrink-0">
            <button
              type="button"
              onClick={logout}
              className="px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-full bg-[#141519] text-white text-xs font-medium hover:bg-[#2a2c34] transition-colors whitespace-nowrap shrink-0"
            >
              Sair
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <Suspense fallback={<ChunkLoadingFallback label="Carregando ambiente seguro..." />}>
          {workspace === 'atendimento' ? (
            <SessionEngineWorkspace />
          ) : isPatient ? (
            <AnamnesisGate>
              <PatientWorkspace />
            </AnamnesisGate>
          ) : (
            <ProfessionalWorkspace />
          )}
        </Suspense>
      </main>

      <SmartChatFloatingWidget />
    </div>
  );
}
