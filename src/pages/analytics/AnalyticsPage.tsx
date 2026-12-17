import { AccountIndicators } from '@/components/cards/AccountIndicators';
import { useState } from 'react';
import { LockKeyhole, Table2 } from 'lucide-react';
import { BarList } from '@/components/charts/BarList';
import { DemandLineChart } from '@/components/charts/DemandLineChart';
import { SegmentedBar } from '@/components/charts/SegmentedBar';
import { SERIES } from '@/components/charts/palette';
import { StatCard } from '@/components/cards/StatCard';
import { Button } from '@/components/ui/button';
import { DemoChip, ErrorState, Skeleton } from '@/components/ui/feedback';
import { Field, Select } from '@/components/ui/form';
import { Card, CardTitle, PageHeader } from '@/components/ui/page';
import { APP_CONFIG } from '@/config/app';
import { useUser } from '@/contexts/AuthContext';
import { STAT_CATEGORIES, STAT_MUNICIPALITIES } from '@/data/mock-statistics';
import { useAsync } from '@/hooks/useAsync';
import { analyticsService, type AnalyticsFilters } from '@/services/analytics-service';
import type { ServiceCategory } from '@/types';
import { formatMonth, formatNumber, formatPercent } from '@/utils/format';

/**
 * Estatísticas da rede — só para profissionais e gestão.
 * Fonte: avaliações de consulta anonimizadas (LGPD art. 12) e contagens agregadas.
 */
export function AnalyticsPage() {
  const user = useUser();
  const [filters, setFilters] = useState<AnalyticsFilters>({ months: 12, municipality: 'Todos', category: 'Todas' });
  const [table, setTable] = useState(false);
  const { data, loading, error, retry } = useAsync(() => analyticsService.summary(filters), [filters.months, filters.municipality, filters.category]);

  const outcomeColor: Record<string, string> = { Realizado: SERIES.green, 'Paciente faltou': SERIES.amber, Remarcado: SERIES.blue };

  return (
    <>
      <PageHeader
        crumbs={[{ label: user.role === 'gestor' ? 'Gestão da rede' : user.role === 'admin' ? 'Administração' : 'Área do profissional', to: user.role === 'profissional' ? '/profissional/agenda' : undefined }, { label: 'Estatísticas' }]}
        title="Estatísticas da rede"
        description="Construídas a partir das avaliações de consulta feitas pelos profissionais, depois de anonimizadas. Visível apenas para profissionais, gestores e pesquisadores."
        actions={<DemoChip>Dados fictícios e demonstrativos</DemoChip>}
      />

      <div role="note" className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-lg bg-info-soft px-5 py-3.5 text-sm">
        <span className="flex items-center gap-2">
          <LockKeyhole className="size-4 text-info" aria-hidden />
          <strong className="text-info">Fonte:</strong> {data ? formatNumber(data.evaluations) : '…'} avaliações de consultas, anonimizadas
          {!!data?.demoEvaluations && <span className="text-muted">(inclui {data.demoEvaluations} {data.demoEvaluations === 1 ? 'feita' : 'feitas'} nesta demonstração)</span>}
        </span>
        <span>Sem nome, CPF, Cartão SUS ou anotações — não são dados pessoais (LGPD art. 12)</span>
        <span>Grupos com menos de {APP_CONFIG.privacy.minGroupSize} registros são ocultados</span>
      </div>

      {user.permissions.includes('INDICATORS_READ') && <AccountIndicators />}

      <div className="flex flex-wrap items-end gap-3 rounded-xl border border-line bg-surface p-4 sm:p-5">
        <Field id="f-per" label="Período" className="flex-[1_1_180px]">
          <Select id="f-per" value={filters.months} onChange={(e) => setFilters((f) => ({ ...f, months: Number(e.target.value) }))}>
            <option value={12}>Últimos 12 meses</option>
            <option value={6}>Últimos 6 meses</option>
            <option value={3}>Últimos 3 meses</option>
          </Select>
        </Field>
        <Field id="f-mun" label="Município" className="flex-[1_1_180px]">
          <Select id="f-mun" value={filters.municipality} onChange={(e) => setFilters((f) => ({ ...f, municipality: e.target.value }))}>
            <option>Todos</option>
            {STAT_MUNICIPALITIES.map((m) => <option key={m}>{m}</option>)}
          </Select>
        </Field>
        <Field id="f-cat" label="Categoria de serviço" className="flex-[1_1_180px]">
          <Select id="f-cat" value={filters.category} onChange={(e) => setFilters((f) => ({ ...f, category: e.target.value as ServiceCategory | 'Todas' }))}>
            <option>Todas</option>
            {STAT_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </Select>
        </Field>
        <Button variant="ghost" onClick={() => setFilters({ months: 12, municipality: 'Todos', category: 'Todas' })}>Limpar filtros</Button>
      </div>

      {error && <ErrorState message={error} onRetry={retry} />}

      <div className="grid grid-cols-[repeat(auto-fit,minmax(210px,1fr))] gap-4" aria-busy={loading} aria-live="polite">
        {!data ? (
          Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-[118px] rounded-xl" />)
        ) : (
          <>
            <StatCard value={formatNumber(data.totalRequests)} label="solicitações" />
            <StatCard value={formatNumber(data.completed)} label="atendimentos realizados" hint={<span className="text-muted">{formatPercent(data.completionRate)} das solicitações</span>} />
            <StatCard value={formatNumber(data.pending)} label="solicitações pendentes" hint={<span className="text-warning">Aguardando regulação</span>} />
            <StatCard value={`${data.avgWait.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} dias`} label="espera média" hint={<span className="text-muted">Da solicitação ao atendimento</span>} />
          </>
        )}
      </div>

      <Card>
        <CardTitle
          action={
            <Button variant="ghost" size="sm" aria-pressed={table} icon={<Table2 className="size-4" aria-hidden />} onClick={() => setTable((t) => !t)}>
              {table ? 'Ver gráfico' : 'Ver como tabela'}
            </Button>
          }
        >
          Evolução mensal da demanda
        </CardTitle>
        {!data ? (
          <Skeleton className="h-[300px]" />
        ) : table ? (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-[15px]">
              <caption className="sr-only">Solicitações e atendimentos por mês</caption>
              <thead><tr className="text-[13px] text-muted"><th scope="col" className="px-3 py-2 text-left">Mês</th><th scope="col" className="px-3 py-2 text-right">Solicitações</th><th scope="col" className="px-3 py-2 text-right">Atendimentos</th></tr></thead>
              <tbody>
                {data.monthly.map((m) => (
                  <tr key={m.month} className="border-t border-[#EEF2EF]">
                    <th scope="row" className="px-3 py-2 text-left font-normal capitalize">{formatMonth(m.month)}</th>
                    <td className="tabular px-3 py-2 text-right">{formatNumber(m.requests)}</td>
                    <td className="tabular px-3 py-2 text-right">{formatNumber(m.completed)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <DemandLineChart data={data.monthly} />
        )}
      </Card>

      <div className="flex flex-wrap gap-5">
        <Card className="min-w-0 flex-[1_1_380px]">
          <CardTitle>Distribuição por município</CardTitle>
          {data ? <BarList label="Solicitações por município" data={data.byMunicipality} color={SERIES.blue} /> : <Skeleton className="h-32" />}
        </Card>
        <Card className="min-w-0 flex-[1_1_380px]">
          <CardTitle>Serviços mais procurados</CardTitle>
          {data ? <BarList label="Solicitações por serviço" data={data.byService} color={SERIES.green} total={data.totalRequests} /> : <Skeleton className="h-40" />}
        </Card>
      </div>

      <div className="flex flex-wrap gap-5">
        <Card className="min-w-0 flex-[1_1_380px]">
          <CardTitle>Desfecho das consultas avaliadas</CardTitle>
          <p className="-mt-1 mb-4 text-sm text-muted">Informado pelo profissional ao avaliar a consulta.</p>
          {data ? (
            <SegmentedBar label="Desfecho das consultas" segments={data.outcomes.map((o) => ({ ...o, color: outcomeColor[o.label] ?? SERIES.blue, textured: o.label === 'Paciente faltou' }))} />
          ) : <Skeleton className="h-20" />}
        </Card>
        <Card className="min-w-0 flex-[1_1_380px]">
          <CardTitle>Evolução percebida pelos profissionais</CardTitle>
          <p className="-mt-1 mb-4 text-sm text-muted">Consultas de saúde mental realizadas. Indicador do serviço, não de diagnóstico individual.</p>
          {!data ? (
            <Skeleton className="h-20" />
          ) : data.evolution.length === 0 ? (
            <p className="text-[15px] text-muted">Sem dados de saúde mental para este filtro.</p>
          ) : (
            <SegmentedBar
              label="Evolução percebida"
              segments={(['Melhora', 'Estável', 'Piora'] as const)
                .map((k) => data.evolution.find((e) => e.label === k))
                .filter((e): e is NonNullable<typeof e> => !!e)
                .map((e) => ({ ...e, color: e.label === 'Melhora' ? SERIES.green : e.label === 'Estável' ? SERIES.blue : SERIES.amber, textured: e.label === 'Piora' }))}
            />
          )}
          <p className="mt-4 text-[13px] leading-relaxed text-muted">
            Pesquisadores: estudos com dados pseudonimizados só dentro do órgão de pesquisa, em ambiente controlado, sem repasse a terceiros (LGPD art. 13). Exportação apenas de dados agregados.
          </p>
        </Card>
      </div>
    </>
  );
}
