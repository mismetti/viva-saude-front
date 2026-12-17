import type { ReactNode } from 'react';
import { AlertTriangle, CheckCircle2, Info, RefreshCw, SearchX } from 'lucide-react';
import { Button } from './button';
import { cn } from '@/utils/format';

/** Esqueleto estável: reserva o espaço do conteúdo (sem salto de layout). */
export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('skeleton rounded-md', className)} aria-hidden />;
}

export function LoadingBlock({ label = 'Carregando', rows = 3, className }: { label?: string; rows?: number; className?: string }) {
  return (
    <div role="status" aria-busy="true" aria-label={label} className={cn('flex flex-col gap-3', className)}>
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className={cn('h-20', i === 0 && 'h-24')} />
      ))}
      <span className="sr-only">{label}…</span>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
  icon,
}: {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border border-line bg-surface px-6 py-12 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-canvas text-muted" aria-hidden>
        {icon ?? <SearchX className="size-6" />}
      </span>
      <p className="text-[17px] font-bold">{title}</p>
      {description && <p className="max-w-md text-[15px] text-muted">{description}</p>}
      {action}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 rounded-lg border border-danger/25 bg-surface px-6 py-10 text-center">
      <AlertTriangle className="size-7 text-danger" aria-hidden />
      <p className="text-[17px] font-bold">Não foi possível carregar</p>
      <p className="text-[15px] text-muted">{message}</p>
      <Button variant="ghost" icon={<RefreshCw className="size-4" aria-hidden />} onClick={onRetry}>
        Tentar novamente
      </Button>
    </div>
  );
}

type NoticeTone = 'info' | 'warning' | 'success' | 'danger';
const noticeStyles: Record<NoticeTone, { box: string; icon: string; Icon: typeof Info }> = {
  info: { box: 'bg-info-soft', icon: 'text-info', Icon: Info },
  warning: { box: 'bg-warning-soft border border-[#F0D9A4]', icon: 'text-warning', Icon: AlertTriangle },
  success: { box: 'bg-brand-soft', icon: 'text-brand-strong', Icon: CheckCircle2 },
  danger: { box: 'bg-danger-soft', icon: 'text-danger', Icon: AlertTriangle },
};

/** Aviso em linha (role="note"). Use `live` para mensagens que surgem após uma ação. */
export function Notice({
  tone = 'info',
  title,
  children,
  live,
  className,
  icon,
}: {
  tone?: NoticeTone;
  title?: ReactNode;
  children?: ReactNode;
  live?: boolean;
  className?: string;
  icon?: ReactNode;
}) {
  const s = noticeStyles[tone];
  return (
    <div role={live ? 'status' : 'note'} className={cn('flex items-start gap-3 rounded-lg px-5 py-4 text-[15px] leading-relaxed', s.box, className)}>
      <span className={cn('mt-0.5 shrink-0', s.icon)} aria-hidden>
        {icon ?? <s.Icon className="size-5" />}
      </span>
      <div>
        {title && <p className={cn('font-bold', tone === 'info' ? 'text-info' : tone === 'warning' ? 'text-warning' : tone === 'success' ? 'text-brand-strong' : 'text-danger-strong')}>{title}</p>}
        {children}
      </div>
    </div>
  );
}

export function DemoChip({ children = 'Demonstração · dados fictícios' }: { children?: ReactNode }) {
  return (
    <span className="inline-flex whitespace-nowrap rounded-full bg-warning-soft px-3 py-1 text-[13px] font-bold text-warning">{children}</span>
  );
}
