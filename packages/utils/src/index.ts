export function formatDurationClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  const mm = String(minutes).padStart(2, '0');
  const ss = String(seconds).padStart(2, '0');
  if (hours > 0) {
    return `${String(hours).padStart(2, '0')}:${mm}:${ss}`;
  }
  return `${mm}:${ss}`;
}

export function formatCurrencyBRL(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}

export function formatRegistryMask(raw: string, role: 'Psicólogo(a)' | 'Psiquiatra'): string {
  const cleaned = raw.trim().toUpperCase();
  if (!cleaned) return '';
  if (cleaned.startsWith('CRP') || cleaned.startsWith('CRM')) return cleaned;
  const digits = cleaned.replace(/\D/g, '');
  if (!digits) return cleaned;
  if (role === 'Psicólogo(a)') {
    const region = digits.slice(0, 2);
    const num = digits.slice(2, 8);
    return num ? `CRP ${region}/${num}` : `CRP ${region}`;
  }
  return `CRM-SP ${digits.slice(0, 6)}`;
}

export function getInitials(name: string): string {
  return (
    name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('') || 'P'
  );
}
