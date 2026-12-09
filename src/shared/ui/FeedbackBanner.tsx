import React from 'react';
import { Check } from 'lucide-react';

export function FeedbackBanner({
  message,
  onClose,
}: {
  message: string | null;
  onClose: () => void;
}) {
  if (!message) return null;
  return (
    <div
      role="status"
      className="mb-5 px-4 py-3 rounded-2xl bg-[#141519] text-white text-sm flex items-center justify-between gap-3"
    >
      <span className="flex items-center gap-2">
        <Check className="w-4 h-4 text-[#B8F57B] shrink-0" />
        <span>{message}</span>
      </span>
      <button
        type="button"
        onClick={onClose}
        className="text-xs text-white/70 hover:text-white shrink-0"
      >
        Fechar
      </button>
    </div>
  );
}
