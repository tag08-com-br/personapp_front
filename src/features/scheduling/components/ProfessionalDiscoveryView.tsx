import React from 'react';
import {
  Clock,
  Info,
  Lock,
  Search,
  Send,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import {
  CONTACT_REQUEST_PRIVACY_GUARANTEE,
  DISCOVERY_TOPIC_OPTIONS,
  getProfessionalCredentialStatusInfo,
} from '@/packages/core/src/index';
import { Avatar } from '@/src/shared/ui';
import { useScheduling } from '../hooks/useScheduling';

export function ProfessionalDiscoveryView({
  onNotify,
}: {
  onNotify?: (msg: string) => void;
}) {
  const {
    patientName,
    professionals,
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
    getExplainabilityText,
    getSelfDeclaredDetails,
    getLinkForProfessional,
    getPendingContactRequest,
    formatSessionPrice,
  } = useScheduling(onNotify);

  return (
    <section className="space-y-6" aria-label="Vitrine pública ética de profissionais">
      <div className="bg-white rounded-3xl border border-[#E6E8EF] p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#5B3FD6]">
              Vitrine Pública Ética · Critérios Objetivos Sem Ranking ou Score Clínico
            </p>
            <h2 className="font-display font-bold text-xl text-[#141519] mt-0.5">
              Descoberta de Profissionais
            </h2>
            <p className="text-sm text-[#646874] mt-0.5">
              Compare credenciais conferidas e informações autodeclaradas. Nenhuma nota ou percentual de compatibilidade é calculado.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-[#646874] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                aria-label="Buscar profissional por nome, tema ou abordagem"
                value={proQuery}
                onChange={(e) => setProQuery(e.target.value)}
                placeholder="Buscar tema, abordagem ou nome..."
                className="pl-10 pr-4 py-2.5 rounded-full bg-[#F7F7FA] text-sm text-[#141519] w-full sm:w-64 focus:outline-none focus:ring-1 focus:ring-[#141519]"
              />
            </div>

            <div className="flex items-center gap-1 p-1 bg-[#F7F7FA] rounded-full">
              {(['todos', 'Psicólogo(a)', 'Psiquiatra'] as const).map((role) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => setProRoleFilter(role)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap ${
                    proRoleFilter === role
                      ? 'bg-[#141519] text-white'
                      : 'text-[#646874] hover:text-[#141519]'
                  }`}
                >
                  {role === 'todos' ? 'Todos' : role}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Objective Filters: Temas, Modalidade e Faixa de Valor */}
        <div className="pt-4 border-t border-[#F0F1F6] flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filtrar por tema ou abordagem">
            <span className="text-xs text-[#646874] mr-1">Tema / Abordagem:</span>
            {DISCOVERY_TOPIC_OPTIONS.map((topic) => (
              <button
                key={topic}
                type="button"
                onClick={() => setTopicFilter(topic)}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-colors whitespace-nowrap ${
                  topicFilter === topic
                    ? 'bg-[#141519] text-white'
                    : 'bg-[#F7F7FA] text-[#4B4F5C] hover:text-[#141519]'
                }`}
              >
                {topic === 'todos' ? 'Todos' : topic}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 bg-[#F7F7FA] rounded-full">
              {(['todas', 'Online', 'Presencial'] as const).map((mod) => (
                <button
                  key={mod}
                  type="button"
                  onClick={() => setModalityFilter(mod)}
                  className={`px-3 py-1 rounded-full text-xs font-medium transition-colors whitespace-nowrap ${
                    modalityFilter === mod
                      ? 'bg-[#141519] text-white'
                      : 'text-[#646874] hover:text-[#141519]'
                  }`}
                >
                  {mod === 'todas' ? 'Qualquer modalidade' : mod}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 p-1 bg-[#F7F7FA] rounded-full">
              {(
                [
                  { id: 'todos', label: 'Qualquer valor' },
                  { id: 'ate_250', label: 'Até R$ 250' },
                  { id: 'ate_400', label: 'Até R$ 400' },
                ] as const
              ).map((priceOpt) => (
                <button
                  key={priceOpt.id}
                  type="button"
                  onClick={() => setMaxPriceFilter(priceOpt.id)}
                  className={`px-3 py-1 rounded-full text-xs font-medium transition-colors whitespace-nowrap ${
                    maxPriceFilter === priceOpt.id
                      ? 'bg-[#141519] text-white'
                      : 'text-[#646874] hover:text-[#141519]'
                  }`}
                >
                  {priceOpt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {professionals.length === 0 ? (
        <div className="bg-white rounded-3xl border border-[#E6E8EF] p-8 text-center space-y-3">
          <p className="font-display font-bold text-base text-[#141519]">
            Nenhum profissional corresponde aos critérios objetivos selecionados
          </p>
          <p className="text-sm text-[#646874]">
            Ajuste a modalidade, faixa de valor ou termo de busca para visualizar outros perfis verificados ou em conferência.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="px-4 py-2 rounded-full bg-[#141519] text-white text-xs font-medium"
          >
            Limpar filtros objetivos
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {professionals.map((pro) => {
            const link = getLinkForProfessional(pro.id);
            const isLinked = link?.status === 'ativo';
            const pendingRequest = getPendingContactRequest(pro.id);
            const credentialInfo = getProfessionalCredentialStatusInfo(pro);
            const selfDeclared = getSelfDeclaredDetails(pro);
            const explainText = getExplainabilityText(pro);

            return (
              <article
                key={pro.id}
                data-testid={`pro-discovery-card-${pro.id}`}
                className="bg-white rounded-3xl border border-[#E6E8EF] p-6 flex flex-col justify-between gap-5"
              >
                <div className="space-y-4">
                  {/* Profile Header — strictly NO star rating or match score */}
                  <div className="flex items-center gap-3">
                    <Avatar src={pro.avatarUrl} name={pro.name} sizeClass="w-14 h-14" />
                    <div className="min-w-0">
                      <h3 className="font-display font-bold text-base text-[#141519] truncate">
                        {pro.name}
                      </h3>
                      <p className="text-xs text-[#646874]">
                        {pro.role} · <span className="font-mono">{pro.registryCode}</span>
                      </p>
                    </div>
                  </div>

                  {/* Bloco 1: Credencial Verificada (Separada de autodeclaração) */}
                  <div
                    data-testid={`pro-credential-block-${pro.id}`}
                    className={`rounded-2xl px-3.5 py-2.5 ${
                      credentialInfo.tone === 'verified'
                        ? 'bg-[#F3FCE9]'
                        : credentialInfo.tone === 'under_review'
                          ? 'bg-[#FFF7ED]'
                          : 'bg-[#F7F7FA]'
                    }`}
                  >
                    <p className="text-[11px] font-semibold text-[#646874]">
                      Credencial profissional
                    </p>
                    <p
                      className={`mt-0.5 inline-flex items-center gap-1.5 text-xs font-semibold ${
                        credentialInfo.tone === 'verified'
                          ? 'text-[#1E4610]'
                          : credentialInfo.tone === 'under_review'
                            ? 'text-[#5A320A]'
                            : 'text-[#646874]'
                      }`}
                    >
                      {credentialInfo.tone === 'verified' ? (
                        <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <Clock className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span>{credentialInfo.label}</span>
                    </p>
                  </div>

                  {/* Bloco 2: Informações Autodeclaradas pelo Profissional */}
                  <div
                    data-testid={`pro-self-declared-${pro.id}`}
                    className="space-y-2 pt-1"
                  >
                    <p className="text-[11px] font-semibold text-[#646874]">
                      Informações autodeclaradas
                    </p>
                    <p className="text-xs font-semibold text-[#141519]">{selfDeclared.approach}</p>
                    <p className="text-sm text-[#4B4F5C] leading-relaxed">{pro.bio}</p>
                    <dl className="grid grid-cols-1 gap-1 pt-2 border-t border-[#F0F1F6] text-xs">
                      <div className="flex justify-between gap-2">
                        <dt className="text-[#646874]">Públicos</dt>
                        <dd className="text-[#141519] font-medium text-right">
                          {selfDeclared.audiences.join(', ')}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-[#646874]">Idiomas</dt>
                        <dd className="text-[#141519] font-medium text-right">
                          {selfDeclared.languages.join(', ')}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-[#646874]">Modalidade</dt>
                        <dd className="text-[#141519] font-medium text-right">
                          {selfDeclared.modalities.join(' · ')}
                        </dd>
                      </div>
                    </dl>
                  </div>

                  {/* Bloco 3: Explicabilidade Transparente */}
                  <div
                    data-testid={`discovery-explainability-${pro.id}`}
                    className="rounded-2xl bg-[#F7F7FA] px-3.5 py-2.5 flex items-start gap-2"
                  >
                    <Info className="w-3.5 h-3.5 text-[#5B3FD6] shrink-0 mt-0.5" />
                    <p className="text-[11px] text-[#4B4F5C] leading-relaxed">{explainText}</p>
                  </div>
                </div>

                <div className="pt-4 border-t border-[#E6E8EF] space-y-3">
                  <div className="flex items-center justify-between text-xs text-[#646874]">
                    <span>
                      {isLinked && link?.selectedSlot
                        ? `Vínculo ativo · ${link.selectedSlot}`
                        : `Janela informativa: ${pro.nextAvailable}`}
                    </span>
                    <span className="font-mono font-semibold text-sm text-[#141519] tabular-nums">
                      {formatSessionPrice(pro.sessionPrice)}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openProfessionalModal(pro)}
                      className="flex-1 py-2.5 px-4 rounded-full border border-[#E6E8EF] text-xs font-medium text-[#141519] hover:bg-[#F7F7FA] transition-colors whitespace-nowrap"
                    >
                      Ver perfil
                    </button>

                    {isLinked ? (
                      <span className="flex-1 py-2.5 px-4 rounded-full bg-[#EAFAD8] text-[#1E4610] text-xs font-semibold text-center whitespace-nowrap inline-flex items-center justify-center gap-1.5">
                        <UserCheck className="w-3.5 h-3.5 shrink-0" />
                        <span>Vínculo Ativo</span>
                      </span>
                    ) : pendingRequest ? (
                      <button
                        type="button"
                        onClick={() => cancelContactRequest(pendingRequest.id, pro.name)}
                        className="flex-1 py-2.5 px-4 rounded-full bg-[#EFECFF] text-[#2D205F] text-xs font-semibold hover:bg-[#E2DCFF] transition-colors whitespace-nowrap"
                        title="Clique para cancelar o pedido de contato pendente"
                      >
                        Contato Solicitado
                      </button>
                    ) : (
                      <button
                        type="button"
                        data-testid={`request-contact-btn-${pro.id}`}
                        onClick={() => openContactRequestModal(pro)}
                        className="flex-1 py-2.5 px-4 rounded-full bg-[#141519] text-white text-xs font-medium hover:bg-[#2a2c34] transition-colors whitespace-nowrap"
                      >
                        Solicitar Contato
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Modal: Ver Perfil Completo (Credenciais vs. Autodeclaração) */}
      {selectedProModal && (
        <div
          className="fixed inset-0 z-50 bg-[#141519]/45 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Perfil de ${selectedProModal.name}`}
        >
          <div className="bg-white rounded-3xl max-w-lg w-full border border-[#E6E8EF] p-6 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <Avatar
                  src={selectedProModal.avatarUrl}
                  name={selectedProModal.name}
                  sizeClass="w-16 h-16"
                />
                <div>
                  <h3 className="font-display font-bold text-lg text-[#141519]">
                    {selectedProModal.name}
                  </h3>
                  <p className="text-xs text-[#646874]">
                    {selectedProModal.role} · {selectedProModal.registryCode}
                  </p>
                  {(() => {
                    const modalCred = getProfessionalCredentialStatusInfo(selectedProModal);
                    return (
                      <p
                        className={`text-[11px] font-semibold mt-1 ${
                          modalCred.tone === 'verified'
                            ? 'text-[#1E4610]'
                            : modalCred.tone === 'under_review'
                              ? 'text-[#5A320A]'
                              : 'text-[#646874]'
                        }`}
                      >
                        {modalCred.label}
                      </p>
                    );
                  })()}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProModal(null)}
                aria-label="Fechar perfil do profissional"
                className="w-8 h-8 rounded-full border border-[#E6E8EF] flex items-center justify-center text-[#646874] hover:text-[#141519]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <p className="text-xs font-semibold text-[#141519]">
                Informações autodeclaradas · {selectedProModal.approach}
              </p>
              <p className="text-sm text-[#646874] leading-relaxed">{selectedProModal.bio}</p>

              {(() => {
                const details = getSelfDeclaredDetails(selectedProModal);
                return (
                  <div className="p-4 rounded-2xl bg-[#F7F7FA] grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <p className="text-[#646874]">Temas / Especialidade</p>
                      <p className="font-medium text-[#141519] mt-0.5">{selectedProModal.specialty}</p>
                    </div>
                    <div>
                      <p className="text-[#646874]">Valor de sessão (50 min)</p>
                      <p className="font-mono font-bold text-[#141519] tabular-nums mt-0.5">
                        {formatSessionPrice(selectedProModal.sessionPrice)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[#646874]">Públicos &amp; Idiomas</p>
                      <p className="font-medium text-[#141519] mt-0.5">
                        {details.audiences.join(', ')} · {details.languages.join(', ')}
                      </p>
                    </div>
                    <div>
                      <p className="text-[#646874]">Modalidades</p>
                      <p className="font-medium text-[#141519] mt-0.5">
                        {details.modalities.join(' · ')}
                      </p>
                    </div>
                  </div>
                );
              })()}
            </div>

            <div className="rounded-2xl bg-[#F3FCE9] px-4 py-3 text-xs text-[#1E4610] flex items-start gap-2.5">
              <Lock className="w-4 h-4 shrink-0 mt-0.5" />
              <p>{CONTACT_REQUEST_PRIVACY_GUARANTEE}</p>
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setSelectedProModal(null)}
                className="px-4 py-2.5 rounded-full border border-[#E6E8EF] text-xs font-medium text-[#141519]"
              >
                Fechar
              </button>
              {getLinkForProfessional(selectedProModal.id)?.status !== 'ativo' &&
                !getPendingContactRequest(selectedProModal.id) && (
                  <button
                    type="button"
                    onClick={() => openContactRequestModal(selectedProModal)}
                    className="px-5 py-2.5 rounded-full bg-[#141519] text-white text-xs font-medium inline-flex items-center gap-1.5"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Solicitar Contato</span>
                  </button>
                )}
            </div>
          </div>
        </div>
      )}

      {/* Modal: Solicitar Contato Sem Vazamento Clínico */}
      {contactTargetPro && (
        <div
          className="fixed inset-0 z-50 bg-[#141519]/50 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          data-testid="ethical-contact-modal"
          aria-label={`Solicitar contato com ${contactTargetPro.name}`}
        >
          <div className="bg-white rounded-3xl max-w-lg w-full border border-[#E6E8EF] p-6 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-[#5B3FD6]">
                  Contato Inicial Protegido
                </p>
                <h3 className="font-display font-bold text-lg text-[#141519]">
                  Solicitar Contato · {contactTargetPro.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setContactTargetPro(null)}
                aria-label="Fechar solicitação de contato"
                className="w-8 h-8 rounded-full border border-[#E6E8EF] flex items-center justify-center text-[#646874] hover:text-[#141519]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div
              data-testid="contact-no-leakage-notice"
              className="rounded-2xl bg-[#F3FCE9] p-4 space-y-2"
            >
              <p className="text-xs font-semibold text-[#1E4610] flex items-center gap-2">
                <Lock className="w-4 h-4 shrink-0" />
                <span>Sem reserva automática, sem vínculo imediato e sem vazamento clínico</span>
              </p>
              <p className="text-xs text-[#1E4610]/90 leading-relaxed">
                {CONTACT_REQUEST_PRIVACY_GUARANTEE}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-2xl bg-[#F7F7FA]">
                <p className="font-semibold text-[#141519]">O que será enviado</p>
                <p className="text-[#4B4F5C] mt-1">
                  Nome ({patientName}), contato básico informado abaixo e mensagem inicial opcional.
                </p>
              </div>
              <div className="p-3 rounded-2xl bg-[#FFF7ED]">
                <p className="font-semibold text-[#5A320A]">O que permanece bloqueado</p>
                <p className="text-[#5A320A]/90 mt-1">
                  Anamnese, diário confidente, histórico de humor, atividades e agenda.
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <label
                  htmlFor="ethical-contact-basic-input"
                  className="block text-xs font-semibold text-[#141519] mb-1"
                >
                  Seu contato básico (e-mail ou WhatsApp para retorno)
                </label>
                <input
                  id="ethical-contact-basic-input"
                  type="text"
                  value={basicContactInput}
                  onChange={(e) => setBasicContactInput(e.target.value)}
                  placeholder="seuemail@exemplo.com ou (11) 99999-0000"
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-[#E6E8EF] bg-[#F7F7FA] text-sm text-[#141519] focus:outline-none focus:bg-white focus:border-[#141519]"
                />
              </div>

              <div>
                <label
                  htmlFor="ethical-contact-message-input"
                  className="block text-xs font-semibold text-[#141519] mb-1"
                >
                  Mensagem inicial opcional (sem detalhes clínicos sensíveis)
                </label>
                <textarea
                  id="ethical-contact-message-input"
                  rows={3}
                  maxLength={280}
                  value={optionalMessageInput}
                  onChange={(e) => setOptionalMessageInput(e.target.value)}
                  placeholder="Ex.: Olá, gostaria de verificar disponibilidade de horários para primeira conversa."
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-[#E6E8EF] bg-[#F7F7FA] text-sm text-[#141519] focus:outline-none focus:bg-white focus:border-[#141519] resize-none"
                />
              </div>

              {contactFormError && (
                <p className="text-xs font-medium text-[#DC2626]">{contactFormError}</p>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setContactTargetPro(null)}
                className="px-4 py-2.5 rounded-full border border-[#E6E8EF] text-xs font-medium text-[#141519]"
              >
                Cancelar
              </button>
              <button
                type="button"
                data-testid="confirm-send-ethical-contact-btn"
                onClick={submitEthicalContactRequest}
                className="px-5 py-2.5 rounded-full bg-[#141519] text-white text-xs font-semibold hover:bg-[#2a2c34] inline-flex items-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Enviar Pedido de Contato</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
