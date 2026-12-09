export type UserRole = 'paciente' | 'profissional';

export type MoodKey = 'feliz' | 'calmo' | 'ansioso' | 'cansado' | 'irritado' | 'triste';

export type TaskKind = 'checklist' | 'quiz' | 'breathing' | 'journal';
export type TaskStatus = 'pendente' | 'em_andamento' | 'concluida';
export type PastelTone = 'lime' | 'lavender' | 'peach' | 'sky' | 'rose';

export interface ChecklistItem {
  id: string;
  label: string;
  done: boolean;
}

export interface QuizQuestion {
  id: string;
  prompt: string;
  answer?: 'sim' | 'nao';
}

export type ActivityBlockType =
  | 'flippable_card'
  | 'free_expression'
  | 'emotional_slider'
  | 'quick_quiz'
  | 'breathing_guide'
  | 'checklist_step';

export type ExpressionModality =
  | 'text'
  | 'audio'
  | 'photo'
  | 'slider'
  | 'quiz'
  | 'card'
  | 'breathing';

export interface ActivityBlock {
  id: string;
  type: ActivityBlockType;
  title: string;
  prompt: string;
  buddyHint?: string;
  backTitle?: string;
  backGuidance?: string;
  minLabel?: string;
  maxLabel?: string;
  allowAudio?: boolean;
  allowPhoto?: boolean;
  allowText?: boolean;
  options?: string[];
  durationSeconds?: number;
}

export interface AudioCaptureData {
  durationSeconds: number;
  transcript: string;
  audioUrl?: string;
  waveformPeaks: number[];
}

export interface PhotoAttachmentData {
  name: string;
  dataUrl: string;
  caption?: string;
}

export interface ActivityBlockResponse {
  blockId: string;
  blockType: ActivityBlockType;
  blockTitle: string;
  modality: ExpressionModality;
  textValue?: string;
  sliderValue?: number;
  selectedChoices?: string[];
  cardFlipped?: boolean;
  audio?: AudioCaptureData;
  photo?: PhotoAttachmentData;
  answeredAtIso: string;
  answeredHour: number;
}

export interface ActivityInsightVaultItem {
  id: string;
  patientId: string;
  taskId: string;
  taskTitle: string;
  completedAtLabel: string;
  completedAtIso: string;
  interactionHour: number;
  headlineInsight: string;
  highlights: string[];
  preferredModality: ExpressionModality;
  xpEarned: number;
  responses: ActivityBlockResponse[];
}

export interface OfflineActivityQueueItem {
  id: string;
  taskId: string;
  taskTitle: string;
  patientId: string;
  queuedAtLabel: string;
  responses: ActivityBlockResponse[];
  syncStatus: 'pending' | 'synced';
}

export interface PatientTask {
  id: string;
  patientId?: string;
  numberLabel: string;
  title: string;
  subtitle: string;
  description: string;
  kind: TaskKind;
  tone: PastelTone;
  status: TaskStatus;
  dueLabel: string;
  xpReward: number;
  assignedById: string;
  assignedByName: string;
  checklist?: ChecklistItem[];
  quiz?: QuizQuestion[];
  journalPrompt?: string;
  journalResponse?: string;
  durationMinutes?: number;
  completedAt?: string;
  blocks?: ActivityBlock[];
  archived?: boolean;
  clinicalGoal?: string;
}

export interface MoodEntry {
  id: string;
  dateLabel: string;
  dayNumber: number;
  dayShort: string;
  mood: MoodKey;
  sleepHours: number;
  stressLevel: number; // 1 to 10
  note?: string;
}

export type CredentialVerificationStatus = 'verified' | 'under_review' | 'pending';

export type SessionCareModality = 'Online' | 'Presencial';

export interface ProfessionalProfile {
  id: string;
  name: string;
  role: 'Psicólogo(a)' | 'Psiquiatra';
  registryCode: string; // CRP or CRM
  specialty: string;
  approach: string;
  bio: string;
  avatarUrl: string;
  sessionPrice: number;
  nextAvailable: string;
  availableSlots: string[];
  credentialStatus: CredentialVerificationStatus;
  credentialVerifiedAt?: string;
  modalities?: SessionCareModality[];
  audiences?: string[];
  languages?: string[];
  focusTopics?: string[];
}

export interface PrivacyPermissions {
  shareMoodHistory: boolean;
  shareActivities: boolean;
  shareSharedDiaryEntries: boolean;
  shareAnamnesis: boolean;
  sosSafetyAlertOptIn: boolean;
}

export type PrivacyAuditScope =
  | 'mood'
  | 'activities'
  | 'diary'
  | 'anamnesis'
  | 'clinical_record';

export interface PrivacyAuditLogEntry {
  id: string;
  patientId: string;
  professionalId: string;
  professionalName: string;
  professionalRole: string;
  scopeAccessed: PrivacyAuditScope;
  actionSummary: string;
  dateTimeLabel: string;
}

export interface ProfessionalLink {
  professionalId: string;
  status: 'ativo' | 'solicitado' | 'revogado';
  linkedSince: string;
  selectedSlot?: string;
  permissions: PrivacyPermissions;
}

export interface PatientSummary {
  id: string;
  name: string;
  age: number;
  avatarUrl?: string;
  focusAreas: string[];
  streakDays: number;
  totalXp: number;
  sleepAvgLabel: string;
  stressLabel: 'Baixo' | 'Moderado' | 'Elevado';
  nextSessionLabel: string;
}

export interface ClinicalAlert {
  id: string;
  patientId: string;
  patientName: string;
  title: string;
  detail: string;
  timeAgo: string;
  tone: PastelTone;
  read: boolean;
}

export interface ClinicalNote {
  id: string;
  patientId: string;
  dateLabel: string;
  authorName: string;
  title: string;
  content: string;
  encrypted: boolean;
}

export type ClinicalDocumentCategory =
  | 'Laudo'
  | 'Encaminhamento'
  | 'Recibo'
  | 'Plano Terapêutico'
  | 'Atestado / Declaração'
  | 'Transferência de Cuidado';

export interface ClinicalDocument {
  id: string;
  patientId: string;
  title: string;
  category: ClinicalDocumentCategory;
  dateLabel: string;
  sizeLabel: string;
  contentSummary?: string;
  authorizedScopesIncluded?: string[];
  omittedScopesNotice?: string[];
  issuedByName?: string;
  issuedByRegistry?: string;
}

export interface ClinicalScaleEntry {
  id: string;
  patientId: string;
  scaleKey: 'gad_checkin' | 'mood_energy_checkin';
  scaleTitle: string;
  dateLabel: string;
  score: number;
  maxScore: number;
  severityLabel: 'Leve' | 'Moderado' | 'Elevado';
  source: 'profissional' | 'paciente';
  note?: string;
}

export interface ActivityQuickTemplate {
  id: string;
  label: string;
  shortTag: string;
  clinicalGoal: string;
  title: string;
  description: string;
  tone: PastelTone;
  xpReward: number;
  blocks: Array<Omit<ActivityBlock, 'id'>>;
}

export type PaymentStatus = 'pago' | 'pendente' | 'parcial' | 'atrasado';

export type AdministrativePaymentMethod =
  | 'pix_direto'
  | 'transferencia_ted'
  | 'cartao_externo'
  | 'dinheiro';

export type PaymentMethod =
  | AdministrativePaymentMethod
  | 'pix'
  | 'cartao_vista'
  | 'cartao_parcelado'
  | 'boleto';

export type RevenueCostCenter = 'online' | 'presencial' | 'pacotes' | 'avaliacoes';

export type ExpenseCategory =
  | 'aluguel_sala'
  | 'conselho_crp_crm'
  | 'supervisao_clinica'
  | 'impostos_contabilidade'
  | 'ferramentas';

export type TaxRegime = 'pf_carne_leao' | 'pj_simples_fator_r';

export type FiscalDocumentStatus = 'pendente_pagamento' | 'pronto_emitir' | 'emitido';

export type FiscalDocumentKind = 'nfse_pj' | 'recibo_receita_saude_pf';

export interface FinancialSessionRecord {
  id: string;
  patientId: string;
  patientName: string;
  dateLabel: string;
  timeLabel: string;
  modality: 'Videochamada' | 'Presencial';
  amount: number;
  paidAmount?: number;
  paidAtLabel?: string;
  status: PaymentStatus;
  receiptCode: string;
  paymentMethod?: PaymentMethod;
  installments?: number;
  gatewayFeeAmount?: number;
  netReceivedAmount?: number;
  costCenter?: RevenueCostCenter;
  serviceCategory?: 'sessao_individual' | 'pacote_mensal' | 'terapia_casal';
  fiscalStatus?: FiscalDocumentStatus;
  fiscalDocumentId?: string;
  isCorporateRetained?: boolean;
  sessionId?: string;
  originEvent?: 'sessao_concluida' | 'compra_pacote' | 'falta_consumida' | 'avaliacao';
}

export interface ScheduledSlot {
  id: string;
  sessionId?: string;
  patientId: string;
  patientName: string;
  avatarUrl?: string;
  time: string;
  modality: 'Videochamada Criptografada' | 'Consultório Presencial';
  focus: string;
  hasLiveRoom: boolean;
  status?: SessionStatus;
}

export interface ChatMessage {
  id: string;
  senderRole: UserRole;
  senderName: string;
  text: string;
  timestamp: string;
  attachedTaskId?: string;
}

export type TopWorkspace = 'paciente' | 'profissional' | 'atendimento' | 'chat';
export type PatientTab = 'trilha' | 'atividades' | 'carteira' | 'profissionais' | 'privacidade' | 'mensagens';
export type ProfessionalTab = 'dashboard' | 'prontuario' | 'financeiro' | 'mensagens';

export type AnamnesisQuestionType =
  | 'text'
  | 'scale'
  | 'boolean'
  | 'single_choice'
  | 'multi_choice';

export interface AnamnesisQuestion {
  id: string;
  prompt: string;
  helperText?: string;
  type: AnamnesisQuestionType;
  required?: boolean;
  options?: string[];
  minLabel?: string;
  maxLabel?: string;
}

export interface AnamnesisAnswer {
  questionId: string;
  questionPrompt: string;
  value: string | string[] | number | boolean;
}

export interface AnamnesisSubmission {
  id: string;
  patientId: string;
  kind: 'base' | 'custom';
  title: string;
  version: number;
  completedAtLabel: string;
  requestedById?: string;
  requestedByName?: string;
  requestId?: string;
  answers: AnamnesisAnswer[];
}

export interface AnamnesisRequest {
  id: string;
  patientId: string;
  professionalId: string;
  professionalName: string;
  professionalRole: string;
  title: string;
  subtitle: string;
  createdAtLabel: string;
  dueLabel: string;
  xpReward: number;
  status: 'pendente' | 'concluida';
  questions: AnamnesisQuestion[];
}

export interface AnamnesisTemplate {
  id: string;
  title: string;
  subtitle: string;
  questions: AnamnesisQuestion[];
}

export interface PatientNotification {
  id: string;
  title: string;
  message: string;
  timeLabel: string;
  read: boolean;
  kind: 'anamnesis_request' | 'session' | 'system';
  relatedRequestId?: string;
}

export type SessionStatus =
  | 'agendada'
  | 'confirmada'
  | 'em_andamento'
  | 'concluida'
  | 'falta';

export type SessionModality = 'online_video' | 'online_audio' | 'presencial';

export type FinancialGatePolicy = 'bloqueio_automatico' | 'alerta_liberacao_manual';

export type BillingMode = 'pacote' | 'avulsa';

export type WeekdayKey = 'seg' | 'ter' | 'qua' | 'qui' | 'sex' | 'sab';

export interface AvailabilityTimeWindow {
  enabled: boolean;
  start: string; // HH:MM
  end: string;   // HH:MM
}

export interface ProfessionalAvailabilityConfig {
  activeDays: WeekdayKey[];
  morningWindow: AvailabilityTimeWindow;
  afternoonWindow: AvailabilityTimeWindow;
  sessionDurationMinutes: number;
  bufferMinutes: number;
  officeHoursStart: string; // HH:MM
  officeHoursEnd: string;   // HH:MM
  quietHoursEnabled: boolean;
  simulateOutsideOfficeHours?: boolean;
}

export interface SessionRescheduleRequest {
  requestedDateLabel: string;
  requestedTimeLabel: string;
  requestedAtLabel: string;
  hoursNoticeAtRequest: number;
  requiresProfessionalApproval: boolean;
  status: 'aguardando_aceite' | 'aprovada' | 'recusada';
}

export interface SessionPolicyConfig {
  cancellationWindowHours: number;
  financialGatePolicy: FinancialGatePolicy;
  defaultContractedMinutes: number;
}

export interface PatientSessionAccount {
  patientId: string;
  patientName: string;
  billingMode: BillingMode;
  packageName?: string;
  packageTotalCredits: number;
  packageRemainingCredits: number;
  minuteBankDelta: number; // positive = overtime delivered, negative = patient credit remaining
  sessionPrice: number;
  clinicalWeight: 'Baixo' | 'Moderado' | 'Alto';
  nextRenewalDateLabel?: string;
}

export interface SessionProofRecord {
  channelLogId?: string;
  startedAtLabel?: string;
  endedAtLabel?: string;
  patientCheckoutConfirmed: boolean;
  patientCheckoutAtLabel?: string;
  patientSignatureSummary?: string;
}

export interface ClinicalSessionRecord {
  id: string;
  slotId?: string;
  patientId: string;
  patientName: string;
  patientAvatarUrl?: string;
  professionalId: string;
  professionalName: string;
  dateLabel: string;
  timeLabel: string;
  hoursUntilSession: number;
  modality: SessionModality;
  focus: string;
  status: SessionStatus;
  contractedMinutes: number;
  actualDurationMinutes?: number;
  minuteDeltaApplied?: number;
  compensateMinuteBank: boolean;
  slotLocked: boolean;
  gateOverrideReason?: string;
  billingProcessed: boolean;
  timelineEntryCreated: boolean;
  professionalPrivateNotes: string;
  patientSessionNotes: string;
  sharedNotebookHighlights?: string;
  archivedTaskTitles?: string[];
  pendingReschedule?: SessionRescheduleRequest;
  rescheduledFromLabel?: string;
  proof: SessionProofRecord;
}

export interface ClinicalTimelineEntry {
  id: string;
  sessionId: string;
  patientId: string;
  dateLabel: string;
  timeLabel: string;
  modality: SessionModality;
  outcome: 'concluida' | 'falta';
  contractedMinutes: number;
  actualDurationMinutes: number;
  minuteDelta: number;
  professionalPrivateNotes: string;
  patientNotes: string;
  openActivitiesSummary: string[];
  billingSummary: string;
  proofSummary: string;
  patientCheckoutConfirmed: boolean;
}

export interface TaxProfileConfig {
  regime: TaxRegime;
  customPjRatePct: number; // e.g. 6.0 for Simples Nacional Anexo III (Fator R)
  useProgressivePfTable: boolean;
  customPfRatePct: number;
  cnpjOrCpf: string;
  municipalCode: string;
  registryCode: string;
  autoEmitOnPayment: boolean;
  pfToCnpjAlertThreshold: number; // monthly BRL threshold where PJ becomes cheaper than PF
  applyDefaultTaxReserve?: boolean;
  requirePatientCpfForReceipt?: boolean;
  monthlyRevenueGoal?: number;
}

export interface ClinicExpenseRecord {
  id: string;
  title: string;
  category: ExpenseCategory;
  amount: number;
  dateLabel: string;
  recurring: boolean;
}

export interface FiscalDocumentRecord {
  id: string;
  financialRecordId: string;
  sessionId?: string;
  patientId: string;
  patientName: string;
  patientCpf: string;
  professionalName: string;
  professionalRegistry: string;
  professionalTaxId: string;
  kind: FiscalDocumentKind;
  numberCode: string;
  verificationCode: string;
  issuedAtLabel: string;
  competencyMonth: string;
  grossAmount: number;
  taxRatePct: number;
  estimatedTaxAmount: number;
  withheldAmount: number;
  deductibleIrpf: boolean;
  serviceDescription: string;
  receitaSaudeReady: boolean;
  attendanceDurationMinutes?: number;
  attendanceLogId?: string;
}

export type ChatConsumptionTier = 'baixo' | 'moderado' | 'alto';

export type SmartChatCardKind =
  | 'therapeutic_activity'
  | 'scheduling_invite'
  | 'consent_term'
  | 'package_upgrade';

export interface SmartChatInteractiveCard {
  kind: SmartChatCardKind;
  title: string;
  subtitle: string;
  status: 'pendente' | 'concluida' | 'aceito' | 'confirmado' | 'enviado';
  actionLabel?: string;
  metaLabel?: string;
  completedAtLabel?: string;
}

export interface SmartChatAttachment {
  name: string;
  sizeLabel: string;
  kind: 'pdf' | 'imagem' | 'documento';
  dataUrl?: string;
}

export interface SmartChatSharedDiaryRef {
  noteId: string;
  title: string;
  excerpt: string;
  moodLabel?: string;
}

export interface SmartChatMessage {
  id: string;
  threadId: string;
  senderRole: UserRole | 'sistema';
  senderName: string;
  text: string;
  timestamp: string;
  isAutoReply?: boolean;
  deliveryStatus?: 'enviada' | 'entregue' | 'lida';
  audio?: AudioCaptureData;
  card?: SmartChatInteractiveCard;
  attachment?: SmartChatAttachment;
  sharedDiaryNote?: SmartChatSharedDiaryRef;
  savedToSessionNotebook?: boolean;
  convertedToTaskId?: string;
  estimatedReadReplyMinutes?: number;
}

export interface NextSessionNotebookItem {
  id: string;
  threadId: string;
  sourceMessageId?: string;
  patientName: string;
  excerpt: string;
  savedAtLabel: string;
}

export interface SmartChatQuickReplyTemplate {
  id: string;
  title: string;
  body: string;
}

export interface SmartChatThread {
  id: string;
  patientId: string;
  patientName: string;
  patientAvatarUrl: string;
  professionalId?: string;
  professionalName: string;
  professionalSpecialty?: string;
  professionalRegistry: string;
  professionalAvatarUrl: string;
  packageStatusLabel: string;
  sessionPrice: number;
  standardSessionMinutes: number;
  monthlyConsumedMinutes: number;
  responseHoursNotice: string;
  unreadByProfessional: number;
  isQuietHoursNow?: boolean;
  messages: SmartChatMessage[];
}

export type DiaryTimeBucket = 'hoje' | 'ultimos_7_dias' | 'anteriores';

export interface ConfidentialDiaryNote {
  id: string;
  patientId: string;
  content: string;
  mood?: MoodKey;
  audio?: AudioCaptureData;
  photo?: PhotoAttachmentData;
  createdAtIso: string;
  updatedAtLabel: string;
  timeBucket: DiaryTimeBucket;
  sharedWithProfessionalIds: string[];
  convertedToTaskIds?: string[];
}

export interface TrustedEmergencyContact {
  id: string;
  name: string;
  relation: string;
  phoneLabel: string;
}

export interface SosSupportSignal {
  id: string;
  patientId: string;
  patientName: string;
  professionalId: string;
  professionalName: string;
  createdAtLabel: string;
  quietHoursActive: boolean;
  status: 'enviado' | 'visto';
  noteSummary?: string;
}

export type ContactRequestStatus = 'aguardando_aceite' | 'aceito' | 'recusado' | 'cancelado';

export interface EthicalContactRequest {
  id: string;
  patientId: string;
  patientName: string;
  patientBasicContact: string;
  professionalId: string;
  professionalName: string;
  optionalInitialMessage?: string;
  status: ContactRequestStatus;
  createdAtLabel: string;
  reservesSlot: false;
  createsAutoLink: false;
  sharesAnamnesisOrDiary: false;
}

export type BilateralInviteDirection =
  | 'profissional_para_paciente'
  | 'paciente_para_profissional';

export type BilateralInviteStatus = 'aguardando_aceite' | 'aceito' | 'recusado';

export interface BilateralInviteRecord {
  id: string;
  code: string;
  inviteUrl: string;
  direction: BilateralInviteDirection;
  senderId: string;
  senderName: string;
  senderRoleLabel: string;
  senderRegistryCode?: string;
  targetName?: string;
  targetContact?: string;
  status: BilateralInviteStatus;
  createdAtLabel: string;
  acceptedAtLabel?: string;
}
