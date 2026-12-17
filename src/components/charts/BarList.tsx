import { Tooltip } from '@/components/ui/tooltip';
import { APP_CONFIG } from '@/config/app';
import type { Bucket } from '@/services/analytics-service';
import { formatNumber, formatPercent } from '@/utils/format';

/**
 * Barras horizontais de uma série (comparação de magnitude).
 * Grupos pequenos aparecem como “ocultado” (k-anonimato), nunca com o número.
 */
export function BarList({ data, color, total, label }: { data: Bucket[]; color: string; total?: number; label: string }) {
  const max = Math.max(1, ...data.filter((d) => !d.suppressed).map((d) => d.count));
  const sum = total ?? data.reduce((a, d) => a + d.count, 0);
  return (
    <ul aria-label={label} className="flex flex-col gap-3.5">
      {data.map((d) => (
        <li key={d.label} className="grid grid-cols-[minmax(110px,160px)_1fr_auto] items-center gap-3 text-[15px]">
          <span className="truncate" title={d.label}>{d.label}</span>
          <span className="h-[22px] rounded-md bg-canvas" aria-hidden>
            {!d.suppressed && (
              <Tooltip content={`${d.label}: ${formatNumber(d.count)} (${formatPercent(d.count / sum)})`}>
                <span className="block h-full rounded-r-[4px] rounded-l-sm transition-[width] duration-300" style={{ width: `${(d.count / max) * 100}%`, background: color }} />
              </Tooltip>
            )}
          </span>
          {d.suppressed ? (
            <span className="text-[13px] text-muted">ocultado (&lt; {APP_CONFIG.privacy.minGroupSize})</span>
          ) : (
            <strong className="tabular text-right">
              {formatNumber(d.count)} <span className="font-normal text-muted">· {formatPercent(d.count / sum)}</span>
            </strong>
          )}
        </li>
      ))}
    </ul>
  );
}
