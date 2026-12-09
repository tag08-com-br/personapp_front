import React, { useMemo, useState } from 'react';
import {
  BookMarked,
  Building2,
  Calendar,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Copy,
  FileText,
  QrCode,
  Receipt,
  Sparkles,
  UserRound,
  Video,
  X,
} from 'lucide-react';
import type {
  ClinicalSessionRecord,
  FinancialSessionRecord,
  NextSessionNotebookItem,
  PatientSessionAccount,
  PatientTask,
  SmartChatThread,
  UserRole,
} from '@/src/entities';
import {
  computePackageUsagePulse,
  resolveNextSessionForThread,
} from '@/packages/core/src/index';
import { Avatar } from '@/src/shared/ui';

interface MessagesContextSidebarProps {
  role: UserRole;
  thread: SmartChatThread;
  sessions: ClinicalSessionRecord[];
  sessionAccount?: PatientSessionAccount;
  completedSessionsCount: number;
  financials: FinancialSessionRecord[];
  notebookItems: NextSessionNotebookItem[];
  pendingTasks: PatientTask[];
  isQuietNow: boolean;
  onClosePanel?: () => void;
  onConfirmSession: (sessionId: string) => void;
  onQuickReschedule: (payload: {
    sessionId: string;
    newDateLabel: string;
    newTimeLabel: string;
    newHoursUntilSession: number;
  }) => void;
  onSaveQuickAgendaNote: (text: string) => void;
  onTriggerBillingReceipt?: () => void;
  onOpenPrescribeActivity?: (patientId: string) => void;
  onOpenPatientRecord?: (patientId: string) => void;
  onOpenFullSchedule?: () => void;
  onOpenPatientReceipts?: () => void;
  onOpenPatientWallet?: () => void;
  onOpenPatientTask?: (taskId: string) => void;
  onNotify?: (msg: string) => void;
}

const QUICK_RESCHEDULE_SLOTS = [
  { dateLabel: 'Qui, 10 Dez', timeLabel: '15:00', hoursUntil: 48 },
  { dateLabel: 'Sex, 11 Dez', timeLabel: '10:00', hoursUntil: 72 },
];

export const MessagesContextSidebar = React.memo(function MessagesContextSidebar({
  role,
  thread,
  sessions,
  sessionAccount,
  completedSessionsCount,
  financials,
  notebookItems,
  pendingTasks,
  isQuietNow,
  onClosePanel,
  onConfirmSession,
  onQuickReschedule,
  onSaveQuickAgendaNote,
  onTriggerBillingReceipt,
  onOpenPrescribeActivity,
  onOpenPatientRecord,
  onOpenFullSchedule,
  onOpenPatientReceipts,
  onOpenPatientWallet,
  onOpenPatientTask,
  onNotify,
}: MessagesContextSidebarProps) {
  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const [quickAgendaText, setQuickAgendaText] = useState('');
  const [pixExpanded, setPixExpanded] = useState(false);
  const [pixCopied, setPixCopied] = useState(false);

  // Clean collapsible accordions so every section stays breathable with zero text clipping
  const [openSections, setOpenSections] = useState({
    session: true,
    actions: true,
    agenda: false,
    packagePix: true,
    patientAccess: true,
  });

  const toggleSection = (key: keyof typeof openSections) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const isPro = role === 'profissional';
  const isPartnerSpecialist =
    !isPro && Boolean(thread.professionalId && thread.professionalId !== 'pro-camila');

  const nextSessionInfo = useMemo(
    () =>
      resolveNextSessionForThread({
        sessions,
        patientId: thread.patientId,
      }),
    [sessions, thread.patientId],
  );

  const packagePulse = useMemo(
    () =>
      computePackageUsagePulse({
        account: sessionAccount,
        completedSessionsCount,
      }),
    [sessionAccount, completedSessionsCount],
  );

  const patientPendingBilling = useMemo(
    () =>
      financials.find(
        (f) =>
          f.patientId === thread.patientId &&
          (f.status === 'pendente' || f.status === 'atrasado' || f.fiscalStatus === 'pronto_emitir'),
      ),
    [financials, thread.patientId],
  );

  const totalSegments = Math.max(1, Math.min(8, packagePulse.totalSessions || 4));
  const filledSegments = Math.max(0, Math.min(totalSegments, packagePulse.usedSessions));

  const handleSaveAgenda = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = quickAgendaText.trim();
    if (!clean) return;
    onSaveQuickAgendaNote(clean);
    setQuickAgendaText('');
  };

  const handleCopyPix = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText('personapp.clinica@pix.br').catch(() => {});
    }
    setPixCopied(true);
    onNotify?.('Chave Pix direta copiada para a área de transferência.');
    window.setTimeout(() => setPixCopied(false), 2200);
  };

  const statusTone =
    nextSessionInfo.statusLabel === 'Confirmada' || nextSessionInfo.statusLabel === 'Em andamento'
      ? 'bg-[#EAFAD8] text-[#1E4610]'
      : 'bg-[#FFF2E2] text-[#9A3412]';

  if (isPro) {
    return (
      <aside
        aria-label="Contexto e ações rápidas do paciente"
        data-testid="hub-pro-context-panel"
        className="bg-white h-full overflow-y-auto divide-y divide-[#F0F1F6]"
      >
        {/* 1. Always-visible Patient Identity & Segmented Package Usage Bar */}
        <section className="p-4 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <Avatar
                src={thread.patientAvatarUrl}
                name={thread.patientName}
                sizeClass="w-11 h-11 shrink-0"
              />
              <div className="min-w-0">
                <p className="font-display font-bold text-sm text-[#141519] truncate">
                  {thread.patientName}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#F7F7FA] text-[10px] font-semibold text-[#4B4F5C]">
                    {nextSessionInfo.modalityLabel === 'Presencial' ? (
                      <Building2 className="w-2.5 h-2.5" />
                    ) : (
                      <Video className="w-2.5 h-2.5" />
                    )}
                    <span>{nextSessionInfo.modalityLabel}</span>
                  </span>
                  <span className="font-mono text-[10px] font-semibold text-[#5B3FD6] tabular-nums">
                    {packagePulse.compactLabel}
                  </span>
                </div>
              </div>
            </div>

            {onClosePanel && (
              <button
                type="button"
                onClick={onClosePanel}
                title="Recolher painel do paciente"
                aria-label="Recolher painel do paciente"
                className="w-7 h-7 rounded-full hover:bg-[#F7F7FA] text-[#646874] hover:text-[#141519] flex items-center justify-center shrink-0 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div data-testid="hub-package-segmented-bar" className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-medium text-[#646874]">
                {packagePulse.isPackage ? 'Uso do pacote' : 'Ritmo de sessões'}
              </span>
              <span className="font-mono text-[11px] font-semibold text-[#141519] tabular-nums">
                {packagePulse.compactLabel}
              </span>
            </div>
            <div
              className="grid gap-1"
              style={{ gridTemplateColumns: `repeat(${totalSegments}, minmax(0, 1fr))` }}
            >
              {Array.from({ length: totalSegments }).map((_, idx) => (
                <span
                  key={idx}
                  className={`h-1.5 rounded-full transition-colors ${
                    idx < filledSegments ? 'bg-[#141519]' : 'bg-[#E6E8EF]'
                  }`}
                />
              ))}
            </div>
            <p className="text-[11px] text-[#646874]">{packagePulse.subtitleLabel}</p>
          </div>
        </section>

        {/* 2. Accordion: Próxima Sessão */}
        <section className="p-4 space-y-3">
          <button
            type="button"
            onClick={() => toggleSection('session')}
            aria-expanded={openSections.session}
            data-testid="hub-accordion-session"
            className="w-full flex items-center justify-between gap-2 text-left"
          >
            <span className="font-display font-bold text-[10px] uppercase tracking-wider text-[#646874]">
              Próxima Sessão
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                data-testid="hub-next-session-status"
                className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${statusTone}`}
              >
                {nextSessionInfo.statusLabel}
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-[#646874] transition-transform ${
                  openSections.session ? 'rotate-180' : ''
                }`}
              />
            </span>
          </button>

          {openSections.session && (
            <div className="space-y-2.5">
              {nextSessionInfo.session ? (
                <>
                  <div className="space-y-0.5">
                    <p className="text-xs font-semibold text-[#141519] flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-[#5B3FD6] shrink-0" />
                      <span>
                        {nextSessionInfo.session.dateLabel} · {nextSessionInfo.session.timeLabel}
                      </span>
                    </p>
                    <p className="text-[11px] text-[#646874] leading-snug">
                      {nextSessionInfo.session.focus || 'Sessão clínica acompanhada'}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-0.5">
                    <button
                      type="button"
                      data-testid="hub-confirm-session-btn"
                      disabled={nextSessionInfo.isConfirmed}
                      onClick={() => onConfirmSession(nextSessionInfo.session!.id)}
                      className={`px-3 py-2 rounded-full text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                        nextSessionInfo.isConfirmed
                          ? 'bg-[#EAFAD8] text-[#1E4610] cursor-default'
                          : 'bg-[#141519] text-white hover:bg-[#2a2c34]'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span>{nextSessionInfo.isConfirmed ? 'Confirmada' : 'Confirmar'}</span>
                    </button>
                    <button
                      type="button"
                      data-testid="hub-reschedule-btn"
                      onClick={() => setRescheduleOpen((prev) => !prev)}
                      className="px-3 py-2 rounded-full bg-[#F7F7FA] hover:bg-[#ECEEF4] text-[#141519] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                    >
                      <CalendarClock className="w-3.5 h-3.5 shrink-0" />
                      <span>Remarcar</span>
                    </button>
                  </div>

                  {rescheduleOpen && (
                    <div data-testid="hub-reschedule-slots" className="pt-1.5 space-y-1.5">
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-[#646874]">
                        Escolher novo horário
                      </p>
                      {QUICK_RESCHEDULE_SLOTS.map((slot) => (
                        <button
                          key={`${slot.dateLabel}-${slot.timeLabel}`}
                          type="button"
                          onClick={() => {
                            onQuickReschedule({
                              sessionId: nextSessionInfo.session!.id,
                              newDateLabel: slot.dateLabel,
                              newTimeLabel: slot.timeLabel,
                              newHoursUntilSession: slot.hoursUntil,
                            });
                            setRescheduleOpen(false);
                          }}
                          className="w-full px-3 py-2 rounded-xl bg-[#F7F7FA] hover:bg-[#EFECFF] hover:text-[#5B3FD6] text-left text-xs font-semibold text-[#141519] flex items-center justify-between transition-colors"
                        >
                          <span>
                            {slot.dateLabel} · {slot.timeLabel}
                          </span>
                          <span className="text-[11px] text-[#5B3FD6]">Aplicar</span>
                        </button>
                      ))}
                      {onOpenFullSchedule && (
                        <button
                          type="button"
                          onClick={onOpenFullSchedule}
                          className="w-full text-center text-[11px] font-semibold text-[#5B3FD6] hover:underline pt-0.5"
                        >
                          Abrir grade completa na Agenda
                        </button>
                      )}
                    </div>
                  )}
                </>
              ) : (
                <div className="space-y-2">
                  <p className="text-xs text-[#646874]">Nenhuma sessão futura agendada.</p>
                  {onOpenFullSchedule && (
                    <button
                      type="button"
                      data-testid="hub-reschedule-btn"
                      onClick={onOpenFullSchedule}
                      className="w-full px-3 py-2 rounded-full bg-[#141519] text-white text-xs font-semibold hover:bg-[#2a2c34]"
                    >
                      Agendar / Remarcar
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </section>

        {/* 3. Accordion: Ações Rápidas */}
        <section className="p-4 space-y-2.5">
          <button
            type="button"
            onClick={() => toggleSection('actions')}
            aria-expanded={openSections.actions}
            data-testid="hub-accordion-actions"
            className="w-full flex items-center justify-between gap-2 text-left"
          >
            <span className="font-display font-bold text-[10px] uppercase tracking-wider text-[#646874]">
              Ações Rápidas
            </span>
            <ChevronDown
              className={`w-3.5 h-3.5 text-[#646874] transition-transform ${
                openSections.actions ? 'rotate-180' : ''
              }`}
            />
          </button>

          {openSections.actions && (
            <div className="space-y-1.5">
              <button
                type="button"
                data-testid="hub-billing-receipt-btn"
                onClick={onTriggerBillingReceipt}
                className="w-full px-3.5 py-2.5 rounded-2xl bg-[#F7F7FA] hover:bg-[#EAFAD8]/70 text-left flex items-center justify-between gap-2 transition-colors"
              >
                <span className="inline-flex items-center gap-2.5 min-w-0">
                  <Receipt className="w-4 h-4 text-[#1E4610] shrink-0" />
                  <span className="text-xs font-semibold text-[#141519]">
                    Recibo / Cobrança (IF-04)
                  </span>
                </span>
                {patientPendingBilling && (
                  <span className="w-2 h-2 rounded-full bg-[#D97706] shrink-0" />
                )}
              </button>

              <button
                type="button"
                data-testid="hub-prescribe-activity-btn"
                onClick={() => onOpenPrescribeActivity?.(thread.patientId)}
                className="w-full px-3.5 py-2.5 rounded-2xl bg-[#F7F7FA] hover:bg-[#EFECFF] text-left flex items-center gap-2.5 transition-colors"
              >
                <Sparkles className="w-4 h-4 text-[#5B3FD6] shrink-0" />
                <span className="text-xs font-semibold text-[#141519]">
                  Prescrever Atividade
                </span>
              </button>

              <button
                type="button"
                data-testid="hub-open-360-btn"
                onClick={() => onOpenPatientRecord?.(thread.patientId)}
                className="w-full px-3.5 py-2.5 rounded-2xl bg-[#F7F7FA] hover:bg-[#ECEEF4] text-left flex items-center gap-2.5 transition-colors"
              >
                <UserRound className="w-4 h-4 text-[#141519] shrink-0" />
                <span className="text-xs font-semibold text-[#141519]">
                  Abrir Ficha 360°
                </span>
              </button>
            </div>
          )}
        </section>

        {/* 4. Accordion: Anotação Rápida de Pauta (IF-05) */}
        <section className="p-4 space-y-2.5">
          <button
            type="button"
            onClick={() => toggleSection('agenda')}
            aria-expanded={openSections.agenda}
            data-testid="hub-accordion-agenda"
            className="w-full flex items-center justify-between gap-2 text-left"
          >
            <span className="font-display font-bold text-[10px] uppercase tracking-wider text-[#646874]">
              Anotação de Pauta (IF-05)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-[#F7F7FA] text-[#4B4F5C] tabular-nums">
                {notebookItems.length}
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-[#646874] transition-transform ${
                  openSections.agenda ? 'rotate-180' : ''
                }`}
              />
            </span>
          </button>

          {openSections.agenda && (
            <div className="space-y-2.5">
              <form onSubmit={handleSaveAgenda} className="space-y-2">
                <textarea
                  rows={2}
                  value={quickAgendaText}
                  onChange={(e) => setQuickAgendaText(e.target.value)}
                  data-testid="hub-quick-agenda-input"
                  placeholder="Anotar tópico para a próxima sessão..."
                  className="w-full px-3 py-2 rounded-2xl bg-[#F7F7FA] text-xs text-[#141519] placeholder:text-[#646874] focus:outline-none focus:ring-1 focus:ring-[#141519] resize-none"
                />
                <button
                  type="submit"
                  disabled={!quickAgendaText.trim()}
                  data-testid="hub-quick-agenda-save"
                  className={`w-full py-2 rounded-full text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                    quickAgendaText.trim()
                      ? 'bg-[#141519] text-white hover:bg-[#2a2c34]'
                      : 'bg-[#F7F7FA] text-[#9DA3B2] cursor-not-allowed'
                  }`}
                >
                  <BookMarked className="w-3.5 h-3.5" />
                  <span>Salvar na Pauta</span>
                </button>
              </form>

              {notebookItems.length > 0 && (
                <div className="divide-y divide-[#F0F1F6] pt-1">
                  {notebookItems.slice(0, 3).map((item) => (
                    <div key={item.id} className="py-2 first:pt-0 space-y-0.5">
                      <p className="text-[11px] text-[#141519] leading-relaxed line-clamp-2">
                        {item.excerpt}
                      </p>
                      <p className="font-mono text-[10px] text-[#646874]">{item.savedAtLabel}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      </aside>
    );
  }

  // PATIENT RIGHT CONTEXT SIDEBAR (with clean collapsible accordions)
  return (
    <aside
      aria-label="Contexto da sua jornada com este especialista"
      data-testid="hub-patient-context-panel"
      className="bg-white h-full overflow-y-auto divide-y divide-[#F0F1F6]"
    >
      {/* 1. Specialist Identity */}
      <section className="p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <Avatar
              src={thread.professionalAvatarUrl}
              name={thread.professionalName}
              sizeClass="w-11 h-11 shrink-0"
            />
            <div className="min-w-0">
              <p className="font-display font-bold text-sm text-[#141519] truncate">
                {thread.professionalName}
              </p>
              <p className="text-[11px] text-[#646874] truncate">
                {thread.professionalSpecialty ?? 'Psicologia'} · {thread.professionalRegistry}
              </p>
              <span
                className={`mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                  isQuietNow
                    ? 'bg-[#FFF2E2] text-[#9A3412]'
                    : 'bg-[#EAFAD8] text-[#1E4610]'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    isQuietNow ? 'bg-[#D97706]' : 'bg-[#16A34A]'
                  }`}
                />
                <span>{isQuietNow ? 'Quiet Hours' : 'Disponível'}</span>
              </span>
            </div>
          </div>

          {onClosePanel && (
            <button
              type="button"
              onClick={onClosePanel}
              title="Recolher painel de contexto"
              aria-label="Recolher painel de contexto"
              className="w-7 h-7 rounded-full hover:bg-[#F7F7FA] text-[#646874] hover:text-[#141519] flex items-center justify-center shrink-0 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </section>

      {/* 2. Accordion: Próxima Sessão */}
      <section className="p-4 space-y-2.5">
        <button
          type="button"
          onClick={() => toggleSection('session')}
          aria-expanded={openSections.session}
          className="w-full flex items-center justify-between gap-2 text-left"
        >
          <span className="font-display font-bold text-[10px] uppercase tracking-wider text-[#646874]">
            Próxima Sessão
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              data-testid="patient-hub-session-status"
              className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                isPartnerSpecialist ? 'bg-[#EFECFF] text-[#5B3FD6]' : statusTone
              }`}
            >
              {isPartnerSpecialist ? 'Retorno mensal' : nextSessionInfo.statusLabel}
            </span>
            <ChevronDown
              className={`w-3.5 h-3.5 text-[#646874] transition-transform ${
                openSections.session ? 'rotate-180' : ''
              }`}
            />
          </span>
        </button>

        {openSections.session && (
          <div className="space-y-2">
            {!isPartnerSpecialist && nextSessionInfo.session ? (
              <>
                <p className="text-xs font-semibold text-[#141519] flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#5B3FD6] shrink-0" />
                  <span>
                    {nextSessionInfo.session.dateLabel} · {nextSessionInfo.session.timeLabel}
                  </span>
                </p>
                <p className="text-[11px] text-[#646874]">
                  {nextSessionInfo.modalityLabel} · 50 min
                </p>
                <div className="grid grid-cols-2 gap-2 pt-0.5">
                  <button
                    type="button"
                    data-testid="patient-hub-confirm-btn"
                    disabled={nextSessionInfo.isConfirmed}
                    onClick={() => onConfirmSession(nextSessionInfo.session!.id)}
                    className={`px-3 py-2 rounded-full text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                      nextSessionInfo.isConfirmed
                        ? 'bg-[#EAFAD8] text-[#1E4610] cursor-default'
                        : 'bg-[#141519] text-white hover:bg-[#2a2c34]'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>{nextSessionInfo.isConfirmed ? 'Confirmada' : 'Confirmar'}</span>
                  </button>
                  <button
                    type="button"
                    data-testid="patient-hub-reschedule-btn"
                    onClick={() => setRescheduleOpen((prev) => !prev)}
                    className="px-3 py-2 rounded-full bg-[#F7F7FA] hover:bg-[#ECEEF4] text-[#141519] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    <CalendarClock className="w-3.5 h-3.5 shrink-0" />
                    <span>Remarcar</span>
                  </button>
                </div>

                {rescheduleOpen && (
                  <div className="pt-1.5 space-y-1.5">
                    {QUICK_RESCHEDULE_SLOTS.map((slot) => (
                      <button
                        key={`${slot.dateLabel}-${slot.timeLabel}`}
                        type="button"
                        onClick={() => {
                          onQuickReschedule({
                            sessionId: nextSessionInfo.session!.id,
                            newDateLabel: slot.dateLabel,
                            newTimeLabel: slot.timeLabel,
                            newHoursUntilSession: slot.hoursUntil,
                          });
                          setRescheduleOpen(false);
                        }}
                        className="w-full px-3 py-2 rounded-xl bg-[#F7F7FA] hover:bg-[#EFECFF] hover:text-[#5B3FD6] text-left text-xs font-semibold text-[#141519] flex items-center justify-between transition-colors"
                      >
                        <span>
                          {slot.dateLabel} · {slot.timeLabel}
                        </span>
                        <span className="text-[11px] text-[#5B3FD6]">Escolher</span>
                      </button>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div className="space-y-1">
                <p className="text-xs font-semibold text-[#141519]">
                  Ter, 15 Dez · 11:00 (Teleconsulta)
                </p>
                <p className="text-[11px] text-[#646874]">
                  Retorno psiquiátrico programado com {thread.professionalName}.
                </p>
              </div>
            )}
          </div>
        )}
      </section>

      {/* 3. Accordion: Pacote & Pagamento Pix */}
      <section className="p-4 space-y-2.5">
        <button
          type="button"
          onClick={() => toggleSection('packagePix')}
          aria-expanded={openSections.packagePix}
          className="w-full flex items-center justify-between gap-2 text-left"
        >
          <span className="font-display font-bold text-[10px] uppercase tracking-wider text-[#646874]">
            Pacote &amp; Pagamento
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="font-mono text-[11px] font-semibold text-[#141519] tabular-nums">
              {isPartnerSpecialist ? 'Avulsa' : packagePulse.compactLabel}
            </span>
            <ChevronDown
              className={`w-3.5 h-3.5 text-[#646874] transition-transform ${
                openSections.packagePix ? 'rotate-180' : ''
              }`}
            />
          </span>
        </button>

        {openSections.packagePix && (
          <div className="space-y-2.5">
            {!isPartnerSpecialist && (
              <div data-testid="patient-hub-package-bar" className="space-y-1">
                <div
                  className="grid gap-1"
                  style={{ gridTemplateColumns: `repeat(${totalSegments}, minmax(0, 1fr))` }}
                >
                  {Array.from({ length: totalSegments }).map((_, idx) => (
                    <span
                      key={idx}
                      className={`h-1.5 rounded-full ${
                        idx < filledSegments ? 'bg-[#141519]' : 'bg-[#E6E8EF]'
                      }`}
                    />
                  ))}
                </div>
                <p className="text-[11px] text-[#646874]">{packagePulse.subtitleLabel}</p>
              </div>
            )}

            <button
              type="button"
              data-testid="patient-hub-pix-btn"
              onClick={() => setPixExpanded((prev) => !prev)}
              className="w-full px-3.5 py-2.5 rounded-full bg-[#141519] text-white hover:bg-[#2a2c34] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <QrCode className="w-3.5 h-3.5 text-[#D6F9A7]" />
              <span>Ver Pix / Pagar</span>
            </button>

            {pixExpanded && (
              <div
                data-testid="patient-hub-pix-panel"
                className="rounded-2xl bg-[#F7F7FA] p-3 space-y-2"
              >
                <p className="text-[11px] font-semibold text-[#141519]">
                  Pix Direto para {thread.professionalName}
                </p>
                <div className="flex items-center justify-between gap-2 bg-white rounded-xl px-2.5 py-1.5">
                  <span className="font-mono text-[11px] text-[#141519] truncate">
                    personapp.clinica@pix.br
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyPix}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#5B3FD6] shrink-0"
                  >
                    {pixCopied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    <span>{pixCopied ? 'Copiado' : 'Copiar'}</span>
                  </button>
                </div>
                {onOpenPatientWallet && (
                  <button
                    type="button"
                    onClick={onOpenPatientWallet}
                    className="w-full text-center text-[11px] font-semibold text-[#141519] hover:text-[#5B3FD6] hover:underline"
                  >
                    Abrir Carteira completa
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </section>

      {/* 4. Accordion: Recibos (IF-04) & Atividades Pendentes */}
      <section className="p-4 space-y-2.5">
        <button
          type="button"
          onClick={() => toggleSection('patientAccess')}
          aria-expanded={openSections.patientAccess}
          className="w-full flex items-center justify-between gap-2 text-left"
        >
          <span className="font-display font-bold text-[10px] uppercase tracking-wider text-[#646874]">
            Acesso Rápido
          </span>
          <ChevronDown
            className={`w-3.5 h-3.5 text-[#646874] transition-transform ${
              openSections.patientAccess ? 'rotate-180' : ''
            }`}
          />
        </button>

        {openSections.patientAccess && (
          <div className="space-y-3">
            <button
              type="button"
              data-testid="patient-hub-receipts-btn"
              onClick={onOpenPatientReceipts}
              className="w-full px-3.5 py-2.5 rounded-2xl bg-[#F7F7FA] hover:bg-[#EAFAD8]/70 text-left flex items-center justify-between gap-2 transition-colors"
            >
              <span className="inline-flex items-center gap-2.5 min-w-0">
                <FileText className="w-4 h-4 text-[#1E4610] shrink-0" />
                <span className="text-xs font-semibold text-[#141519]">Recibos (IF-04)</span>
              </span>
              <span className="text-[11px] font-semibold text-[#1E4610]">Ver</span>
            </button>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-[#4B4F5C] inline-flex items-center gap-1">
                  <ClipboardList className="w-3.5 h-3.5 text-[#5B3FD6]" />
                  <span>Atividades pendentes</span>
                </span>
                <span className="font-mono text-[10px] text-[#646874] tabular-nums">
                  {pendingTasks.length}
                </span>
              </div>

              {pendingTasks.length === 0 ? (
                <p className="text-[11px] text-[#646874]">
                  Tudo em dia com este especialista!
                </p>
              ) : (
                <div className="divide-y divide-[#F0F1F6]">
                  {pendingTasks.slice(0, 3).map((task) => (
                    <button
                      key={task.id}
                      type="button"
                      onClick={() => onOpenPatientTask?.(task.id)}
                      className="w-full py-2 text-left hover:text-[#5B3FD6] transition-colors flex items-center justify-between gap-2"
                    >
                      <span className="text-xs font-medium text-[#141519] truncate">
                        {task.title}
                      </span>
                      <span className="font-mono text-[10px] font-semibold text-[#5B3FD6] shrink-0">
                        +{task.xpReward} XP
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </section>
    </aside>
  );
});
