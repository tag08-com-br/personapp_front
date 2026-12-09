import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import type { PatientTab, ProfessionalTab, TopWorkspace } from '@/src/entities';

export type FinancialSubTab = 'fluxo' | 'cobrancas' | 'fiscal' | 'servicos' | 'perfil_pix';
export type ActivitiesSubTab = 'atividades' | 'diario';
export type ClinicalViewMode = 'grid' | 'detail';
export type SessionViewMode = 'agenda' | 'room';

export interface NavigationContextValue {
  workspace: TopWorkspace;
  setWorkspace: (w: TopWorkspace) => void;
  patientTab: PatientTab;
  setPatientTab: (t: PatientTab) => void;
  activitiesSubTab: ActivitiesSubTab;
  setActivitiesSubTab: (sub: ActivitiesSubTab) => void;
  professionalTab: ProfessionalTab;
  setProfessionalTab: (t: ProfessionalTab) => void;
  financialSubTab: FinancialSubTab;
  setFinancialSubTab: (tab: FinancialSubTab) => void;
  clinicalViewMode: ClinicalViewMode;
  setClinicalViewMode: (mode: ClinicalViewMode) => void;
  sessionViewMode: SessionViewMode;
  setSessionViewMode: (mode: SessionViewMode) => void;
  activeTaskId: string | null;
  setActiveTaskId: (id: string | null) => void;
  selectedClinicalPatientId: string;
  setSelectedClinicalPatientId: (patientId: string) => void;
  selectedPatientProfessionalId: string;
  setSelectedPatientProfessionalId: (professionalId: string) => void;
  activeSessionId: string;
  setActiveSessionId: (sessionId: string) => void;
  openPatientDetail: (patientId: string) => void;
  openSessionRoom: (sessionId?: string) => void;

  // SmartChatFloatingWidget UI state isolated here so opening/closing chat never re-renders business metrics
  chatWidgetOpen: boolean;
  setChatWidgetOpen: (open: boolean) => void;
  chatWidgetHasOpenedOnce: boolean;
  chatWidgetRequestedView: 'list' | 'conversation';
  chatWidgetOpenSignal: number;
  openFloatingChat: (options?: {
    patientId?: string;
    view?: 'list' | 'conversation';
  }) => void;
  closeFloatingChat: () => void;
  openPatientDiary: () => void;
}

export interface NavigationActionsValue {
  setWorkspace: (w: TopWorkspace) => void;
  setPatientTab: (t: PatientTab) => void;
  setActivitiesSubTab: (sub: ActivitiesSubTab) => void;
  setProfessionalTab: (t: ProfessionalTab) => void;
  setFinancialSubTab: (tab: FinancialSubTab) => void;
  setClinicalViewMode: (mode: ClinicalViewMode) => void;
  setSessionViewMode: (mode: SessionViewMode) => void;
  setActiveTaskId: (id: string | null) => void;
  setSelectedClinicalPatientId: (patientId: string) => void;
  setSelectedPatientProfessionalId: (professionalId: string) => void;
  setActiveSessionId: (sessionId: string) => void;
  openPatientDetail: (patientId: string) => void;
  openSessionRoom: (sessionId?: string) => void;
  setChatWidgetOpen: (open: boolean) => void;
  openFloatingChat: (options?: {
    patientId?: string;
    view?: 'list' | 'conversation';
  }) => void;
  closeFloatingChat: () => void;
  openPatientDiary: () => void;
}

const NavigationStateContext = createContext<NavigationContextValue | null>(null);
const NavigationActionsContext = createContext<NavigationActionsValue | null>(null);

export function NavigationProvider({ children }: { children: React.ReactNode }) {
  const [workspace, setWorkspace] = useState<TopWorkspace>('paciente');
  const [patientTab, setPatientTab] = useState<PatientTab>('trilha');
  const [activitiesSubTab, setActivitiesSubTab] = useState<ActivitiesSubTab>('atividades');
  const [professionalTab, setProfessionalTab] = useState<ProfessionalTab>('dashboard');
  const [financialSubTab, setFinancialSubTab] = useState<FinancialSubTab>('fluxo');
  const [clinicalViewMode, setClinicalViewMode] = useState<ClinicalViewMode>('grid');
  const [sessionViewMode, setSessionViewMode] = useState<SessionViewMode>('agenda');
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);
  const [selectedClinicalPatientId, setSelectedClinicalPatientId] = useState<string>('pat-ana');
  const [selectedPatientProfessionalId, setSelectedPatientProfessionalId] =
    useState<string>('pro-camila');
  const [activeSessionId, setActiveSessionId] = useState<string>('sess-ana-today');

  const [chatWidgetOpen, setChatWidgetOpen] = useState(false);
  const [chatWidgetHasOpenedOnce, setChatWidgetHasOpenedOnce] = useState(false);
  const [chatWidgetRequestedView, setChatWidgetRequestedView] = useState<'list' | 'conversation'>(
    'list',
  );
  const [chatWidgetOpenSignal, setChatWidgetOpenSignal] = useState(0);

  const openPatientDetail = useCallback((patientId: string) => {
    setSelectedClinicalPatientId(patientId);
    setProfessionalTab('prontuario');
    setClinicalViewMode('detail');
    setWorkspace('profissional');
  }, []);

  const openSessionRoom = useCallback((sessionId?: string) => {
    if (sessionId) {
      setActiveSessionId(sessionId);
    }
    setSessionViewMode('room');
    setWorkspace('atendimento');
  }, []);

  const openFloatingChat = useCallback(
    (options?: { patientId?: string; view?: 'list' | 'conversation' }) => {
      if (options?.patientId) {
        setSelectedClinicalPatientId(options.patientId);
      }
      if (options?.view) {
        setChatWidgetRequestedView(options.view);
      } else if (options?.patientId) {
        setChatWidgetRequestedView('conversation');
      }
      setChatWidgetHasOpenedOnce(true);
      setChatWidgetOpen(true);
      setChatWidgetOpenSignal((prev) => prev + 1);
    },
    [],
  );

  const closeFloatingChat = useCallback(() => {
    setChatWidgetOpen(false);
  }, []);

  const openPatientDiary = useCallback(() => {
    setWorkspace('paciente');
    setPatientTab('atividades');
    setActivitiesSubTab('diario');
  }, []);

  // Referentially stable forever — consumers never re-render on route/tab/chat changes
  const actionsValue = useMemo<NavigationActionsValue>(
    () => ({
      setWorkspace,
      setPatientTab,
      setActivitiesSubTab,
      setProfessionalTab,
      setFinancialSubTab,
      setClinicalViewMode,
      setSessionViewMode,
      setActiveTaskId,
      setSelectedClinicalPatientId,
      setSelectedPatientProfessionalId,
      setActiveSessionId,
      openPatientDetail,
      openSessionRoom,
      setChatWidgetOpen,
      openFloatingChat,
      closeFloatingChat,
      openPatientDiary,
    }),
    [openPatientDetail, openSessionRoom, openFloatingChat, closeFloatingChat, openPatientDiary],
  );

  const value = useMemo<NavigationContextValue>(
    () => ({
      workspace,
      setWorkspace,
      patientTab,
      setPatientTab,
      activitiesSubTab,
      setActivitiesSubTab,
      professionalTab,
      setProfessionalTab,
      financialSubTab,
      setFinancialSubTab,
      clinicalViewMode,
      setClinicalViewMode,
      sessionViewMode,
      setSessionViewMode,
      activeTaskId,
      setActiveTaskId,
      selectedClinicalPatientId,
      setSelectedClinicalPatientId,
      selectedPatientProfessionalId,
      setSelectedPatientProfessionalId,
      activeSessionId,
      setActiveSessionId,
      openPatientDetail,
      openSessionRoom,
      chatWidgetOpen,
      setChatWidgetOpen,
      chatWidgetHasOpenedOnce,
      chatWidgetRequestedView,
      chatWidgetOpenSignal,
      openFloatingChat,
      closeFloatingChat,
      openPatientDiary,
    }),
    [
      workspace,
      patientTab,
      activitiesSubTab,
      professionalTab,
      financialSubTab,
      clinicalViewMode,
      sessionViewMode,
      activeTaskId,
      selectedClinicalPatientId,
      selectedPatientProfessionalId,
      activeSessionId,
      openPatientDetail,
      openSessionRoom,
      chatWidgetOpen,
      chatWidgetHasOpenedOnce,
      chatWidgetRequestedView,
      chatWidgetOpenSignal,
      openFloatingChat,
      closeFloatingChat,
      openPatientDiary,
    ],
  );

  return (
    <NavigationActionsContext.Provider value={actionsValue}>
      <NavigationStateContext.Provider value={value}>
        {children}
      </NavigationStateContext.Provider>
    </NavigationActionsContext.Provider>
  );
}

export function useNavigation(): NavigationContextValue {
  const ctx = useContext(NavigationStateContext);
  if (!ctx) {
    throw new Error('useNavigation must be used inside NavigationProvider');
  }
  return ctx;
}

export function useNavigationActions(): NavigationActionsValue {
  const ctx = useContext(NavigationActionsContext);
  if (!ctx) {
    throw new Error('useNavigationActions must be used inside NavigationProvider');
  }
  return ctx;
}
