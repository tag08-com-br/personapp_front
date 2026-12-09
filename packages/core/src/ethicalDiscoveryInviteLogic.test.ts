import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDiscoveryExplainabilityText,
  buildLinkAfterExplicitAcceptance,
  canRoleAcceptBilateralInvite,
  createBilateralInvite,
  createEthicalContactRequest,
  DEFAULT_ETHICAL_DISCOVERY_CRITERIA,
  DEFAULT_PRIVACY_PERMISSIONS,
  filterProfessionalsEthical,
  findInviteByCodeOrLink,
  resolveSelfDeclaredAttributes,
  SEED_BILATERAL_INVITES,
  SEED_LINKS,
  SEED_PROFESSIONALS,
} from './index';

test('filterProfessionalsEthical filters by objective criteria without rating or clinical score ranking', () => {
  const result = filterProfessionalsEthical(SEED_PROFESSIONALS, {
    ...DEFAULT_ETHICAL_DISCOVERY_CRITERIA,
    topicFilter: 'Ansiedade',
    modalityFilter: 'Online',
    maxPriceFilter: 'ate_250',
  });

  // Preserves objective deterministic order (Camila R$240 and Henrique R$220; Rafael R$380 excluded by price cap)
  assert.equal(result.length, 2);
  assert.equal(result[0].id, 'pro-camila');
  assert.equal(result[1].id, 'pro-lucas-pro');
  // Ensure no fake star rating field exists on professional profiles
  assert.equal('rating' in result[0], false);

  const explain = buildDiscoveryExplainabilityText(result[0], {
    ...DEFAULT_ETHICAL_DISCOVERY_CRITERIA,
    topicFilter: 'Ansiedade',
    modalityFilter: 'Online',
    maxPriceFilter: 'ate_250',
    query: 'TCC',
  });
  assert.match(explain, /Exibido por atuar com Ansiedade e termo "TCC"/);
  assert.match(explain, /atendimento Online/);
  assert.match(explain, /faixa de valor compatível/);
});

test('resolveSelfDeclaredAttributes separates self-declared modalities, audiences, and languages cleanly', () => {
  const details = resolveSelfDeclaredAttributes(SEED_PROFESSIONALS[2]);
  assert.deepEqual(details.modalities, ['Online']);
  assert.ok(details.audiences.includes('Adultos'));
  assert.ok(details.languages.includes('Português'));
  assert.ok(details.focusTopics.includes('Burnout'));
});

test('createEthicalContactRequest enforces zero slot reservation, zero auto-link, and zero clinical leakage', () => {
  const invalid = createEthicalContactRequest({
    patientId: 'pat-ana',
    patientName: 'Ana Clara',
    patientBasicContact: '',
    professional: SEED_PROFESSIONALS[2],
  });
  assert.equal(invalid.ok, false);

  const valid = createEthicalContactRequest({
    patientId: 'pat-ana',
    patientName: 'Ana Clara',
    patientBasicContact: 'ana@personapp.com.br',
    professional: SEED_PROFESSIONALS[2],
    optionalInitialMessage: 'Gostaria de saber sobre horários noturnos.',
  });
  assert.equal(valid.ok, true);
  assert.equal(valid.request?.status, 'aguardando_aceite');
  assert.equal(valid.request?.reservesSlot, false);
  assert.equal(valid.request?.createsAutoLink, false);
  assert.equal(valid.request?.sharesAnamnesisOrDiary, false);
});

test('bilateral invite code lookup and explicit acceptance enforce mutual consent before linking', () => {
  const patientInvite = createBilateralInvite({
    direction: 'paciente_para_profissional',
    senderId: 'pat-ana',
    senderName: 'Ana Clara',
    senderRoleLabel: 'Paciente',
    targetName: 'Dr. Henrique Bastos',
    existingInvites: SEED_BILATERAL_INVITES,
  });

  assert.match(patientInvite.code, /^PERS-PAC-/);
  assert.equal(patientInvite.status, 'aguardando_aceite');

  // Patient cannot accept their own outbound invite; only professional can accept it
  assert.equal(canRoleAcceptBilateralInvite(patientInvite, 'paciente'), false);
  assert.equal(canRoleAcceptBilateralInvite(patientInvite, 'profissional'), true);

  // Lookup works by full URL or raw code
  const foundByUrl = findInviteByCodeOrLink(
    [...SEED_BILATERAL_INVITES, patientInvite],
    patientInvite.inviteUrl.toLowerCase(),
  );
  assert.equal(foundByUrl?.id, patientInvite.id);

  // Incoming professional invite can be accepted by patient to activate link with patient-controlled scopes
  const proInvite = SEED_BILATERAL_INVITES[1];
  assert.equal(canRoleAcceptBilateralInvite(proInvite, 'paciente'), true);
  const updatedLinks = buildLinkAfterExplicitAcceptance({
    professionalId: proInvite.senderId,
    existingLinks: SEED_LINKS,
    defaultPermissions: DEFAULT_PRIVACY_PERMISSIONS,
  });
  const createdLink = updatedLinks.find((l) => l.professionalId === proInvite.senderId);
  assert.equal(createdLink?.status, 'ativo');
});
