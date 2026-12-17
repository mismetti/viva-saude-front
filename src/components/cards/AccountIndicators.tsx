import { Users } from 'lucide-react';
import { ErrorState, Skeleton } from '@/components/ui/feedback';
import { useAsync } from '@/hooks/useAsync';
import { indicatorService } from '@/services/analytics-service';
import { formatNumber } from '@/utils/format';

const ROLE_LABEL: Record<string, string> = {
  PACIENTE: 'Pacientes',
  PROFISSIONAL_SAUDE: 'Profissionais de saúde',
  GESTOR: 'Gestores',
  ADMIN: 'Administradores',
};

/** Indicadores de contas vindos da API (dados reais, agregados no servidor). */
export function AccountIndicators() {
  const { data, loading, error, retry } = useAsync(() => indicatorService.users(), []);
  const items = data ? [...data.activeUsersByRole, { ...data.newAccountsLast30Days, group: 'Novas contas (30 dias)' }] : [];

  return (
    <section aria-labelledby="acc-ind" className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="acc-ind" className="flex items-center gap-2 text-lg font-bold">
          <Users className="size-5 text-info" aria-hidden /> Contas na plataforma
        </h2>
        <span className="rounded-full bg-brand-soft px-3 py-1 text-[13px] font-bold text-brand-strong">Dados da API</span>
      </div>
      {error ? (
        <ErrorState message={error} onRetry={retry} />
      ) : loading || !data ? (
        <Skeleton className="h-20 rounded-lg" />
      ) : (
        <>
          <dl className="grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))] gap-3">
            {items.map((i) => (
              <div key={i.group} className="flex flex-col gap-1 rounded-lg bg-canvas p-4">
                <dt className="text-sm text-muted">{ROLE_LABEL[i.group] ?? i.group}</dt>
                <dd className="font-display text-2xl font-bold">{i.suppressed || i.count === null ? `< ${data.minGroupSize}` : formatNumber(i.count ?? 0)}</dd>
              </div>
            ))}
          </dl>
          <p className="text-[13px] text-muted">
            Contas ativas por perfil. Grupos com menos de {data.minGroupSize} contas aparecem como “&lt; {data.minGroupSize}”.
          </p>
        </>
      )}
    </section>
  );
}
