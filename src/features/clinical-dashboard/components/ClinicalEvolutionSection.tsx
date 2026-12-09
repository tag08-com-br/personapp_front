import React, { useMemo, useState } from 'react';
import { Lock } from 'lucide-react';
import type { ClinicalNote } from '@/src/entities';
import { paginateItems } from '@/src/shared/api/memoryQueryCache';

interface ClinicalEvolutionSectionProps {
  notes: ClinicalNote[];
  onSaveNote: (title: string, content: string) => void;
  fullWidth?: boolean;
}

const NOTES_PAGE_SIZE = 4;

export const ClinicalEvolutionSection = React.memo(function ClinicalEvolutionSection({
  notes,
  onSaveNote,
  fullWidth = false,
}: ClinicalEvolutionSectionProps) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [visibleLimit, setVisibleLimit] = useState(NOTES_PAGE_SIZE);

  const page = useMemo(() => paginateItems(notes, visibleLimit), [notes, visibleLimit]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;
    onSaveNote(title, content);
    setTitle('');
    setContent('');
  };

  return (
    <section
      className={`${
        fullWidth ? 'xl:col-span-12' : 'xl:col-span-7'
      } bg-white rounded-3xl border border-[#E6E8EF] p-6 space-y-5`}
    >
      <h2 className="font-display font-bold text-base text-[#141519]">
        Evolução Clínica (Criptografada)
      </h2>

      <form onSubmit={handleSubmit} className="space-y-3 p-4 rounded-2xl bg-[#F7F7FA]">
        <input
          type="text"
          aria-label="Título da evolução"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Título da evolução (ex: Sessão #11 — Sono e limites)"
          className="w-full px-3.5 py-2.5 rounded-xl bg-white text-xs text-[#141519] focus:outline-none focus:ring-1 focus:ring-[#141519]"
        />
        <textarea
          rows={2}
          aria-label="Conteúdo da evolução clínica"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Registre observações clínicas reservadas ao prontuário..."
          className="w-full px-3.5 py-2.5 rounded-xl bg-white text-xs text-[#141519] focus:outline-none focus:ring-1 focus:ring-[#141519]"
        />
        <div className="flex justify-end">
          <button
            type="submit"
            className="px-4 py-2 rounded-full bg-[#141519] text-white text-xs font-medium hover:bg-[#2a2c34]"
          >
            Registrar no Prontuário
          </button>
        </div>
      </form>

      <div className="divide-y divide-[#F0F1F6]">
        {page.visibleItems.map((note) => (
          <article key={note.id} className="py-4 first:pt-0 last:pb-0 space-y-1.5">
            <div className="flex items-center justify-between text-xs text-[#646874]">
              <span className="font-mono tabular-nums">{note.dateLabel}</span>
              <span className="flex items-center gap-1 text-[#141519]">
                <Lock className="w-3 h-3" />
                <span>Sigilo clínico</span>
              </span>
            </div>
            <h3 className="font-display font-bold text-sm text-[#141519]">{note.title}</h3>
            <p className="text-xs text-[#646874] leading-relaxed">{note.content}</p>
          </article>
        ))}

        {page.hasMore && (
          <div className="pt-4">
            <button
              type="button"
              onClick={() => setVisibleLimit((prev) => prev + NOTES_PAGE_SIZE)}
              className="w-full py-2.5 rounded-full bg-[#F7F7FA] hover:bg-[#ECEEF4] text-xs font-medium text-[#141519] transition-colors"
            >
              Carregar mais evoluções ({page.remainingCount} restantes)
            </button>
          </div>
        )}
      </div>
    </section>
  );
});
