import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import {
  Building2,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  CreditCard,
  FileText,
  Lock,
  MessageCircle,
  PhoneCall,
  Plus,
  Search,
  ShieldCheck,
  Video,
} from 'lucide-react';
import type {
  ActivityInsightVaultItem,
  ClinicalDocument,
  ClinicalNote,
  ClinicalScaleEntry,
  ClinicalSessionRecord,
  ConfidentialDiaryNote,
  FinancialSessionRecord,
  FiscalDocumentRecord,
  PatientSessionAccount,
  PatientSummary,
  PatientTask,
} from '@/src/entities';
import {
  computePackageUsagePulse,
  computeWeeklyPlanRhythm,
  formatSignedMinutes,
  getSessionModalityLabel,
  getSessionStatusLabel,
  type VisibleClinicalSnapshot,
} from '@/packages/core/src/index';
import { formatCurrencyBRL } from '@/packages/utils/src/index';
import type { ClinicalViewMode } from '@/src/app/NavigationContext';
import { BilateralInviteCard } from '@/src/features/scheduling';
import { ClinicalTimelineSection } from '@/src/features/session-engine/components/ClinicalTimelineSection';
import { usePatientTimeline } from '@/src/features/session-engine/hooks/usePatientTimeline';
import { Avatar, ChunkLoadingFallback, ProgressRing } from '@/src/shared/ui';
import { ClinicalBehavioralSection } from './ClinicalBehavioralSection';
import { ClinicalEvolutionSection } from './ClinicalEvolutionSection';
import { ClinicalAnamnesisDocsPanel } from './ClinicalAnamnesisDocsPanel';
import { ClinicalScalesAndPlanSection } from './ClinicalScalesAndPlanSection';

const ClinicalEngagementPanel = lazy(() =>
  import('@/src/features/therapeutic-activities/components/ClinicalEngagementPanel').then((m) => ({
    default: m.ClinicalEngagementPanel,
  })),
);

type PatientRecordTab = 'prontuario' | 'cadastro_lgpd' | 'sessoes' | 'financeiro';

export const ClinicalRecordView = React.memo(function ClinicalRecordView({
  viewMode,
  onOpenPatientDetail,
  onBackToPatientsGrid,
  rosterPatients,
  selectedPatientId,
  patient,
  tasks,
  notes,
  documents,
  clinicalScales = [],
  vaultItems,
  clinicalData,
  sessions,
  accounts,
  financials,
  fiscalDocuments,
  sharedDiaryNotes = [],
  diaryRestricted = false,
  onConvertDiaryNoteToTask,
  onSaveNote,
  onOpenPrescribe,
  onOpenAnamnesisBuilder,
  onDispatchScale,
  onRecordScale,
  onGenerateClinicalDocument,
  onOpenLiveRoom,
  onOpenSessionById,
  onOpenPatientChat,
  onRecordViewed,
  onNotify,
}: {
  viewMode: ClinicalViewMode;
  onOpenPatientDetail: (id: string) => void;
  onBackToPatientsGrid: () => void;
  rosterPatients: PatientSummary[];
  selectedPatientId: string;
  patient: PatientSummary;
  tasks: PatientTask[];
  notes: ClinicalNote[];
  documents: ClinicalDocument[];
  clinicalScales?: ClinicalScaleEntry[];
  vaultItems: ActivityInsightVaultItem[];
  clinicalData: VisibleClinicalSnapshot;
  sessions: ClinicalSessionRecord[];
  accounts: PatientSessionAccount[];
  financials: FinancialSessionRecord[];
  fiscalDocuments: FiscalDocumentRecord[];
  sharedDiaryNotes?: ConfidentialDiaryNote[];
  diaryRestricted?: boolean;
  onConvertDiaryNoteToTask?: (noteId: string) => void;
  onSaveNote: (title: string, content: string) => void;
  onOpenPrescribe: () => void;
  onOpenAnamnesisBuilder: () => void;
  onDispatchScale?: (scaleKey: 'gad_checkin' | 'mood_energy_checkin') => void;
  onRecordScale?: (payload: {
    scaleKey: 'gad_checkin' | 'mood_energy_checkin';
    score: number;
    note?: string;
  }) => void;
  onGenerateClinicalDocument?: (kind: 'declaracao' | 'transferencia') => ClinicalDocument | null;
  onOpenLiveRoom: () => void;
  onOpenSessionById: (sessionId: string) => void;
  onOpenPatientChat: (patientId: string) => void;
  onRecordViewed?: (patientId: string) => void;
  onNotify?: (msg: string) => void;
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<PatientRecordTab>('prontuario');

  const timeline = usePatientTimeline(patient.id, 3);
  const onRecordViewedRef = useRef(onRecordViewed);
  onRecordViewedRef.current = onRecordViewed;

  useEffect(() => {
    if (viewMode === 'detail') {
      onRecordViewedRef.current?.(patient.id);
    }
  }, [patient.id, viewMode]);

  useEffect(() => {
    setActiveTab('prontuario');
  }, [selectedPatientId]);

  const filteredRoster = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return rosterPatients;
    return rosterPatients.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.focusAreas.some((f) => f.toLowerCase().includes(q)),
    );
  }, [rosterPatients, searchQuery]);

  const patientAccount = useMemo(
    () => accounts.find((a) => a.patientId === patient.id),
    [accounts, patient.id],
  );

  const patientSessions = useMemo(
    () => sessions.filter((s) => s.patientId === patient.id),
    [sessions, patient.id],
  );

  const patientFinancials = useMemo(
    () => financials.filter((f) => f.patientId === patient.id || f.patientName === patient.name),
    [financials, patient.id, patient.name],
  );

  const patientReceipts = useMemo(
    () =>
      fiscalDocuments.filter(
        (d) => d.patientId === patient.id || d.patientName === patient.name,
      ),
    [fiscalDocuments, patient.id, patient.name],
  );

  const packagePulse = useMemo(() => {
    const completedCount = patientSessions.filter((s) => s.status === 'concluida').length;
    return computePackageUsagePulse({
      account: patientAccount,
      completedSessionsCount: completedCount,
    });
  }, [patientAccount, patientSessions]);

  const weeklyRhythm = useMemo(
    () =>
      computeWeeklyPlanRhythm({
        tasks,
        streakDays: patient.streakDays,
      }),
    [tasks, patient.streakDays],
  );

  // =========================================================================
  // LEVEL 1: Carteira de Pacientes em Grid Limpo (Zero Card-Inside-Card)
  // =========================================================================
  if (viewMode === 'grid') {
    return (
      <div data-testid="patients-roster-grid-view" className="space-y-6">
        <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-medium text-[#646874]">
              Carteira Clínica · Nível 1 (Visão Geral)
            </p>
            <h1 className="font-display font-extrabold text-2xl sm:text-3xl tracking-tight text-[#141519]">
              Meus Pacientes
            </h1>
            <p className="text-sm text-[#646874]">
              Selecione um paciente para abrir a Ficha 360° com Prontuário, LGPD, Sessões e Financeiro.
            </p>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-[#646874] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar paciente ou foco..."
              aria-label="Buscar paciente na carteira"
              className="w-full pl-9 pr-3.5 py-2.5 rounded-full bg-white border border-[#E6E8EF] text-xs text-[#141519] placeholder:text-[#646874] focus:outline-none focus:border-[#141519]"
            />
          </div>
        </header>

        <section
          aria-label="Grade de pacientes ativos"
          className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5"
        >
          {filteredRoster.map((p) => {
            const acc = accounts.find((a) => a.patientId === p.id);
            const nextSession =
              sessions.find((s) => s.patientId === p.id && s.status !== 'concluida' && s.status !== 'falta') ??
              sessions.find((s) => s.patientId === p.id);
            const hasOverdue = financials.some(
              (f) =>
                (f.patientId === p.id || f.patientName === p.name) &&
                f.status === 'pendente',
            );
            const ModIcon =
              nextSession?.modality === 'presencial'
                ? Building2
                : nextSession?.modality === 'online_audio'
                  ? PhoneCall
                  : Video;

            return (
              <article
                key={p.id}
                data-testid={`patient-grid-card-${p.id}`}
                className="bg-white rounded-3xl border border-[#E6E8EF] hover:border-[#141519] transition-colors p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar src={p.avatarUrl} name={p.name} sizeClass="w-12 h-12 shrink-0" />
                      <div className="min-w-0">
                        <h2 className="font-display font-bold text-base text-[#141519] truncate">
                          {p.name}
                        </h2>
                        <p className="text-xs text-[#646874]">
                          {p.age} anos · Vínculo ativo
                        </p>
                      </div>
                    </div>
                    <span
                      className={`text-[11px] font-semibold px-2.5 py-1 rounded-full shrink-0 ${
                        hasOverdue
                          ? 'bg-[#FFF2E2] text-[#9A3412]'
                          : 'bg-[#EAFAD8] text-[#1E4610]'
                      }`}
                    >
                      {hasOverdue ? 'Pendência' : 'Regular'}
                    </span>
                  </div>

                  {/* Key metrics inside borderless soft block */}
                  <div className="rounded-2xl bg-[#F7F7FA] p-3.5 divide-y divide-[#ECEDF3] text-xs">
                    <div className="pb-2 flex items-center justify-between gap-2">
                      <span className="text-[#646874]">Modalidade</span>
                      <span className="font-semibold text-[#141519] inline-flex items-center gap-1">
                        <ModIcon className="w-3.5 h-3.5 text-[#5B3FD6]" />
                        <span>
                          {nextSession
                            ? getSessionModalityLabel(nextSession.modality)
                            : 'Online · Vídeo'}
                        </span>
                      </span>
                    </div>

                    <div className="py-2 flex items-center justify-between gap-2">
                      <span className="text-[#646874]">Saldo / Acordo</span>
                      <span className="font-mono font-semibold text-[#141519] tabular-nums">
                        {acc?.billingMode === 'pacote'
                          ? `${acc.packageRemainingCredits}/${acc.packageTotalCredits} sessões`
                          : `Avulsa · ${formatCurrencyBRL(acc?.sessionPrice ?? 240)}`}
                      </span>
                    </div>

                    <div className="pt-2 flex items-center justify-between gap-2">
                      <span className="text-[#646874]">Banco de Minutos</span>
                      <span className="font-mono font-semibold text-[#141519] tabular-nums">
                        {formatSignedMinutes(acc?.minuteBankDelta ?? 0)}
                      </span>
                    </div>
                  </div>

                  <p className="text-xs text-[#646874] line-clamp-1">
                    <strong className="text-[#141519]">Focos:</strong> {p.focusAreas.join(' · ')}
                  </p>
                </div>

                <div className="pt-3 border-t border-[#F0F1F6] flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenPatientChat(p.id)}
                    className="px-3 py-2 rounded-full bg-[#F7F7FA] hover:bg-[#ECEEF4] text-xs font-medium text-[#141519] inline-flex items-center gap-1.5 transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>Chat</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenPatientDetail(p.id)}
                    data-testid={`open-patient-detail-${p.id}`}
                    className="px-4 py-2 rounded-full bg-[#141519] text-white text-xs font-semibold hover:bg-[#2a2c34] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <span>Abrir Ficha 360°</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </section>

        <BilateralInviteCard
          viewerRole="profissional"
          onNotify={onNotify}
          testIdPrefix="pro-record-invite"
        />
      </div>
    );
  }

  // =========================================================================
  // LEVEL 2: Ficha 360° do Paciente com ← Todos os Pacientes e Abas Internas
  // =========================================================================
  const TABS: Array<{ id: PatientRecordTab; label: string }> = [
    { id: 'prontuario', label: 'Prontuário & Linha do Tempo' },
    { id: 'cadastro_lgpd', label: 'Cadastro & LGPD' },
    { id: 'sessoes', label: `Sessões (${patientSessions.length})` },
    { id: 'financeiro', label: 'Financeiro & Recibos' },
  ];

  return (
    <div data-testid="patient-detail-360-view" className="space-y-6">
      {/* Back to All Patients */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackToPatientsGrid}
          data-testid="back-to-patients-btn"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white border border-[#E6E8EF] hover:border-[#141519] text-xs font-semibold text-[#141519] transition-colors whitespace-nowrap"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span>Todos os Pacientes</span>
        </button>

        <span className="text-xs text-[#646874]">
          Ficha 360° · Sigilo clínico protegido por LGPD
        </span>
      </div>

      {/* Patient 360° Single-Surface Header */}
      <div className="bg-white rounded-3xl border border-[#E6E8EF] p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Avatar src={patient.avatarUrl} name={patient.name} sizeClass="w-14 h-14 shrink-0" />
            <div>
              <p className="text-xs text-[#646874]">
                Prontuário Comportamental · Vínculo Autorizado ·{' '}
                <span data-testid="clinical-sos-status">
                  {clinicalData.sosSafetyAlertOptIn
                    ? 'Sinalização SOS autorizada'
                    : 'Sinalização SOS desativada'}
                </span>
              </p>
              <h1 className="text-xl sm:text-2xl font-display font-bold text-[#141519]">
                {patient.name} ({patient.age} anos)
              </h1>
              <p className="text-xs text-[#646874] mt-0.5">
                Focos: {patient.focusAreas.join(' · ')}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap xl:flex-nowrap items-center justify-end gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenAnamnesisBuilder}
              className="px-3 py-2 rounded-full bg-[#F7F7FA] hover:bg-[#ECEEF4] text-[#141519] text-xs font-medium transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <ClipboardList className="w-3.5 h-3.5 text-[#5B3FD6]" />
              <span>Anamnese</span>
            </button>
            <button
              type="button"
              onClick={onOpenPrescribe}
              className="px-3 py-2 rounded-full bg-[#F7F7FA] hover:bg-[#ECEEF4] text-[#141519] text-xs font-medium transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Atividade</span>
            </button>
            <button
              type="button"
              onClick={onOpenLiveRoom}
              data-testid="patient-360-primary-cta"
              className="px-4 py-2.5 rounded-full bg-[#141519] text-white text-xs font-semibold hover:bg-[#2a2c34] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Video className="w-3.5 h-3.5 text-[#D6F9A7]" />
              <span>Abrir Sessão</span>
            </button>
          </div>
        </div>

        {/* Live Context Bar: Circular Package Pulse + Weekly Plan Rhythm (Single-Surface Borderless) */}
        <div className="rounded-2xl bg-[#F7F7FA] px-4 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div
            data-testid="patient-360-package-ring"
            className="flex items-center gap-3 min-w-0"
          >
            <ProgressRing
              percentage={packagePulse.usagePct}
              size={44}
              strokeWidth={4.5}
              trackColor="#E6E8EF"
              progressColor={packagePulse.isPackage ? '#5B3FD6' : '#141519'}
            />
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-[#646874]">Uso do Pacote</p>
              <p className="text-xs font-display font-bold text-[#141519] tabular-nums">
                {packagePulse.compactLabel}
                <span className="font-sans font-normal text-[#646874] ml-1.5">
                  · {packagePulse.subtitleLabel}
                </span>
              </p>
            </div>
          </div>

          <div
            data-testid="patient-360-weekly-rhythm"
            className="flex flex-col sm:flex-row sm:items-center gap-2.5"
          >
            <span className="text-[11px] font-medium text-[#646874] whitespace-nowrap">
              {weeklyRhythm.summaryLabel}
            </span>
            <div className="flex items-center gap-1.5">
              {weeklyRhythm.days.map((d) => (
                <span
                  key={d.dayShort}
                  title={
                    d.state === 'completed'
                      ? `${d.dayShort}: atividade concluída`
                      : d.state === 'today'
                        ? `${d.dayShort}: Hoje`
                        : `${d.dayShort}: planejado`
                  }
                  className={`px-2 py-1 rounded-full text-[10px] font-semibold tabular-nums transition-colors ${
                    d.state === 'completed'
                      ? 'bg-[#D6F9A7] text-[#1E4610]'
                      : d.state === 'today'
                        ? 'bg-[#141519] text-[#D6F9A7]'
                        : 'bg-white text-[#646874]'
                  }`}
                >
                  {d.dayShort}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Clean Internal 360° Tabs */}
        <div
          role="tablist"
          aria-label="Seções da ficha do paciente"
          className="pt-4 border-t border-[#F0F1F6] flex flex-wrap items-center gap-2"
        >
          {TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                data-testid={`patient-360-tab-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#141519] text-white'
                    : 'bg-[#F7F7FA] text-[#646874] hover:text-[#141519] hover:bg-[#ECEEF4]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: Prontuário & Linha do Tempo */}
      {activeTab === 'prontuario' && (
        <div className="space-y-6">
          <ClinicalBehavioralSection
            patient={patient}
            tasks={tasks}
            clinicalData={clinicalData}
          />

          <ClinicalScalesAndPlanSection
            patient={patient}
            tasks={tasks}
            scales={clinicalScales}
            anamnesisRestricted={clinicalData.anamnesisRestricted}
            onDispatchScale={(scaleKey) => onDispatchScale?.(scaleKey)}
            onRecordScale={(payload) => onRecordScale?.(payload)}
            onOpenPrescribe={onOpenPrescribe}
          />

          <ClinicalTimelineSection
            patientName={patient.name}
            entries={timeline.visibleEntries}
            totalCount={timeline.totalCount}
            hasMore={timeline.hasMore}
            remainingCount={timeline.remainingCount}
            onLoadMore={timeline.loadMore}
            account={timeline.account}
            clinicalScales={clinicalScales}
            tasks={tasks}
            sharedDiaryNotes={sharedDiaryNotes}
            diaryRestricted={diaryRestricted}
            onConvertDiaryNoteToTask={onConvertDiaryNoteToTask}
          />

          <Suspense
            fallback={<ChunkLoadingFallback label="Carregando engajamento clínico..." compact />}
          >
            <ClinicalEngagementPanel
              patientId={patient.id}
              patientName={patient.name}
              vaultItems={vaultItems}
              restricted={clinicalData.activitiesRestricted}
            />
          </Suspense>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
            <ClinicalEvolutionSection notes={notes} onSaveNote={onSaveNote} fullWidth />
          </div>
        </div>
      )}

      {/* TAB 2: Cadastro & LGPD */}
      {activeTab === 'cadastro_lgpd' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-5 bg-white rounded-3xl border border-[#E6E8EF] p-6 space-y-5">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-2xl bg-[#EFECFF] text-[#5B3FD6] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-display font-bold text-base text-[#141519]">
                  Escopos de Consentimento LGPD
                </h2>
                <p className="text-xs text-[#646874]">
                  Permissões concedidas por {patient.name} para este vínculo
                </p>
              </div>
            </div>

            <div className="divide-y divide-[#F0F1F6] text-xs">
              {[
                {
                  label: 'Histórico de humor e check-ins',
                  enabled: !clinicalData.moodRestricted,
                },
                {
                  label: 'Respostas de atividades gamificadas',
                  enabled: !clinicalData.activitiesRestricted,
                },
                {
                  label: 'Anamnese clínica e questionários',
                  enabled: !clinicalData.anamnesisRestricted,
                },
                {
                  label: 'Notas compartilhadas do Diário (IF-06)',
                  enabled: !diaryRestricted,
                },
                {
                  label: 'Sinalização ética de crise (SOS)',
                  enabled: clinicalData.sosSafetyAlertOptIn,
                },
              ].map((scope) => (
                <div
                  key={scope.label}
                  className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                >
                  <span className="text-[#141519] font-medium">{scope.label}</span>
                  <span
                    className={`inline-flex items-center gap-1 font-semibold whitespace-nowrap ${
                      scope.enabled ? 'text-[#1E4610]' : 'text-[#646874]'
                    }`}
                  >
                    {scope.enabled ? (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    ) : (
                      <Lock className="w-3.5 h-3.5" />
                    )}
                    <span>{scope.enabled ? 'Autorizado' : 'Privado'}</span>
                  </span>
                </div>
              ))}
            </div>

            <div className="rounded-2xl bg-[#F7F7FA] p-4 space-y-1.5 text-xs">
              <p className="font-display font-bold text-[#141519]">Dados Cadastrais Clínicos</p>
              <p className="text-[#646874]">
                Paciente: <strong className="text-[#141519]">{patient.name}</strong> ({patient.age}{' '}
                anos)
              </p>
              <p className="text-[#646874]">
                Focos terapêuticos:{' '}
                <strong className="text-[#141519]">{patient.focusAreas.join(' · ')}</strong>
              </p>
            </div>
          </section>

          <ClinicalAnamnesisDocsPanel
            patient={patient}
            documents={documents}
            anamnesisRestricted={clinicalData.anamnesisRestricted}
            onOpenAnamnesisBuilder={onOpenAnamnesisBuilder}
            onGenerateClinicalDocument={onGenerateClinicalDocument}
            colSpanClass="lg:col-span-7"
          />
        </div>
      )}

      {/* TAB 3: Sessões do Paciente */}
      {activeTab === 'sessoes' && (
        <section className="bg-white rounded-3xl border border-[#E6E8EF] overflow-hidden">
          <div className="px-6 py-4 border-b border-[#F0F1F6] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-[#141519]" />
              <h2 className="font-display font-bold text-base text-[#141519]">
                Histórico e Próximas Sessões de {patient.name}
              </h2>
            </div>
            {patientAccount && (
              <span className="font-mono text-xs text-[#646874] tabular-nums">
                Banco de Minutos: {formatSignedMinutes(patientAccount.minuteBankDelta)}
              </span>
            )}
          </div>

          <div className="divide-y divide-[#F0F1F6]">
            {patientSessions.length === 0 ? (
              <p className="p-6 text-xs text-[#646874]">
                Nenhuma sessão registrada para este paciente ainda.
              </p>
            ) : (
              patientSessions.map((sess) => (
                <div
                  key={sess.id}
                  className="px-6 py-4 hover:bg-[#F7F7FA] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono font-bold text-[#141519] tabular-nums">
                        {sess.dateLabel} · {sess.timeLabel}
                      </span>
                      <span className="text-[#D4D7E2]">·</span>
                      <span className="font-medium text-[#5B3FD6]">
                        {getSessionModalityLabel(sess.modality)}
                      </span>
                      <span className="text-[#D4D7E2]">·</span>
                      <span className="font-semibold text-[#141519]">
                        {getSessionStatusLabel(sess.status)}
                      </span>
                    </div>
                    <p className="text-xs text-[#646874] truncate">{sess.focus}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenSessionById(sess.id)}
                    className="px-4 py-2 rounded-full bg-[#141519] text-white text-xs font-semibold hover:bg-[#2a2c34] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap self-start sm:self-center shrink-0"
                  >
                    <span>Abrir Sala</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </section>
      )}

      {/* TAB 4: Financeiro & Recibos */}
      {activeTab === 'financeiro' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-7 bg-white rounded-3xl border border-[#E6E8EF] overflow-hidden">
            <div className="px-6 py-4 border-b border-[#F0F1F6] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-[#141519]" />
                <h2 className="font-display font-bold text-base text-[#141519]">
                  Lançamentos &amp; Pacote
                </h2>
              </div>
              {patientAccount && (
                <span className="text-xs font-mono font-semibold text-[#141519] tabular-nums">
                  {patientAccount.billingMode === 'pacote'
                    ? `${patientAccount.packageRemainingCredits}/${patientAccount.packageTotalCredits} créditos`
                    : formatCurrencyBRL(patientAccount.sessionPrice)}
                </span>
              )}
            </div>

            <div className="divide-y divide-[#F0F1F6]">
              {patientFinancials.length === 0 ? (
                <p className="p-6 text-xs text-[#646874]">
                  Nenhum lançamento financeiro registrado para este paciente.
                </p>
              ) : (
                patientFinancials.map((rec) => (
                  <div
                    key={rec.id}
                    className="px-6 py-3.5 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-[#141519] truncate">
                        {rec.modality} · {rec.receiptCode}
                      </p>
                      <p className="text-[#646874]">
                        {rec.dateLabel} · {rec.paymentMethod}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-mono font-bold text-[#141519] tabular-nums">
                        {formatCurrencyBRL(rec.amount)}
                      </p>
                      <p
                        className={`text-[11px] font-semibold ${
                          rec.status === 'pago' ? 'text-[#1E4610]' : 'text-[#9A3412]'
                        }`}
                      >
                        {rec.status === 'pago' ? 'Pago' : 'Pendente'}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>

          <section className="lg:col-span-5 bg-white rounded-3xl border border-[#E6E8EF] overflow-hidden">
            <div className="px-6 py-4 border-b border-[#F0F1F6] flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#141519]" />
              <h2 className="font-display font-bold text-base text-[#141519]">
                Recibos &amp; Documentos Fiscais
              </h2>
            </div>

            <div className="divide-y divide-[#F0F1F6]">
              {patientReceipts.length === 0 ? (
                <p className="p-6 text-xs text-[#646874]">
                  Nenhum recibo emitido ainda para {patient.name}.
                </p>
              ) : (
                patientReceipts.map((doc) => (
                  <div
                    key={doc.id}
                    className="px-6 py-3.5 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-[#141519] truncate">{doc.numberCode}</p>
                      <p className="text-[#646874]">
                        {doc.issuedAtLabel} · {doc.kind === 'nfse_pj' ? 'NFS-e PJ' : 'Receita Saúde PF'}
                      </p>
                    </div>
                    <span className="font-mono font-bold text-[#141519] tabular-nums shrink-0">
                      {formatCurrencyBRL(doc.grossAmount)}
                    </span>
                  </div>
                ))
              )}
            </div>

            <div className="px-6 py-4 bg-[#F7F7FA] border-t border-[#F0F1F6] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#646874]">
              <span>
                <strong className="text-[#141519]">Separação IF-04:</strong> Recibos fiscais ficam isolados de declarações e resumos clínicos.
              </span>
              <button
                type="button"
                onClick={() => setActiveTab('cadastro_lgpd')}
                className="font-semibold text-[#5B3FD6] hover:underline whitespace-nowrap"
              >
                Documentos Clínicos &amp; Alta →
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
});
