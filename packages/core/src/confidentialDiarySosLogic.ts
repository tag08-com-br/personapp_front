import type {
  ConfidentialDiaryNote,
  DiaryTimeBucket,
  ProfessionalLink,
  ProfessionalProfile,
  SosSupportSignal,
} from './types';
import { normalizePrivacyPermissions } from './personappLogic';

export interface ParsedDiaryNoteContent {
  title: string;
  body: string;
  preview: string;
}

export function extractDiaryTitleAndBody(content: string): ParsedDiaryNoteContent {
  const lines = content.split('\n');
  const rawFirst = (lines[0] ?? '').trim();
  const title = rawFirst || 'Nova nota';
  const body = lines.slice(1).join('\n');
  const trimmedBody = body.trim();
  const preview = trimmedBody
    ? trimmedBody.replace(/\s+/g, ' ').slice(0, 96)
    : 'Sem texto adicional';
  return { title, body, preview };
}

export function composeDiaryNoteContent(title: string, body: string): string {
  return `${title.replace(/\r?\n/g, ' ')}\n${body}`;
}

export interface DiaryGroupedSection {
  bucket: DiaryTimeBucket;
  label: string;
  notes: ConfidentialDiaryNote[];
}

const BUCKET_META: ReadonlyArray<{ bucket: DiaryTimeBucket; label: string }> = [
  { bucket: 'hoje', label: 'Hoje' },
  { bucket: 'ultimos_7_dias', label: 'Últimos 7 dias' },
  { bucket: 'anteriores', label: 'Anteriores' },
];

export function groupDiaryNotesByBucket(
  notes: ConfidentialDiaryNote[],
  patientId: string,
  searchQuery: string = '',
): DiaryGroupedSection[] {
  const q = searchQuery.trim().toLowerCase();
  const patientNotes = notes.filter((n) => n.patientId === patientId);

  const filtered = q
    ? patientNotes.filter((n) => {
        const parsed = extractDiaryTitleAndBody(n.content);
        const haystack = [
          parsed.title,
          parsed.body,
          n.audio?.transcript ?? '',
          n.photo?.caption ?? '',
          n.photo?.name ?? '',
        ]
          .join(' ')
          .toLowerCase();
        return haystack.includes(q);
      })
    : patientNotes;

  return BUCKET_META.map((meta) => ({
    bucket: meta.bucket,
    label: meta.label,
    notes: filtered.filter((n) => n.timeBucket === meta.bucket),
  })).filter((section) => section.notes.length > 0);
}

/**
 * IF-06 + LGPD Guardrail:
 * Returns ONLY diary notes that were explicitly shared unitarily with this professional
 * AND while the link is active AND `shareSharedDiaryEntries` is true.
 * Private notes NEVER cross into the professional's clinical view.
 */
export function getSharedDiaryNotesForProfessional(params: {
  notes: ConfidentialDiaryNote[];
  patientId: string;
  professionalId: string;
  link: ProfessionalLink | undefined;
}): ConfidentialDiaryNote[] {
  if (!params.link || params.link.status !== 'ativo') {
    return [];
  }
  const perms = normalizePrivacyPermissions(params.link.permissions);
  if (!perms.shareSharedDiaryEntries) {
    return [];
  }
  return params.notes.filter(
    (note) =>
      note.patientId === params.patientId &&
      note.sharedWithProfessionalIds.includes(params.professionalId),
  );
}

export function toggleDiaryNoteShareWithProfessional(
  notes: ConfidentialDiaryNote[],
  noteId: string,
  professionalId: string,
): ConfidentialDiaryNote[] {
  return notes.map((note) => {
    if (note.id !== noteId) return note;
    const alreadyShared = note.sharedWithProfessionalIds.includes(professionalId);
    return {
      ...note,
      sharedWithProfessionalIds: alreadyShared
        ? note.sharedWithProfessionalIds.filter((id) => id !== professionalId)
        : [...note.sharedWithProfessionalIds, professionalId],
    };
  });
}

export interface EligibleSosProfessional {
  professional: ProfessionalProfile;
  link: ProfessionalLink;
}

/**
 * D-005 / D-011 Opt-in Guardrail:
 * Only returns active linked professionals for whom the patient explicitly enabled `sosSafetyAlertOptIn`.
 */
export function getEligibleSosProfessionals(
  links: ProfessionalLink[],
  professionals: ProfessionalProfile[],
): EligibleSosProfessional[] {
  const result: EligibleSosProfessional[] = [];
  for (const link of links) {
    if (link.status !== 'ativo') continue;
    const perms = normalizePrivacyPermissions(link.permissions);
    if (!perms.sosSafetyAlertOptIn) continue;
    const pro = professionals.find((p) => p.id === link.professionalId);
    if (pro) {
      result.push({ professional: pro, link });
    }
  }
  return result;
}

export function isQuietHoursActive(params: {
  hour?: number;
  outOfOffice?: boolean;
}): boolean {
  if (params.outOfOffice) return true;
  const h = typeof params.hour === 'number' ? params.hour : new Date().getHours();
  return h < 9 || h >= 18;
}

export function createSosSupportSignal(params: {
  patientId: string;
  patientName: string;
  professionalId: string;
  professionalName: string;
  createdAtLabel: string;
  quietHoursActive: boolean;
  noteSummary?: string;
}): SosSupportSignal {
  return {
    id: `sos-${Date.now()}`,
    patientId: params.patientId,
    patientName: params.patientName,
    professionalId: params.professionalId,
    professionalName: params.professionalName,
    createdAtLabel: params.createdAtLabel,
    quietHoursActive: params.quietHoursActive,
    status: 'enviado',
    noteSummary: params.noteSummary?.trim() || undefined,
  };
}
