import React, { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { shouldTriggerAnamnesisGate } from '@/packages/core/src/index';
import { useNavigation } from '@/src/app/NavigationContext';
import { usePersonappData } from '@/src/app/PersonappContext';
import { ChunkLoadingFallback } from '@/src/shared/ui';

// Lazy load SmartChatWorkspace strictly on first open so initial bundle remains lightweight
const SmartChatWorkspace = lazy(() =>
  import('./SmartChatWorkspace').then((m) => ({ default: m.SmartChatWorkspace })),
);

export function SmartChatFloatingWidget() {
  const { state, isAuthenticated, activeRole } = usePersonappData();
  const {
    workspace,
    patientTab,
    professionalTab,
    activeTaskId,
    activeSessionId,
    chatWidgetOpen: isOpen,
    chatWidgetHasOpenedOnce: hasOpenedOnce,
    chatWidgetRequestedView: requestedView,
    chatWidgetOpenSignal: openSignal,
    openFloatingChat,
    closeFloatingChat,
  } = useNavigation();
  const [desktopExpanded, setDesktopExpanded] = useState(true);

  const activeSession = useMemo(
    () => state.clinicalSessions.find((s) => s.id === activeSessionId),
    [state.clinicalSessions, activeSessionId],
  );

  const isLiveSessionRoom =
    workspace === 'atendimento' && activeSession?.status === 'em_andamento';
  const isPatientImmersionMode = activeRole === 'paciente' && activeTaskId !== null;
  const isOnMessagesHub =
    (activeRole === 'profissional' &&
      workspace === 'profissional' &&
      professionalTab === 'mensagens') ||
    (activeRole === 'paciente' &&
      workspace === 'paciente' &&
      patientTab === 'mensagens');
  const isAnamnesisGateOpen = shouldTriggerAnamnesisGate({
    isAuthenticated,
    activeRole,
    anamnesisCompleted: state.anamnesisCompleted,
    anamnesisSkipped: state.anamnesisSkipped,
  });

  const shouldHideInFocusMode =
    !isAuthenticated ||
    isLiveSessionRoom ||
    isPatientImmersionMode ||
    isOnMessagesHub ||
    isAnamnesisGateOpen;

  // Close drawer automatically if user enters a Focus Mode context or switches role
  useEffect(() => {
    if (shouldHideInFocusMode && isOpen) {
      closeFloatingChat();
    }
  }, [shouldHideInFocusMode, isOpen, closeFloatingChat]);

  useEffect(() => {
    closeFloatingChat();
  }, [activeRole, closeFloatingChat]);

  const unreadCount = useMemo(() => {
    if (activeRole === 'profissional') {
      return state.smartChatThreads
        .filter((t) => !t.professionalId || t.professionalId === 'pro-camila')
        .reduce((acc, thread) => acc + Math.max(0, thread.unreadByProfessional), 0);
    }
    const ownThread = state.smartChatThreads.find(
      (t) => t.patientId === state.patient.id,
    );
    if (!ownThread) return 0;
    return ownThread.messages.filter(
      (m) => m.senderRole === 'profissional' && m.card?.status === 'pendente',
    ).length;
  }, [activeRole, state.smartChatThreads, state.patient.id]);

  const openChatContextually = useCallback(
    (forcePatientId?: string) => {
      if (activeRole === 'profissional') {
        if (forcePatientId) {
          openFloatingChat({ patientId: forcePatientId, view: 'conversation' });
        } else {
          openFloatingChat({ view: 'list' });
        }
      } else {
        openFloatingChat({ view: 'conversation' });
      }
    },
    [activeRole, openFloatingChat],
  );

  // Support programmatic open from contextual links (e.g. SessionSmartChatRecados)
  useEffect(() => {
    const handler = (event: Event) => {
      if (shouldHideInFocusMode) return;
      const custom = event as CustomEvent<{ patientId?: string }>;
      openChatContextually(custom.detail?.patientId);
    };
    window.addEventListener('personapp:open-chat-widget', handler);
    return () => window.removeEventListener('personapp:open-chat-widget', handler);
  }, [shouldHideInFocusMode, openChatContextually]);

  if (shouldHideInFocusMode) {
    return null;
  }

  return (
    <>
      {/* Expanded Floating Drawer — stays mounted once opened so conversation state persists on minimize */}
      {hasOpenedOnce && (
        <div
          role="dialog"
          aria-label="Chat Inteligente flutuante"
          data-testid="smart-chat-floating-window"
          className={
            isOpen
              ? activeRole === 'profissional' && desktopExpanded
                ? 'fixed inset-x-3 bottom-20 h-[72vh] z-50 md:inset-x-auto md:bottom-6 md:right-6 md:w-[400px] md:h-[560px] lg:w-[780px] lg:h-[600px] transition-[width,height] duration-200'
                : 'fixed inset-x-3 bottom-20 h-[72vh] z-50 md:inset-x-auto md:bottom-6 md:right-6 md:w-[390px] md:h-[560px] transition-[width,height] duration-200'
              : 'hidden'
          }
        >
          <Suspense
            fallback={
              <div className="h-full bg-white rounded-3xl border border-[#E6E8EF] shadow-2xl flex items-center justify-center">
                <ChunkLoadingFallback label="Abrindo Chat Inteligente..." compact />
              </div>
            }
          >
            <SmartChatWorkspace
              mode="floating"
              initialFloatingView={requestedView}
              openSignal={openSignal}
              desktopExpanded={activeRole === 'profissional' && desktopExpanded}
              onToggleDesktopExpanded={() => setDesktopExpanded((prev) => !prev)}
              onMinimize={closeFloatingChat}
            />
          </Suspense>
        </div>
      )}

      {/* Minimized Floating Action Button (FAB) */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => openChatContextually()}
          aria-label={
            unreadCount > 0
              ? `Abrir Chat Inteligente (${unreadCount} mensagens não lidas)`
              : 'Abrir Chat Inteligente'
          }
          data-testid="smart-chat-fab"
          className="fixed bottom-20 right-4 md:bottom-6 md:right-6 z-50 w-14 h-14 rounded-full bg-[#141519] text-white shadow-xl hover:bg-[#2a2c34] active:scale-95 transition-all flex items-center justify-center ring-4 ring-white/80"
        >
          <MessageCircle className="w-6 h-6" />
          {unreadCount > 0 && (
            <span
              data-testid="smart-chat-fab-badge"
              className="absolute -top-1 -right-1 min-w-[22px] h-[22px] px-1.5 rounded-full bg-[#C5F88E] text-[#141519] font-mono text-[11px] font-bold tabular-nums flex items-center justify-center border-2 border-white shadow-sm"
            >
              {unreadCount}
            </span>
          )}
        </button>
      )}
    </>
  );
}
