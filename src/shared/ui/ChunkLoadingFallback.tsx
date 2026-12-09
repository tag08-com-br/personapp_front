import React from 'react';

export const ChunkLoadingFallback = React.memo(function ChunkLoadingFallback({
  label = 'Carregando módulo...',
  compact = false,
}: {
  label?: string;
  compact?: boolean;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`${
        compact ? 'py-8' : 'min-h-[42vh]'
      } w-full flex items-center justify-center px-4`}
    >
      <div className="px-5 py-3 rounded-full bg-white border border-[#E6E8EF] text-xs font-medium text-[#646874] flex items-center gap-2.5">
        <span
          className="w-2 h-2 rounded-full bg-[#A894F9] animate-pulse"
          aria-hidden="true"
        />
        <span>{label}</span>
      </div>
    </div>
  );
});
