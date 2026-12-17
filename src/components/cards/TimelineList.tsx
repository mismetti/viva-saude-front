import type { TimelineEntry } from '@/types';
import { SourceBadge, VerificationBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn, formatDateShort } from '@/utils/format';

const dot: Record<TimelineEntry['source'], string> = {
  oficial: 'bg-brand',
  profissional: 'bg-info',
  paciente: 'border-[2.5px] border-dashed border-warning bg-surface',
};

/** Linha do tempo cronológica. Cada item mostra nome, data, categoria, origem e verificação. */
export function TimelineList({
  entries,
  onOpen,
  compact,
}: {
  entries: TimelineEntry[];
  onOpen?: (e: TimelineEntry) => void;
  compact?: boolean;
}) {
  return (
    <ol className="flex flex-col">
      {entries.map((e, i) => {
        const [day, month, year] = formatDateShort(e.date).split(' ');
        return (
          <li key={e.id} className={cn('flex gap-4', compact ? 'py-3.5' : 'py-4', i > 0 && 'border-t border-[#EEF2EF]')}>
            <time dateTime={e.date} className="flex w-[72px] shrink-0 flex-col leading-tight sm:w-[88px]">
              <strong className="text-[15px]">
                {day} {month}
              </strong>
              <span className="text-[13px] text-muted">{year}</span>
            </time>
            <span aria-hidden className="flex flex-col items-center pt-1">
              <span className={cn('size-3.5 rounded-full', dot[e.source])} />
              {!compact && <span className="mt-1.5 w-0.5 flex-1 bg-line" />}
            </span>
            <div className="flex min-w-0 flex-1 flex-wrap items-start justify-between gap-3">
              <div className="flex min-w-0 flex-[1_1_280px] flex-col gap-1.5">
                <strong className="text-base">{e.title}</strong>
                <span className="text-sm text-muted">
                  {e.category} · {e.origin}
                </span>
                <span className="flex flex-wrap gap-2">
                  <SourceBadge source={e.source} />
                  {!compact && <VerificationBadge value={e.verification} />}
                </span>
              </div>
              {onOpen && (
                <Button variant="ghost" size="sm" onClick={() => onOpen(e)} aria-label={`Ver detalhes: ${e.title}`}>
                  Ver detalhes
                </Button>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
