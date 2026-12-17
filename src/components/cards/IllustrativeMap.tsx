import type { HealthUnit } from '@/types';
import { cn } from '@/utils/format';

/**
 * Mapa ilustrativo (sem serviço externo de mapas): posições aproximadas,
 * apenas para demonstração. Os marcadores são botões acessíveis.
 */
export function IllustrativeMap({
  units,
  selectedId,
  onSelect,
}: {
  units: (HealthUnit & { number: number })[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      <div
        className="relative h-[clamp(320px,52vh,520px)] overflow-hidden rounded-xl border border-[#D5E1F0] bg-[#EEF3EF]"
        style={{
          backgroundImage: 'linear-gradient(#fff 3px, transparent 3px), linear-gradient(90deg, #fff 3px, transparent 3px)',
          backgroundSize: '96px 84px',
        }}
      >
        <div aria-hidden className="absolute -left-[10%] top-[58%] h-[34px] w-[130%] -rotate-12 bg-[#CFE0F2]" />
        <div aria-hidden className="absolute left-[8%] top-[12%] h-[22%] w-[28%] rounded-3xl bg-[#DCEFE3]" />
        {units.map((u) => {
          const on = u.id === selectedId;
          return (
            <button
              key={u.id}
              onClick={() => onSelect(u.id)}
              aria-label={`${u.number}. ${u.name}`}
              aria-pressed={on}
              style={{ left: `${u.map.x}%`, top: `${u.map.y}%` }}
              className={cn(
                'absolute flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full font-bold shadow-[0_2px_8px_rgba(16,30,22,0.2)] transition-transform duration-200 hover:scale-110',
                on ? 'z-10 size-11 border-[3px] border-highlight bg-brand text-white' : 'size-9 border-2 border-brand bg-white text-brand-strong',
              )}
            >
              {u.number}
            </button>
          );
        })}
      </div>
      <p className="text-[13px] text-muted">Mapa ilustrativo, com posições aproximadas, apenas para demonstração.</p>
    </div>
  );
}
