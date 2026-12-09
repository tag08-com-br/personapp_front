import React from 'react';
import { Lock, Moon } from 'lucide-react';
import type { UserRole } from '@/src/entities';

interface SmartChatHeaderProps {
  activeRole: UserRole;
  outOfOffice: boolean;
  onToggleOutOfOffice: () => void;
}

export const SmartChatHeader = React.memo(function SmartChatHeader({
  activeRole,
  outOfOffice,
  onToggleOutOfOffice,
}: SmartChatHeaderProps) {
  const isProView = activeRole === 'profissional';

  return (
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white rounded-3xl border border-[#E6E8EF] px-5 py-4">
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="font-display font-bold text-lg sm:text-xl text-[#141519] tracking-tight">
            Chat Inteligente
          </h1>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-[#16A34A]">
            <Lock className="w-3.5 h-3.5" />
            <span>Criptografia ponta-a-ponta (E2E)</span>
          </span>
        </div>
        <p className="text-xs text-[#646874]">
          Canal clínico seguro que substitui o WhatsApp pessoal com limites terapêuticos claros.
        </p>
      </div>

      {isProView && (
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            role="switch"
            aria-checked={outOfOffice}
            data-testid="out-of-office-toggle"
            onClick={onToggleOutOfOffice}
            className={`px-3.5 py-2 rounded-full text-xs font-semibold inline-flex items-center gap-2 border transition-colors whitespace-nowrap ${
              outOfOffice
                ? 'bg-[#FFF7ED] border-[#FDBA74] text-[#9A3412]'
                : 'bg-white border-[#E6E8EF] text-[#4B4F5C] hover:border-[#141519] hover:text-[#141519]'
            }`}
          >
            <Moon className="w-3.5 h-3.5" />
            <span>Fora de Expediente: {outOfOffice ? 'Ativo' : 'Desligado'}</span>
          </button>
        </div>
      )}
    </div>
  );
});
