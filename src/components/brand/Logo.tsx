import { brandParts } from '@/config/app';
import { cn } from '@/utils/format';

export function LogoMark({ size = 36, inverted = false }: { size?: number; inverted?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden>
      <rect width="48" height="48" rx="14" fill={inverted ? '#FFFFFF' : '#168447'} />
      <path d="M24 11v18M15 20h18" stroke={inverted ? '#168447' : '#FFFFFF'} strokeWidth="5" strokeLinecap="round" />
      <path d="M13 35.5c6.5 4 15.5 4 22 0" stroke={inverted ? '#1D4E89' : '#FFDF00'} strokeWidth="3.5" strokeLinecap="round" fill="none" />
    </svg>
  );
}

/** Logotipo: o nome vem de APP_CONFIG.name. */
export function Logo({ size = 36, className, inverted }: { size?: number; className?: string; inverted?: boolean }) {
  const { before, plus, after } = brandParts();
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <LogoMark size={size} inverted={inverted} />
      <span className={cn('font-display text-xl font-extrabold tracking-tight', inverted ? 'text-white' : 'text-ink')}>
        {before}
        {plus && <span className={inverted ? 'text-highlight' : 'text-brand'}>{plus}</span>}
        <span className="font-semibold">{after}</span>
      </span>
    </span>
  );
}
