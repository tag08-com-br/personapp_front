import React, { useMemo, useRef, useState } from 'react';
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Lock,
  Mic,
  Plus,
  Search,
  Share2,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import {
  composeDiaryNoteContent,
  extractDiaryTitleAndBody,
  groupDiaryNotesByBucket,
} from '@/packages/core/src/index';
import type {
  ConfidentialDiaryNote,
  MoodKey,
  ProfessionalLink,
  ProfessionalProfile,
} from '@/src/entities';
import { usePersonappData } from '@/src/app/PersonappContext';
import { MinimalAudioPlayer } from '@/src/features/therapeutic-activities/components/MinimalAudioPlayer';
import { MinimalAudioRecorder } from '@/src/features/therapeutic-activities/components/MinimalAudioRecorder';
import { readImageFileAsPhotoData } from '@/src/features/therapeutic-activities/services/mediaCaptureService';
import { MOOD_META, MoodMascot } from '@/src/shared/ui';

const DIARY_MOODS: MoodKey[] = ['feliz', 'calmo', 'ansioso', 'cansado', 'irritado', 'triste'];

export function ConfidentialDiaryView({
  onNotify,
}: {
  onNotify?: (msg: string) => void;
}) {
  const {
    state,
    createDiaryNote,
    updateDiaryNote,
    deleteDiaryNote,
    toggleShareDiaryNoteWithProfessional,
  } = usePersonappData();

  const patientNotes = useMemo(
    () => state.diaryNotes.filter((n) => n.patientId === state.patient.id),
    [state.diaryNotes, state.patient.id],
  );

  // Strict 2-Level Flow (Master List -> Full-Card Paper Editor) on all screen sizes
  const [viewMode, setViewMode] = useState<'list' | 'editor'>('list');
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(
    () => patientNotes[0]?.id ?? null,
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [shareMenuOpen, setShareMenuOpen] = useState(false);
  const [showVoiceRecorder, setShowVoiceRecorder] = useState(false);

  const bodyTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  const groupedSections = useMemo(
    () => groupDiaryNotesByBucket(state.diaryNotes, state.patient.id, searchQuery),
    [state.diaryNotes, state.patient.id, searchQuery],
  );

  const activeNote: ConfidentialDiaryNote | undefined = useMemo(() => {
    const match = patientNotes.find((n) => n.id === selectedNoteId);
    return match ?? patientNotes[0];
  }, [patientNotes, selectedNoteId]);

  const activeLinks = useMemo(
    () => state.links.filter((l) => l.status === 'ativo'),
    [state.links],
  );

  const getProfessionalById = (id: string): ProfessionalProfile | undefined =>
    state.professionals.find((p) => p.id === id);

  const parsedContent = useMemo(
    () => extractDiaryTitleAndBody(activeNote?.content ?? ''),
    [activeNote?.content],
  );

  const handleCreateNote = () => {
    const newId = createDiaryNote();
    setSelectedNoteId(newId);
    setShareMenuOpen(false);
    setShowVoiceRecorder(false);
    setViewMode('editor');
  };

  const handleSelectNote = (noteId: string) => {
    setSelectedNoteId(noteId);
    setShareMenuOpen(false);
    setShowVoiceRecorder(false);
    setViewMode('editor');
  };

  const handleBackToList = () => {
    setShareMenuOpen(false);
    setShowVoiceRecorder(false);
    setViewMode('list');
  };

  const handleTitleChange = (nextTitle: string) => {
    if (!activeNote) return;
    const composed = composeDiaryNoteContent(nextTitle, parsedContent.body);
    updateDiaryNote(activeNote.id, { content: composed });
  };

  const handleBodyChange = (nextBody: string) => {
    if (!activeNote) return;
    const rawFirst = activeNote.content.split('\n')[0] ?? '';
    const composed = composeDiaryNoteContent(rawFirst, nextBody);
    updateDiaryNote(activeNote.id, { content: composed });
  };

  const handleDeleteActiveNote = () => {
    if (!activeNote) return;
    const remaining = patientNotes.filter((n) => n.id !== activeNote.id);
    deleteDiaryNote(activeNote.id);
    setSelectedNoteId(remaining[0]?.id ?? null);
    setViewMode('list');
    setShareMenuOpen(false);
    onNotify?.('Nota removida do seu Diário Confidente.');
  };

  const handleToggleShare = (proId: string, link: ProfessionalLink) => {
    if (!activeNote) return;
    const pro = getProfessionalById(proId);
    const wasShared = activeNote.sharedWithProfessionalIds.includes(proId);
    toggleShareDiaryNoteWithProfessional(activeNote.id, proId);
    if (!wasShared) {
      if (!link.permissions.shareSharedDiaryEntries) {
        onNotify?.(
          `Nota marcada para ${pro?.name ?? 'profissional'}, mas o escopo "Notas compartilhadas do Diário" está desligado em Privacidade & Vínculos.`,
        );
      } else {
        onNotify?.(
          `Apenas esta nota foi compartilhada com ${pro?.name ?? 'seu profissional'}. Todas as outras continuam privadas.`,
        );
      }
    } else {
      onNotify?.(`Compartilhamento desta nota com ${pro?.name ?? 'profissional'} revogado.`);
    }
  };

  const handlePhotoSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeNote) return;
    try {
      const photo = await readImageFileAsPhotoData(file);
      updateDiaryNote(activeNote.id, { photo });
      onNotify?.('Foto anexada com sigilo à sua nota.');
    } catch {
      onNotify?.('Não foi possível ler a imagem selecionada.');
    } finally {
      e.target.value = '';
    }
  };

  const sharedProNames = useMemo(() => {
    if (!activeNote) return [];
    return activeNote.sharedWithProfessionalIds
      .map((id) => getProfessionalById(id)?.name)
      .filter((n): n is string => Boolean(n));
  }, [activeNote, state.professionals]);

  return (
    <section
      aria-label="Diário Confidente do Paciente"
      data-testid="confidential-diary-view"
      className="bg-white rounded-3xl border border-[#E6E8EF] overflow-hidden min-h-[540px] flex flex-col"
    >
      {viewMode === 'list' ? (
        /* LEVEL 1: Apple Notes-style Running List (Single Surface, zero bordered sub-cards) */
        <div className="flex flex-col flex-1">
          <div className="px-6 py-5 border-b border-[#F0F1F6] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-display font-bold text-xl text-[#141519]">
                Diário Confidente
              </h2>
              <p className="text-xs text-[#646874] flex items-center gap-1.5 mt-1">
                <Lock className="w-3.5 h-3.5 text-[#1E4610] shrink-0" />
                <span>
                  Privado por padrão · Só você lê ({patientNotes.length} {patientNotes.length === 1 ? 'nota' : 'notas'})
                </span>
              </p>
            </div>

            <div className="flex items-center gap-2.5 flex-wrap sm:flex-nowrap">
              <div className="relative flex-1 sm:w-64">
                <Search className="w-4 h-4 text-[#646874] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar nas suas notas..."
                  aria-label="Buscar nas notas do Diário Confidente"
                  data-testid="diary-search-input"
                  className="w-full pl-9 pr-3.5 py-2.5 rounded-full bg-[#F7F7FA] text-xs text-[#141519] placeholder:text-[#646874] focus:outline-none focus:ring-1 focus:ring-[#141519]"
                />
              </div>

              <button
                type="button"
                onClick={handleCreateNote}
                data-testid="diary-new-note-btn"
                className="px-4 py-2.5 rounded-full bg-[#141519] text-white text-xs font-semibold hover:bg-[#2a2c34] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap min-h-[40px] shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Nova Nota</span>
              </button>
            </div>
          </div>

          <div className="flex-1 divide-y divide-[#F0F1F6]">
            {groupedSections.length === 0 ? (
              <div className="p-10 text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-[#F7F7FA] flex items-center justify-center mx-auto">
                  <Lock className="w-5 h-5 text-[#141519]" />
                </div>
                <p className="font-display font-bold text-base text-[#141519]">
                  Nenhuma nota encontrada
                </p>
                <p className="text-xs text-[#646874] max-w-sm mx-auto">
                  Toque em &ldquo;Nova Nota&rdquo; para registrar um pensamento livremente. Tudo nasce privado.
                </p>
              </div>
            ) : (
              groupedSections.map((section) => (
                <div key={section.bucket}>
                  <div className="px-6 py-2.5 bg-[#FAFAFC] border-b border-[#F0F1F6]">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-[#646874]">
                      {section.label}
                    </p>
                  </div>

                  <div className="divide-y divide-[#F0F1F6]">
                    {section.notes.map((note) => {
                      const parsed = extractDiaryTitleAndBody(note.content);
                      const isShared = note.sharedWithProfessionalIds.length > 0;
                      return (
                        <button
                          key={note.id}
                          type="button"
                          onClick={() => handleSelectNote(note.id)}
                          data-testid={`diary-note-item-${note.id}`}
                          className="w-full text-left px-6 py-4 hover:bg-[#F7F7FA] transition-colors flex items-center justify-between gap-4"
                        >
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex items-center gap-2">
                              <p className="font-display font-bold text-sm sm:text-base text-[#141519] truncate">
                                {parsed.title}
                              </p>
                              {isShared ? (
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#5B3FD6] shrink-0">
                                  <Share2 className="w-3 h-3" />
                                  <span>Compartilhada</span>
                                </span>
                              ) : (
                                <Lock
                                  aria-label="Nota privada"
                                  className="w-3.5 h-3.5 text-[#9DA3B2] shrink-0"
                                />
                              )}
                            </div>

                            <p className="text-xs sm:text-sm text-[#646874] truncate">
                              {parsed.preview}
                            </p>

                            <div className="flex items-center gap-3 text-[11px] text-[#646874]">
                              <span className="font-mono tabular-nums">{note.updatedAtLabel}</span>
                              {note.mood && (
                                <span className="inline-flex items-center gap-1 font-medium text-[#141519]">
                                  <MoodMascot mood={note.mood} size={16} />
                                  <span>{MOOD_META[note.mood].label}</span>
                                </span>
                              )}
                              {note.audio && <span>· Áudio anexado</span>}
                              {note.photo && <span>· Foto anexada</span>}
                            </div>
                          </div>

                          <ChevronRight className="w-4 h-4 text-[#9DA3B2] shrink-0" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      ) : !activeNote ? (
        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#F7F7FA] flex items-center justify-center">
            <Lock className="w-5 h-5 text-[#141519]" />
          </div>
          <h3 className="font-display font-bold text-base text-[#141519]">
            Seu caderno confidencial está pronto
          </h3>
          <button
            type="button"
            onClick={handleCreateNote}
            className="px-4 py-2.5 rounded-full bg-[#141519] text-white text-xs font-semibold hover:bg-[#2a2c34] transition-colors inline-flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Criar primeira nota</span>
          </button>
        </div>
      ) : (
        /* LEVEL 2: Full-Card Clean Paper Sheet with ← Notas always visible at top */
        <div className="flex flex-col flex-1">
          <div className="px-5 sm:px-6 py-3.5 border-b border-[#F0F1F6] flex flex-wrap items-center justify-between gap-3 relative">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={handleBackToList}
                data-testid="diary-back-to-list-btn"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#F7F7FA] hover:bg-[#ECEEF4] text-xs font-semibold text-[#141519] transition-colors shrink-0 whitespace-nowrap"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Notas</span>
              </button>

              <span
                data-testid="diary-privacy-status"
                className={`inline-flex items-center gap-1.5 text-xs font-medium min-w-0 ${
                  sharedProNames.length > 0 ? 'text-[#5B3FD6]' : 'text-[#1E4610]'
                }`}
              >
                {sharedProNames.length > 0 ? (
                  <>
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">
                      Compartilhada apenas com {sharedProNames.join(', ')}
                    </span>
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5 shrink-0" />
                    <span>Privado · Só você tem acesso</span>
                  </>
                )}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShareMenuOpen((prev) => !prev)}
                data-testid="diary-share-note-btn"
                aria-expanded={shareMenuOpen}
                className={`px-3.5 py-2 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap min-h-[38px] ${
                  sharedProNames.length > 0
                    ? 'bg-[#EFECFF] text-[#2D205F]'
                    : 'bg-[#F7F7FA] text-[#141519] hover:bg-[#ECEEF4]'
                }`}
              >
                <Share2 className="w-3.5 h-3.5 shrink-0" />
                <span>Compartilhar apenas esta nota</span>
              </button>

              <button
                type="button"
                onClick={handleDeleteActiveNote}
                aria-label="Excluir esta nota"
                title="Excluir nota"
                className="w-9 h-9 rounded-full bg-[#F7F7FA] text-[#646874] hover:text-[#DC2626] hover:bg-[#FEF2F2] flex items-center justify-center transition-colors shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Unitary Share Popover */}
            {shareMenuOpen && (
              <div
                role="dialog"
                aria-label="Escolher profissional para compartilhar apenas esta nota"
                data-testid="diary-share-popover"
                className="absolute right-4 top-14 z-30 w-80 max-w-[calc(100vw-2rem)] rounded-3xl bg-white border border-[#E6E8EF] shadow-xl overflow-hidden"
              >
                <div className="px-4 py-3.5 border-b border-[#F0F1F6] flex items-start justify-between gap-2">
                  <div>
                    <p className="font-display font-bold text-xs text-[#141519]">
                      Compartilhamento Pontual (IF-06)
                    </p>
                    <p className="text-[11px] text-[#646874] mt-0.5 leading-snug">
                      Apenas esta nota ficará visível no prontuário do profissional escolhido.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShareMenuOpen(false)}
                    aria-label="Fechar opções de compartilhamento"
                    className="text-[#646874] hover:text-[#141519]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {activeLinks.length === 0 ? (
                  <p className="p-4 text-xs text-[#646874]">
                    Você não possui vínculos profissionais ativos no momento.
                  </p>
                ) : (
                  <div className="divide-y divide-[#F0F1F6]">
                    {activeLinks.map((link) => {
                      const pro = getProfessionalById(link.professionalId);
                      if (!pro) return null;
                      const checked = activeNote.sharedWithProfessionalIds.includes(pro.id);
                      const scopeEnabled = link.permissions.shareSharedDiaryEntries;
                      return (
                        <button
                          key={pro.id}
                          type="button"
                          onClick={() => handleToggleShare(pro.id, link)}
                          data-testid={`diary-share-pro-${pro.id}`}
                          aria-pressed={checked}
                          className={`w-full text-left px-4 py-3 transition-colors flex items-start justify-between gap-2 ${
                            checked ? 'bg-[#EFECFF]/70' : 'bg-white hover:bg-[#F7F7FA]'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#141519] truncate">
                              {pro.name}
                            </p>
                            <p className="text-[11px] text-[#646874]">
                              {pro.role} · {pro.registryCode}
                            </p>
                            {!scopeEnabled && (
                              <p className="text-[10px] text-[#9A3412] mt-1">
                                Escopo de Diário pausado em Privacidade &amp; Vínculos
                              </p>
                            )}
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold shrink-0 ${
                              checked
                                ? 'bg-[#5B3FD6] text-white'
                                : 'bg-[#F7F7FA] text-[#646874]'
                            }`}
                          >
                            {checked ? 'Compartilhada' : 'Privada'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Subtle Emotion Selector */}
          <div className="px-6 py-2.5 border-b border-[#F5F6FA] flex items-center gap-2 overflow-x-auto">
            <span className="text-[11px] text-[#646874] shrink-0">Como me sinto:</span>
            {DIARY_MOODS.map((mood) => {
              const active = activeNote.mood === mood;
              return (
                <button
                  key={mood}
                  type="button"
                  onClick={() =>
                    updateDiaryNote(activeNote.id, {
                      mood: active ? undefined : mood,
                    })
                  }
                  aria-pressed={active}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-medium inline-flex items-center gap-1.5 shrink-0 transition-colors ${
                    active
                      ? 'bg-[#141519] text-white'
                      : 'bg-[#F7F7FA] text-[#4B4F5C] hover:bg-[#ECEEF4]'
                  }`}
                >
                  <MoodMascot mood={mood} size={18} />
                  <span>{MOOD_META[mood].label}</span>
                </button>
              );
            })}
          </div>

          {/* Clean Apple Notes Paper Body */}
          <div className="flex-1 p-6 sm:p-8 max-w-3xl w-full mx-auto flex flex-col gap-3">
            <div className="flex items-center justify-between text-[11px] font-mono text-[#9DA3B2] tabular-nums">
              <span>{activeNote.updatedAtLabel}</span>
              <span>Salvamento automático local</span>
            </div>

            <input
              type="text"
              value={activeNote.content.split('\n')[0] ?? ''}
              onChange={(e) => handleTitleChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  bodyTextareaRef.current?.focus();
                }
              }}
              placeholder="Título da nota..."
              aria-label="Título da nota (primeira linha)"
              data-testid="diary-title-input"
              className="w-full font-display font-bold text-2xl sm:text-3xl text-[#141519] placeholder:text-[#9DA3B2] bg-transparent border-none focus:outline-none"
            />

            <textarea
              ref={bodyTextareaRef}
              value={parsedContent.body}
              onChange={(e) => handleBodyChange(e.target.value)}
              placeholder="Comece a escrever livremente o que está na sua mente..."
              aria-label="Corpo livre da nota do diário"
              data-testid="diary-body-textarea"
              rows={10}
              className="w-full flex-1 min-h-[240px] text-sm sm:text-base text-[#141519] placeholder:text-[#9DA3B2] bg-transparent border-none focus:outline-none resize-none leading-relaxed"
            />

            {/* Multimodal Attachments (Borderless soft blocks) */}
            {activeNote.audio && (
              <div className="rounded-2xl bg-[#F7F7FA] p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-[#141519]">
                    Nota de voz anexada
                  </span>
                  <button
                    type="button"
                    onClick={() => updateDiaryNote(activeNote.id, { audio: undefined })}
                    className="text-[11px] text-[#DC2626] hover:underline"
                  >
                    Remover áudio
                  </button>
                </div>
                <MinimalAudioPlayer audio={activeNote.audio} />
              </div>
            )}

            {activeNote.photo && (
              <div className="rounded-2xl bg-[#F7F7FA] p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-[#141519]">
                    Foto anexada · {activeNote.photo.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => updateDiaryNote(activeNote.id, { photo: undefined })}
                    className="text-[11px] text-[#DC2626] hover:underline"
                  >
                    Remover foto
                  </button>
                </div>
                <img
                  src={activeNote.photo.dataUrl}
                  alt={activeNote.photo.caption ?? 'Registro anexado pelo paciente'}
                  referrerPolicy="no-referrer"
                  className="max-h-56 rounded-xl object-contain bg-white"
                />
              </div>
            )}

            {showVoiceRecorder && (
              <div data-testid="diary-voice-recorder-box">
                <MinimalAudioRecorder
                  blockTitle={parsedContent.title || 'Nota de voz do Diário'}
                  value={activeNote.audio}
                  onChange={(nextAudio) => {
                    updateDiaryNote(activeNote.id, { audio: nextAudio });
                    if (nextAudio) {
                      setShowVoiceRecorder(false);
                      onNotify?.('Nota de voz salva no seu Diário Confidente.');
                    }
                  }}
                />
              </div>
            )}
          </div>

          {/* Minimalist Multimodal Footer */}
          <div className="px-6 py-3.5 border-t border-[#F0F1F6] bg-[#FAFAFC] flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowVoiceRecorder((prev) => !prev)}
                data-testid="diary-voice-toggle-btn"
                className={`px-3.5 py-2 rounded-full text-xs font-medium inline-flex items-center gap-1.5 transition-colors min-h-[40px] ${
                  showVoiceRecorder
                    ? 'bg-[#141519] text-white'
                    : 'bg-white text-[#141519] hover:bg-[#ECEEF4]'
                }`}
              >
                <Mic className="w-3.5 h-3.5" />
                <span>{activeNote.audio ? 'Regravar voz' : 'Nota de voz rápida'}</span>
              </button>

              <input
                ref={photoInputRef}
                type="file"
                accept="image/*"
                onChange={handlePhotoSelected}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => photoInputRef.current?.click()}
                data-testid="diary-attach-photo-btn"
                className="px-3.5 py-2 rounded-full bg-white text-[#141519] text-xs font-medium hover:bg-[#ECEEF4] transition-colors inline-flex items-center gap-1.5 min-h-[40px]"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Anexar foto</span>
              </button>
            </div>

            <span className="text-[11px] text-[#646874]">
              Notas não compartilhadas nunca aparecem ao profissional
            </span>
          </div>
        </div>
      )}
    </section>
  );
}
