import { NavLink } from 'react-router-dom';
import { LockKeyhole } from 'lucide-react';
import { NAV_BY_ROLE } from './nav-items';
import type { Role } from '@/types';
import { cn } from '@/utils/format';

/**
 * Menu lateral. Paciente: verde (marca). Profissional e gestão: azul institucional,
 * para deixar claro em que área a pessoa está.
 */
export function Sidebar({
  role,
  badges = {},
  onNavigate,
}: {
  role: Role;
  badges?: Partial<Record<'pendingEvaluations', number>>;
  onNavigate?: () => void;
}) {
  const pro = role !== 'paciente';
  const sections = NAV_BY_ROLE[role];
  return (
    <nav
      aria-label={pro ? 'Menu do profissional' : 'Menu principal'}
      className={cn('on-dark flex h-full flex-col gap-1 px-4 py-5 text-white', pro ? 'bg-info-strong' : 'bg-brand-strong')}
    >
      {sections.map((sec, si) => (
        <div key={si} className={cn('flex flex-col gap-1', si > 0 && 'mt-5')}>
          {sec.title && (
            <p className={cn('mx-3 mb-2 text-xs font-bold uppercase tracking-[0.1em]', pro ? 'text-[#D5E1F0]' : 'text-[#CFE6D8]')}>
              {sec.title}
            </p>
          )}
          {sec.items.map((item) => {
            const badge = item.badgeKey ? badges[item.badgeKey] : undefined;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={onNavigate}
                className={({ isActive }) =>
                  cn(
                    'flex min-h-11 items-center gap-3 rounded-md px-3 text-[15px] transition-colors duration-150',
                    isActive
                      ? cn('font-bold shadow-[inset_3px_0_0_var(--color-highlight)]', pro ? 'bg-info' : 'bg-brand')
                      : 'hover:bg-white/10',
                  )
                }
              >
                <item.icon className="size-5 shrink-0" aria-hidden />
                <span className="flex-1">{item.label}</span>
                {!!badge && (
                  <span className="flex h-[22px] min-w-[22px] items-center justify-center rounded-full bg-highlight px-1.5 text-xs font-bold text-ink">
                    {badge}
                    <span className="sr-only"> pendentes</span>
                  </span>
                )}
              </NavLink>
            );
          })}
        </div>
      ))}

      <div className={cn('mt-6 rounded-lg p-3.5 text-[13px] leading-relaxed', pro ? 'bg-[#10305A] text-info-soft' : 'bg-[#0C4A2A] text-brand-soft')}>
        {pro ? (
          <>
            <p className="mb-1 flex items-center gap-1.5 font-bold text-white">
              <LockKeyhole className="size-3.5" aria-hidden /> Privacidade
            </p>
            As estatísticas usam só dados anonimizados e somados: sem nome, CPF, Cartão SUS ou anotações clínicas.
          </>
        ) : (
          <>
            <p className="mb-1 font-bold text-white">Modo demonstração</p>
            Login, Rede SUS, ajuda em crises e registro de acessos vêm da API. Os demais dados ainda são fictícios.
          </>
        )}
      </div>
    </nav>
  );
}
