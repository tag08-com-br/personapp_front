import { useMemo, useState } from 'react';
import { usePersonapp } from '@/src/app/PersonappContext';
import {
  DEFAULT_ETHICAL_DISCOVERY_CRITERIA,
  type EthicalDiscoveryCriteria,
} from '@/packages/core/src/index';
import type { ProfessionalProfile, SessionCareModality } from '@/src/entities';
import { schedulingService } from '../services/schedulingService';

export function useScheduling(onNotify?: (msg: string) => void) {
  const {
    state,
    sendEthicalContactRequest,
    respondToEthicalContactRequest,
  } = usePersonapp();

  const [proQuery, setProQuery] = useState(DEFAULT_ETHICAL_DISCOVERY_CRITERIA.query);
  const [proRoleFilter, setProRoleFilter] = useState<'todos' | 'Psicólogo(a)' | 'Psiquiatra'>(
    DEFAULT_ETHICAL_DISCOVERY_CRITERIA.roleFilter,
  );
  const [modalityFilter, setModalityFilter] = useState<'todas' | SessionCareModality>(
    DEFAULT_ETHICAL_DISCOVERY_CRITERIA.modalityFilter,
  );
  const [maxPriceFilter, setMaxPriceFilter] = useState<'todos' | 'ate_250' | 'ate_400'>(
    DEFAULT_ETHICAL_DISCOVERY_CRITERIA.maxPriceFilter,
  );
  const [topicFilter, setTopicFilter] = useState<string>(
    DEFAULT_ETHICAL_DISCOVERY_CRITERIA.topicFilter,
  );

  const [selectedProModal, setSelectedProModal] = useState<ProfessionalProfile | null>(null);
  const [contactTargetPro, setContactTargetPro] = useState<ProfessionalProfile | null>(null);
  const [basicContactInput, setBasicContactInput] = useState('ana@personapp.com.br');
  const [optionalMessageInput, setOptionalMessageInput] = useState('');
  const [contactFormError, setContactFormError] = useState<string | null>(null);

  const criteria: EthicalDiscoveryCriteria = useMemo(
    () => ({
      query: proQuery,
      roleFilter: proRoleFilter,
      modalityFilter,
      maxPriceFilter,
      topicFilter,
    }),
    [proQuery, proRoleFilter, modalityFilter, maxPriceFilter, topicFilter],
  );

  const filteredProfessionals = useMemo(
    () => schedulingService.searchSpecialistsEthical(state.professionals, criteria),
    [state.professionals, criteria],
  );

  const openProfessionalModal = (pro: ProfessionalProfile) => {
    setSelectedProModal(pro);
  };

  const openContactRequestModal = (pro: ProfessionalProfile) => {
    setSelectedProModal(null);
    setContactTargetPro(pro);
    setContactFormError(null);
    setOptionalMessageInput('');
  };

  const submitEthicalContactRequest = () => {
    if (!contactTargetPro) return;
    const res = sendEthicalContactRequest({
      professionalId: contactTargetPro.id,
      patientBasicContact: basicContactInput,
      optionalInitialMessage: optionalMessageInput,
    });
    if (!res.ok) {
      setContactFormError(res.error ?? 'Não foi possível enviar o pedido.');
      return;
    }
    const proName = contactTargetPro.name;
    setContactTargetPro(null);
    setContactFormError(null);
    setOptionalMessageInput('');
    onNotify?.(
      `Pedido de contato enviado para ${proName}. Nenhum dado clínico foi compartilhado e nenhum horário foi reservado.`,
    );
  };

  const cancelContactRequest = (requestId: string, proName: string) => {
    respondToEthicalContactRequest(requestId, 'cancelado');
    onNotify?.(`Pedido de contato com ${proName} cancelado.`);
  };

  const resetFilters = () => {
    setProQuery('');
    setProRoleFilter('todos');
    setModalityFilter('todas');
    setMaxPriceFilter('todos');
    setTopicFilter('todos');
  };

  return {
    patientName: state.patient.name,
    professionals: filteredProfessionals,
    criteria,
    links: state.links,
    agendaSlots: state.agendaSlots,
    proQuery,
    setProQuery,
    proRoleFilter,
    setProRoleFilter,
    modalityFilter,
    setModalityFilter,
    maxPriceFilter,
    setMaxPriceFilter,
    topicFilter,
    setTopicFilter,
    resetFilters,
    selectedProModal,
    setSelectedProModal,
    contactTargetPro,
    setContactTargetPro,
    basicContactInput,
    setBasicContactInput,
    optionalMessageInput,
    setOptionalMessageInput,
    contactFormError,
    openProfessionalModal,
    openContactRequestModal,
    submitEthicalContactRequest,
    cancelContactRequest,
    getExplainabilityText: (pro: ProfessionalProfile) =>
      schedulingService.explainSpecialistMatch(pro, criteria),
    getSelfDeclaredDetails: (pro: ProfessionalProfile) =>
      schedulingService.getSelfDeclaredDetails(pro),
    getLinkForProfessional: (proId: string) =>
      schedulingService.getLinkForProfessional(state.links, proId),
    getPendingContactRequest: (proId: string) =>
      schedulingService.getPendingContactRequestForProfessional(
        state.ethicalContactRequests,
        state.patient.id,
        proId,
      ),
    formatSessionPrice: schedulingService.formatSessionPrice,
  };
}
