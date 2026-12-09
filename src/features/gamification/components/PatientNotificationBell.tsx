import React, { useState } from 'react';
import { Bell, ClipboardList } from 'lucide-react';
import type {
  AnamnesisRequest,
  ClinicalSessionRecord,
  PatientNotification,
} from '@/src/entities';

interface PatientNotificationBellProps {
  notifications: PatientNotification[];
  unreadCount: number;
  pendingRequests: AnamnesisRequest[];
  pendingCheckoutSessions: ClinicalSessionRecord[];
  onMarkNotificationRead: (id: string) => void;
  onOpenCustomAnamnesis: (request: AnamnesisRequest) => void;
  onConfirmSessionCheckout: (sessionId: string) => void;
}

export const PatientNotificationBell = React.memo(function PatientNotificationBell({
  notifications,
  unreadCount,
  pendingRequests,
  pendingCheckoutSessions,
  onMarkNotificationRead,
  onOpenCustomAnamnesis,
  onConfirmSessionCheckout,
}: PatientNotificationBellProps) {
  const [bellOpen, setBellOpen] = useState(false);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setBellOpen((prev) => !prev)}
        aria-label={`Notificações (${unreadCount} não lidas)`}
        aria-expanded={bellOpen}
        className="px-3.5 py-2 rounded-full bg-white border border-[#E6E8EF] hover:border-[#141519] text-xs font-medium text-[#141519] inline-flex items-center gap-2 transition-colors whitespace-nowrap"
      >
        <Bell className="w-4 h-4" />
        <span>Sineta</span>
        {unreadCount > 0 && (
          <span className="px-1.5 py-0.5 rounded-full bg-[#141519] text-white font-mono text-[10px] tabular-nums">
            {unreadCount}
          </span>
        )}
      </button>

      {bellOpen && (
        <div
          role="region"
          aria-label="Central de notificações"
          className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-3xl border border-[#E6E8EF] shadow-xl p-4 z-40 space-y-3"
        >
          <div className="flex items-center justify-between">
            <p className="font-display font-bold text-sm text-[#141519]">Notificações</p>
            <span className="text-xs text-[#646874] tabular-nums">
              {unreadCount} pendente(s)
            </span>
          </div>

          {notifications.length === 0 ? (
            <p className="text-xs text-[#646874] py-3">
              Nenhuma notificação nova no momento.
            </p>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {notifications.map((notif) => {
                const matchedReq = pendingRequests.find(
                  (r) => r.id === notif.relatedRequestId,
                );
                return (
                  <div
                    key={notif.id}
                    className={`p-3 rounded-2xl border space-y-2 ${
                      notif.read
                        ? 'bg-[#F7F7FA] border-[#E6E8EF]'
                        : 'bg-[#EFECFF] border-[#C7B8FF]'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <ClipboardList className="w-4 h-4 text-[#141519] shrink-0 mt-0.5" />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium text-[#141519]">{notif.message}</p>
                        <p className="text-[11px] text-[#646874] mt-0.5">{notif.timeLabel}</p>
                      </div>
                    </div>
                    {matchedReq && (
                      <button
                        type="button"
                        onClick={() => {
                          onMarkNotificationRead(notif.id);
                          setBellOpen(false);
                          onOpenCustomAnamnesis(matchedReq);
                        }}
                        className="w-full py-2 px-3 rounded-full bg-[#141519] text-white text-xs font-medium hover:bg-[#2a2c34]"
                      >
                        Responder anamnese agora
                      </button>
                    )}
                    {notif.kind === 'session' &&
                      notif.relatedRequestId &&
                      pendingCheckoutSessions.some((s) => s.id === notif.relatedRequestId) && (
                        <button
                          type="button"
                          onClick={() => {
                            onConfirmSessionCheckout(notif.relatedRequestId!);
                            setBellOpen(false);
                          }}
                          className="w-full py-2 px-3 rounded-full bg-[#C5F88E] text-[#141519] text-xs font-bold hover:bg-[#b5f275]"
                        >
                          Confirmar Sessão (1 Clique)
                        </button>
                      )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
});
