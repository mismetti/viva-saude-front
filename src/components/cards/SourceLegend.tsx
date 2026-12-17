import { ShieldCheck, Stethoscope, UserRound } from 'lucide-react';

/** Legenda dos três tipos de origem de um registro. */
export function SourceLegend() {
  const items = [
    { Icon: ShieldCheck, box: 'bg-brand-soft text-brand-strong', title: 'Fonte oficial', text: 'importado de sistemas do SUS' },
    { Icon: Stethoscope, box: 'bg-info-soft text-info', title: 'Profissional', text: 'registrado pela equipe de saúde' },
    { Icon: UserRound, box: 'bg-warning-soft text-warning border-[1.5px] border-dashed border-[#C99A3B]', title: 'Informado por você', text: 'não é registro oficial' },
  ];
  return (
    <div aria-label="Legenda de origem dos registros" role="group" className="flex flex-wrap gap-x-6 gap-y-3 rounded-lg border border-line bg-surface px-5 py-4 text-sm">
      {items.map(({ Icon, box, title, text }) => (
        <span key={title} className="flex items-center gap-2">
          <span className={`flex size-7 items-center justify-center rounded-md ${box}`} aria-hidden>
            <Icon className="size-4" />
          </span>
          <span>
            <strong>{title}</strong> — {text}
          </span>
        </span>
      ))}
    </div>
  );
}
