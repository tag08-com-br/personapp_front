import test from 'node:test';
import assert from 'node:assert/strict';
import {
  composeDiaryNoteContent,
  createSosSupportSignal,
  extractDiaryTitleAndBody,
  getEligibleSosProfessionals,
  getSharedDiaryNotesForProfessional,
  groupDiaryNotesByBucket,
  isQuietHoursActive,
  toggleDiaryNoteShareWithProfessional,
} from './confidentialDiarySosLogic';
import {
  DEFAULT_PRIVACY_PERMISSIONS,
  SEED_DIARY_NOTES,
  SEED_LINKS,
  SEED_PROFESSIONALS,
} from './index';

test('extractDiaryTitleAndBody uses first line as Apple Notes title and rest as body', () => {
  const content = composeDiaryNoteContent(
    'Respiração antes da reunião',
    'Primeira linha do corpo\nSegunda linha do corpo',
  );
  const parsed = extractDiaryTitleAndBody(content);
  assert.equal(parsed.title, 'Respiração antes da reunião');
  assert.equal(parsed.body, 'Primeira linha do corpo\nSegunda linha do corpo');

  const emptyParsed = extractDiaryTitleAndBody('');
  assert.equal(emptyParsed.title, 'Nova nota');
  assert.equal(emptyParsed.preview, 'Sem texto adicional');
});

test('groupDiaryNotesByBucket groups notes into Hoje, Últimos 7 dias, and Anteriores with instant search', () => {
  const sections = groupDiaryNotesByBucket(SEED_DIARY_NOTES, 'pat-ana');
  assert.equal(sections.length, 3);
  assert.equal(sections[0].label, 'Hoje');
  assert.equal(sections[0].notes.length, 2);
  assert.equal(sections[1].label, 'Últimos 7 dias');
  assert.equal(sections[2].label, 'Anteriores');

  const filtered = groupDiaryNotesByBucket(SEED_DIARY_NOTES, 'pat-ana', 'cafeína');
  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].bucket, 'ultimos_7_dias');
  assert.equal(filtered[0].notes[0].id, 'diary-3');
});

test('IF-06 + LGPD guardrail: private diary notes never appear to professional and disabling scope hides shared notes', () => {
  const camilaLink = SEED_LINKS.find((l) => l.professionalId === 'pro-camila');
  assert.ok(camilaLink);

  const visibleDefault = getSharedDiaryNotesForProfessional({
    notes: SEED_DIARY_NOTES,
    patientId: 'pat-ana',
    professionalId: 'pro-camila',
    link: camilaLink,
  });
  assert.equal(visibleDefault.length, 1);
  assert.equal(visibleDefault[0].id, 'diary-1');

  // Unshared notes (diary-2, diary-3, diary-4) must NEVER appear
  assert.equal(visibleDefault.some((n) => n.id === 'diary-2'), false);

  // Toggling unitary share on diary-2 adds only diary-2 for pro-camila
  const afterShare = toggleDiaryNoteShareWithProfessional(
    SEED_DIARY_NOTES,
    'diary-2',
    'pro-camila',
  );
  const visibleAfterShare = getSharedDiaryNotesForProfessional({
    notes: afterShare,
    patientId: 'pat-ana',
    professionalId: 'pro-camila',
    link: camilaLink,
  });
  assert.equal(visibleAfterShare.length, 2);

  // Turning OFF shareSharedDiaryEntries immediately hides all diary notes from professional
  const restrictedLink = {
    ...camilaLink,
    permissions: {
      ...DEFAULT_PRIVACY_PERMISSIONS,
      ...camilaLink.permissions,
      shareSharedDiaryEntries: false,
    },
  };
  const visibleRestricted = getSharedDiaryNotesForProfessional({
    notes: afterShare,
    patientId: 'pat-ana',
    professionalId: 'pro-camila',
    link: restrictedLink,
  });
  assert.equal(visibleRestricted.length, 0);
});

test('D-005 / D-011 opt-in guardrail: getEligibleSosProfessionals returns only active links with sosSafetyAlertOptIn=true', () => {
  const eligibleDefault = getEligibleSosProfessionals(SEED_LINKS, SEED_PROFESSIONALS);
  assert.equal(eligibleDefault.length, 1);
  assert.equal(eligibleDefault[0].professional.id, 'pro-camila');

  // When patient turns off sosSafetyAlertOptIn for all professionals, Step 3 disappears completely
  const disabledLinks = SEED_LINKS.map((l) => ({
    ...l,
    permissions: {
      ...l.permissions,
      sosSafetyAlertOptIn: false,
    },
  }));
  const noneEligible = getEligibleSosProfessionals(disabledLinks, SEED_PROFESSIONALS);
  assert.equal(noneEligible.length, 0);
});

test('isQuietHoursActive and createSosSupportSignal handle quiet hours accurately', () => {
  assert.equal(isQuietHoursActive({ hour: 10, outOfOffice: false }), false);
  assert.equal(isQuietHoursActive({ hour: 21, outOfOffice: false }), true);
  assert.equal(isQuietHoursActive({ hour: 14, outOfOffice: true }), true);

  const signal = createSosSupportSignal({
    patientId: 'pat-ana',
    patientName: 'Ana Clara',
    professionalId: 'pro-camila',
    professionalName: 'Dra. Camila Mendes',
    createdAtLabel: 'Hoje · 22:15',
    quietHoursActive: true,
    noteSummary: 'Ansiedade elevada antes de dormir',
  });
  assert.equal(signal.status, 'enviado');
  assert.equal(signal.quietHoursActive, true);
  assert.equal(signal.professionalId, 'pro-camila');
});
