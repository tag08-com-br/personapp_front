import {
  buildDiscoveryExplainabilityText,
  filterProfessionalsEthical,
  resolveSelfDeclaredAttributes,
  type EthicalDiscoveryCriteria,
} from '@/packages/core/src/index';
import { formatCurrencyBRL } from '@/packages/utils/src/index';
import type {
  EthicalContactRequest,
  ProfessionalLink,
  ProfessionalProfile,
} from '@/src/entities';

export const schedulingService = {
  searchSpecialistsEthical(
    professionals: ProfessionalProfile[],
    criteria: EthicalDiscoveryCriteria,
  ): ProfessionalProfile[] {
    return filterProfessionalsEthical(professionals, criteria);
  },

  explainSpecialistMatch(
    pro: ProfessionalProfile,
    criteria: EthicalDiscoveryCriteria,
  ): string {
    return buildDiscoveryExplainabilityText(pro, criteria);
  },

  getSelfDeclaredDetails(pro: ProfessionalProfile) {
    return resolveSelfDeclaredAttributes(pro);
  },

  getLinkForProfessional(
    links: ProfessionalLink[],
    professionalId: string,
  ): ProfessionalLink | undefined {
    return links.find((l) => l.professionalId === professionalId);
  },

  getPendingContactRequestForProfessional(
    requests: EthicalContactRequest[],
    patientId: string,
    professionalId: string,
  ): EthicalContactRequest | undefined {
    return requests.find(
      (r) =>
        r.patientId === patientId &&
        r.professionalId === professionalId &&
        r.status === 'aguardando_aceite',
    );
  },

  formatSessionPrice(price: number): string {
    return formatCurrencyBRL(price);
  },
};
