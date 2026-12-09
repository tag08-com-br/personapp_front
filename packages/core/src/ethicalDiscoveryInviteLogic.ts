import type {
  BilateralInviteDirection,
  BilateralInviteRecord,
  EthicalContactRequest,
  PrivacyPermissions,
  ProfessionalLink,
  ProfessionalProfile,
  SessionCareModality,
  UserRole,
} from './types';

export interface EthicalDiscoveryCriteria {
  query: string;
  roleFilter: 'todos' | 'Psicólogo(a)' | 'Psiquiatra';
  modalityFilter: 'todas' | SessionCareModality;
  maxPriceFilter: 'todos' | 'ate_250' | 'ate_400';
  topicFilter: string;
}

export const DEFAULT_ETHICAL_DISCOVERY_CRITERIA: EthicalDiscoveryCriteria = {
  query: '',
  roleFilter: 'todos',
  modalityFilter: 'todas',
  maxPriceFilter: 'todos',
  topicFilter: 'todos',
};

export const DISCOVERY_TOPIC_OPTIONS: readonly string[] = [
  'todos',
  'Ansiedade',
  'TCC',
  'Sono',
  'TDAH',
  'Burnout',
  'ACT',
];

export const PATIENT_DIRECTORY_PRIVACY_GUARANTEE =
  'Privacidade absoluta de diretório: seu perfil de paciente nunca aparece em buscas públicas, vitrines ou listagens abertas. Vínculos só existem mediante convite ou aceite explícito.';

export const CONTACT_REQUEST_PRIVACY_GUARANTEE =
  'Este pedido de contato não reserva horário, não cria vínculo automático e não envia respostas da anamnese ou notas do diário — transmite apenas nome, contato básico e mensagem opcional até o aceite explícito do profissional.';

export interface SelfDeclaredProfessionalDetails {
  approach: string;
  audiences: string[];
  languages: string[];
  modalities: SessionCareModality[];
  focusTopics: string[];
}

export function resolveSelfDeclaredAttributes(
  pro: ProfessionalProfile,
): SelfDeclaredProfessionalDetails {
  const modalities: SessionCareModality[] =
    pro.modalities && pro.modalities.length > 0 ? pro.modalities : ['Online'];
  const audiences =
    pro.audiences && pro.audiences.length > 0 ? pro.audiences : ['Adultos'];
  const languages =
    pro.languages && pro.languages.length > 0 ? pro.languages : ['Português'];
  const focusTopics =
    pro.focusTopics && pro.focusTopics.length > 0
      ? pro.focusTopics
      : pro.specialty
          .split(/[,e]/)
          .map((item) => item.trim())
          .filter(Boolean);

  return {
    approach: pro.approach,
    audiences,
    languages,
    modalities,
    focusTopics,
  };
}

export function filterProfessionalsEthical(
  professionals: ProfessionalProfile[],
  criteria: EthicalDiscoveryCriteria,
): ProfessionalProfile[] {
  const normalizedQuery = criteria.query.trim().toLowerCase();
  const normalizedTopic = criteria.topicFilter.trim().toLowerCase();

  // Strictly objective filtering without any rating, clinical score or "best match" ranking
  return professionals.filter((pro) => {
    if (criteria.roleFilter !== 'todos' && pro.role !== criteria.roleFilter) {
      return false;
    }

    const attrs = resolveSelfDeclaredAttributes(pro);
    if (
      criteria.modalityFilter !== 'todas' &&
      !attrs.modalities.includes(criteria.modalityFilter)
    ) {
      return false;
    }

    if (criteria.maxPriceFilter === 'ate_250' && pro.sessionPrice > 250) {
      return false;
    }
    if (criteria.maxPriceFilter === 'ate_400' && pro.sessionPrice > 400) {
      return false;
    }

    const searchableText = [
      pro.name,
      pro.role,
      pro.specialty,
      pro.approach,
      pro.registryCode,
      ...attrs.focusTopics,
      ...attrs.audiences,
      ...attrs.languages,
      ...attrs.modalities,
    ]
      .join(' ')
      .toLowerCase();

    if (
      normalizedTopic &&
      normalizedTopic !== 'todos' &&
      !searchableText.includes(normalizedTopic)
    ) {
      return false;
    }

    if (normalizedQuery && !searchableText.includes(normalizedQuery)) {
      return false;
    }

    return true;
  });
}

export function buildDiscoveryExplainabilityText(
  pro: ProfessionalProfile,
  criteria: EthicalDiscoveryCriteria,
): string {
  const attrs = resolveSelfDeclaredAttributes(pro);
  const reasons: string[] = [];

  const matchedTopics: string[] = [];
  if (criteria.topicFilter && criteria.topicFilter !== 'todos') {
    matchedTopics.push(criteria.topicFilter);
  }
  const q = criteria.query.trim();
  if (q && q.toLowerCase() !== criteria.topicFilter.toLowerCase()) {
    matchedTopics.push(`termo "${q}"`);
  }

  if (matchedTopics.length > 0) {
    reasons.push(`atuar com ${matchedTopics.join(' e ')}`);
  }

  if (criteria.roleFilter !== 'todos') {
    reasons.push(`categoria ${pro.role}`);
  }

  if (criteria.modalityFilter !== 'todas') {
    reasons.push(`atendimento ${criteria.modalityFilter}`);
  }

  if (criteria.maxPriceFilter === 'ate_250' || criteria.maxPriceFilter === 'ate_400') {
    reasons.push('faixa de valor compatível');
  }

  if (reasons.length === 0) {
    return `Exibido por ordem objetiva de disponibilidade e especialidade autodeclarada (${attrs.focusTopics
      .slice(0, 2)
      .join(' e ')}, atendimento ${attrs.modalities.join(' / ')}).`;
  }

  if (reasons.length === 1) {
    return `Exibido por ${reasons[0]}.`;
  }

  const head = reasons.slice(0, -1).join(', ');
  const tail = reasons[reasons.length - 1];
  return `Exibido por ${head} e ${tail}.`;
}

export function createEthicalContactRequest(input: {
  patientId: string;
  patientName: string;
  patientBasicContact: string;
  professional: ProfessionalProfile;
  optionalInitialMessage?: string;
  createdAtLabel?: string;
  existingRequests?: EthicalContactRequest[];
}): { ok: boolean; request?: EthicalContactRequest; error?: string } {
  const cleanName = input.patientName.trim();
  const cleanContact = input.patientBasicContact.trim();

  if (!cleanName) {
    return { ok: false, error: 'Informe seu nome para enviar o pedido de contato.' };
  }
  if (!cleanContact) {
    return {
      ok: false,
      error: 'Informe um contato básico (e-mail ou telefone) para retorno.',
    };
  }

  const duplicatePending = (input.existingRequests ?? []).find(
    (req) =>
      req.patientId === input.patientId &&
      req.professionalId === input.professional.id &&
      req.status === 'aguardando_aceite',
  );
  if (duplicatePending) {
    return {
      ok: false,
      error: `Já existe um pedido de contato aguardando aceite de ${input.professional.name}.`,
    };
  }

  const cleanMsg = input.optionalInitialMessage?.trim();

  const request: EthicalContactRequest = {
    id: `creq-${Date.now()}-${(input.existingRequests?.length ?? 0) + 1}`,
    patientId: input.patientId,
    patientName: cleanName,
    patientBasicContact: cleanContact,
    professionalId: input.professional.id,
    professionalName: input.professional.name,
    optionalInitialMessage: cleanMsg || undefined,
    status: 'aguardando_aceite',
    createdAtLabel: input.createdAtLabel ?? 'Agora mesmo',
    reservesSlot: false,
    createsAutoLink: false,
    sharesAnamnesisOrDiary: false,
  };

  return { ok: true, request };
}

export function generateBilateralInviteCode(
  direction: BilateralInviteDirection,
  sequenceNumber: number,
): string {
  const prefix = direction === 'profissional_para_paciente' ? 'PERS-PRO' : 'PERS-PAC';
  const suffix = String(1000 + ((sequenceNumber * 733) % 9000)).padStart(4, '0');
  return `${prefix}-${suffix}`;
}

export function createBilateralInvite(input: {
  direction: BilateralInviteDirection;
  senderId: string;
  senderName: string;
  senderRoleLabel: string;
  senderRegistryCode?: string;
  targetName?: string;
  targetContact?: string;
  existingInvites?: BilateralInviteRecord[];
  createdAtLabel?: string;
}): BilateralInviteRecord {
  const sequence = (input.existingInvites?.length ?? 0) + 1;
  const code = generateBilateralInviteCode(input.direction, sequence);
  return {
    id: `inv-${Date.now()}-${sequence}`,
    code,
    inviteUrl: `https://personapp.app/convite/${code}`,
    direction: input.direction,
    senderId: input.senderId,
    senderName: input.senderName,
    senderRoleLabel: input.senderRoleLabel,
    senderRegistryCode: input.senderRegistryCode,
    targetName: input.targetName?.trim() || undefined,
    targetContact: input.targetContact?.trim() || undefined,
    status: 'aguardando_aceite',
    createdAtLabel: input.createdAtLabel ?? 'Agora mesmo',
  };
}

export function findInviteByCodeOrLink(
  invites: BilateralInviteRecord[],
  rawInput: string,
): BilateralInviteRecord | undefined {
  const cleaned = rawInput.trim().toUpperCase();
  if (!cleaned) return undefined;
  const extractedCode = cleaned.includes('/CONVITE/')
    ? cleaned.split('/CONVITE/').pop()?.trim() ?? cleaned
    : cleaned;

  return invites.find((inv) => inv.code.toUpperCase() === extractedCode);
}

export function canRoleAcceptBilateralInvite(
  invite: BilateralInviteRecord,
  accepterRole: UserRole,
): boolean {
  if (invite.status !== 'aguardando_aceite') return false;
  if (invite.direction === 'profissional_para_paciente') {
    return accepterRole === 'paciente';
  }
  return accepterRole === 'profissional';
}

export function buildLinkAfterExplicitAcceptance(input: {
  professionalId: string;
  existingLinks: ProfessionalLink[];
  defaultPermissions: PrivacyPermissions;
  linkedSince?: string;
}): ProfessionalLink[] {
  const existing = input.existingLinks.find(
    (l) => l.professionalId === input.professionalId,
  );
  const filtered = input.existingLinks.filter(
    (l) => l.professionalId !== input.professionalId,
  );
  const activated: ProfessionalLink = {
    professionalId: input.professionalId,
    status: 'ativo',
    linkedSince: existing?.linkedSince ?? input.linkedSince ?? 'Hoje',
    selectedSlot: existing?.selectedSlot,
    permissions: existing?.permissions ?? { ...input.defaultPermissions },
  };
  return [...filtered, activated];
}
