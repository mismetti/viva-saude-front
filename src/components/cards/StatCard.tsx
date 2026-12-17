import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/utils/format';

/** Indicador numérico. Com `to`, vira atalho para a página relacionada. */
export function StatCard({
  icon: Icon,
  value,
  label,
  to,
  tone = 'brand',
  hint,
}: {
  icon?: LucideIcon;
  value: ReactNode;
  label: string;
  to?: string;
  tone?: 'brand' | 'info' | 'highlight';
  hint?: ReactNode;
}) {
  const body = (
    <>
      {Icon && (
        <span
          className={cn(
            'flex size-10 items-center justify-center rounded-lg',
            tone === 'brand' ? 'bg-brand-soft text-brand-strong' : tone === 'info' ? 'bg-info-soft text-info' : 'bg-surface text-ink',
          )}
          aria-hidden
        >
          <Icon className="size-5" />
        </span>
      )}
      <span className="flex flex-wrap items-baseline gap-x-2">
        <strong className="tabular font-display text-[32px] leading-tight">{value}</strong>
        <span className="text-[15px] text-muted">{label}</span>
      </span>
      {hint && <span className="text-[13px]">{hint}</span>}
    </>
  );
  const cls = cn(
    'flex flex-col gap-3 rounded-xl border p-5',
    tone === 'highlight' ? 'border-[#F0E2A8] bg-highlight-soft' : 'border-line bg-surface',
  );
  return to ? (
    <Link to={to} className={cn(cls, 'transition-[border-color,transform] duration-200 hover:-translate-y-0.5 hover:border-line-strong')}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}
