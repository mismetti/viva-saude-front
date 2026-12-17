import type { Bucket } from '@/services/analytics-service';
import { formatPercent } from '@/utils/format';

export interface Segment extends Bucket {
  color: string;
  /** Textura para a categoria que precisa de destaque sem depender só da cor. */
  textured?: boolean;
}

/** Barra 100% segmentada, com 2px de espaço entre partes, legenda e valores escritos. */
export function SegmentedBar({ segments, label }: { segments: Segment[]; label: string }) {
  const visible = segments.filter((s) => !s.suppressed && s.count > 0);
  const hidden = segments.filter((s) => s.suppressed);
  const sum = visible.reduce((a, s) => a + s.count, 0) || 1;
  const fill = (s: Segment) =>
    s.textured ? `repeating-linear-gradient(45deg, ${s.color} 0 6px, color-mix(in srgb, ${s.color} 72%, white) 6px 10px)` : s.color;
  const desc = visible.map((s) => `${s.label} ${formatPercent(s.count / sum)}`).join(', ');
  return (
    <div className="flex flex-col gap-3">
      <div role="img" aria-label={`${label}: ${desc}`} className="flex h-9 gap-[2px] overflow-hidden rounded-[10px]">
        {visible.map((s) => (
          <div key={s.label} style={{ flex: s.count, background: fill(s) }} title={`${s.label}: ${formatPercent(s.count / sum)}`} />
        ))}
      </div>
      <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm" aria-hidden>
        {visible.map((s) => (
          <li key={s.label} className="flex items-center gap-2">
            <span className="size-3.5 rounded" style={{ background: fill(s) }} />
            {s.label} <strong className="tabular">{formatPercent(s.count / sum)}</strong>
          </li>
        ))}
      </ul>
      {hidden.length > 0 && (
        <p className="text-[13px] text-muted">
          Não mostrado por ter poucas pessoas: {hidden.map((s) => s.label).join(', ')}. Os percentuais consideram só os demais grupos.
        </p>
      )}
    </div>
  );
}
