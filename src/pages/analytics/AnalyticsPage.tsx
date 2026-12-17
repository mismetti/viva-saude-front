import { useEffect, useState, type ReactNode } from 'react';
import { LockKeyhole, Table2 } from 'lucide-react';
import { AccountIndicators } from '@/components/cards/AccountIndicators';
import { StatCard } from '@/components/cards/StatCard';
import { BarList } from '@/components/charts/BarList';
import { DemandLineChart } from '@/components/charts/DemandLineChart';
import { SegmentedBar } from '@/components/charts/SegmentedBar';
import { SERIES } from '@/components/charts/palette';
import { Button } from '@/components/ui/button';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/feedback';
import { Field, Select } from '@/components/ui/form';
import { Card, CardTitle, PageHeader } from '@/components/ui/page';
import { useUser } from '@/contexts/AuthContext';
import { useAsync } from '@/hooks/useAsync';
import {
  AGE_BAND_LABEL,
  analyticsService,
  CATEGORY_LABEL,
  ENCOUNTER_TYPE_LABEL,
  PRIORITY_LABEL,
  REFERRAL_STATUS_LABEL,
  toBuckets,
  valueOf,
  type CountItem,
  type HealthFilters,
  type ServiceCategory,
} from '@/services/analytics-service';
import { formatMonth, formatNumber, formatPercent } from '@/utils/format';

const DEFAULT_FILTERS: HealthFilters = { months: 12, municipality: '', category: '' };

/**
 * Estatísticas da rede (profissionais e gestão), a partir do prontuário.
 * A API entrega só números agregados de dados anonimizados (LGPD art. 12) e oculta
 * grupos com poucas pessoas. Nada aqui identifica um paciente.
 */
export function AnalyticsPage() {
  const user = useUser();
  const [filters, setFilters] = useState<HealthFilters>(DEFAULT_FILTERS);
  const [table, setTable] = useState(false);
  const [municipalities, setMunicipalities] = useState<string[]>([]);
  const { data, error, retry } = useAsync(() => analyticsService.health(filters), [filters.months, filters.municipality, filters.category]);

  // A lista de municípios vem da primeira resposta e não muda com os filtros.
  useEffect(() => {
    if (data && !municipalities.length) setMunicipalities(data.municipalities);
  }, [data, municipalities.length]);

  const k = data?.minGroupSize ?? 10;
  const num = (i?: CountItem) => (!i ? '…' : valueOf(i) == null ? 'ocultado' : formatNumber(valueOf(i)!));
  const hiddenHint = <span className="text-muted">Oculto: menos de {k} pessoas</span>;
  const card = (i: CountItem, label: string, hint?: ReactNode) =>
    valueOf(i) == null ? <StatCard value="Oculto" label={label} hint={hiddenHint} /> : <StatCard value={num(i)} label={label} hint={hint} />;
  const s = data?.summary;
  const encountersTotal = s ? valueOf(s.encounters) ?? undefined : undefined;
  const empty = !!s && valueOf(s.encounters) === 0 && valueOf(s.referrals) === 0;

  return (
    <>
      <PageHeader
        crumbs={[
          {
            label: user.role === 'gestor' ? 'Gestão da rede' : user.role === 'admin' ? 'Administração' : 'Área do profissional',
            to: user.role === 'profissional' ? '/profissional/agenda' : undefined,
          },
          { label: 'Estatísticas' },
        ]}
        title="Estatísticas da rede"
        description="Atendimentos e encaminhamentos registrados no prontuário, anonimizados e somados pela API. Visível só para profissionais de saúde e gestão."
      />

      <div role="note" className="flex flex-col gap-1.5 rounded-lg bg-info-soft px-5 py-3.5 text-sm sm:flex-row sm:flex-wrap sm:gap-x-6">
        <span className="flex items-center gap-2">
          <LockKeyhole className="size-4 shrink-0 text-info" aria-hidden />
          <strong className="text-info">Dados anonimizados (LGPD art. 12)</strong>
        </span>
        <span>Sem nome, CPF, Cartão SUS, endereço, nome de profissional ou anotações. Datas por mês e idade por faixa.</span>
        <span>Grupos com menos de {k} pessoas aparecem como ocultos.</span>
        <span>Só registros oficiais (profissional, unidade ou sistema externo). Não entra o que o paciente informa nem registros excluídos.</span>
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
            <option value="">Todos</option>
            {municipalities.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </Select>
        </Field>
        <Field id="f-cat" label="Categoria de serviço" className="flex-[1_1_180px]">
          <Select id="f-cat" value={filters.category} onChange={(e) => setFilters((f) => ({ ...f, category: e.target.value as ServiceCategory | '' }))}>
            <option value="">Todas</option>
            {(Object.keys(CATEGORY_LABEL) as ServiceCategory[]).map((c) => (
              <option key={c} value={c}>
                {CATEGORY_LABEL[c]}
              </option>
            ))}
          </Select>
        </Field>
        <Button variant="ghost" onClick={() => setFilters(DEFAULT_FILTERS)}>
          Limpar filtros
        </Button>
      </div>

      {error && <ErrorState message={error} onRetry={retry} />}

      <div className="grid grid-cols-[repeat(auto-fit,minmax(210px,1fr))] gap-4" aria-busy={!data} aria-live="polite">
        {!s ? (
          Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-[118px] rounded-xl" />)
        ) : (
          <>
            {card(s.encounters, 'atendimentos')}
            {card(s.patientsAttended, 'pessoas atendidas', <span className="text-muted">Cada pessoa contada uma vez</span>)}
            {card(
              s.referrals,
              'encaminhamentos',
              s.referralConclusionRate != null ? <span className="text-muted">{formatPercent(s.referralConclusionRate)} concluídos</span> : undefined,
            )}
            {card(s.referralsOpen, 'encaminhamentos em aberto', <span className="text-warning">Solicitados ou agendados</span>)}
          </>
        )}
      </div>

      {empty && (
        <EmptyState
          icon={<LockKeyhole className="size-6" />}
          title="Nenhum registro neste recorte"
          description="Tente um período maior ou outro município."
        />
      )}

      <Card>
        <CardTitle
          action={
            <Button variant="ghost" size="sm" aria-pressed={table} icon={<Table2 className="size-4" aria-hidden />} onClick={() => setTable((t) => !t)}>
              {table ? 'Ver gráfico' : 'Ver como tabela'}
            </Button>
          }
        >
          Evolução mensal
        </CardTitle>
        {!data ? (
          <Skeleton className="h-[300px]" />
        ) : table ? (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-[15px]">
              <caption className="sr-only">Atendimentos e encaminhamentos por mês</caption>
              <thead>
                <tr className="text-[13px] text-muted">
                  <th scope="col" className="px-3 py-2 text-left">Mês</th>
                  <th scope="col" className="px-3 py-2 text-right">Atendimentos</th>
                  <th scope="col" className="px-3 py-2 text-right">Encaminhamentos</th>
                </tr>
              </thead>
              <tbody>
                {data.monthly.map((m) => (
                  <tr key={m.month} className="border-t border-[#EEF2EF]">
                    <th scope="row" className="px-3 py-2 text-left font-normal capitalize">{formatMonth(m.month)}</th>
                    <td className="tabular px-3 py-2 text-right">{num(m.encounters)}</td>
                    <td className="tabular px-3 py-2 text-right">{num(m.referrals)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <>
            <DemandLineChart data={data.monthly.map((m) => ({ month: m.month, encounters: valueOf(m.encounters), referrals: valueOf(m.referrals) }))} />
            {data.monthly.some((m) => m.encounters.suppressed || m.referrals.suppressed) && (
              <p className="mt-2 text-[13px] text-muted">Meses com poucas pessoas ficam em branco no gráfico.</p>
            )}
          </>
        )}
      </Card>

      <div className="flex flex-wrap gap-5">
        <Card className="min-w-0 flex-[1_1_380px]">
          <CardTitle>Atendimentos por categoria de serviço</CardTitle>
          {data ? (
            <SegmentedBar
              label="Atendimentos por categoria"
              segments={toBuckets(data.encountersByCategory, CATEGORY_LABEL, ['ATENCAO_BASICA', 'SAUDE_MENTAL', 'ESPECIALIDADES']).map((b) => ({
                ...b,
                color: b.label === CATEGORY_LABEL.SAUDE_MENTAL ? SERIES.blue : b.label === CATEGORY_LABEL.ATENCAO_BASICA ? SERIES.green : SERIES.amber,
                textured: b.label === CATEGORY_LABEL.ESPECIALIDADES,
              }))}
            />
          ) : (
            <Skeleton className="h-20" />
          )}
        </Card>
        <Card className="min-w-0 flex-[1_1_380px]">
          <CardTitle>Tipo de atendimento</CardTitle>
          {data ? (
            <BarList label="Atendimentos por tipo" data={toBuckets(data.encountersByType, ENCOUNTER_TYPE_LABEL)} color={SERIES.blue} total={encountersTotal} />
          ) : (
            <Skeleton className="h-32" />
          )}
        </Card>
      </div>

      <div className="flex flex-wrap gap-5">
        <Card className="min-w-0 flex-[1_1_380px]">
          <CardTitle>Especialidades mais atendidas</CardTitle>
          {data ? (
            <BarList label="Atendimentos por especialidade" data={toBuckets(data.encountersBySpecialty)} color={SERIES.green} total={encountersTotal} />
          ) : (
            <Skeleton className="h-40" />
          )}
        </Card>
        <Card className="min-w-0 flex-[1_1_380px]">
          <CardTitle>Atendimentos por município</CardTitle>
          <p className="-mt-1 mb-4 text-sm text-muted">Município da unidade que atendeu, não o endereço do paciente.</p>
          {data ? (
            <BarList label="Atendimentos por município" data={toBuckets(data.encountersByMunicipality)} color={SERIES.blue} total={encountersTotal} />
          ) : (
            <Skeleton className="h-32" />
          )}
        </Card>
      </div>

      <div className="flex flex-wrap gap-5">
        <Card className="min-w-0 flex-[1_1_380px]">
          <CardTitle>Situação dos encaminhamentos</CardTitle>
          {data ? (
            <SegmentedBar
              label="Encaminhamentos por situação"
              segments={toBuckets(data.referralsByStatus, REFERRAL_STATUS_LABEL, ['CONCLUIDO', 'AGENDADO', 'SOLICITADO', 'CANCELADO']).map((b) => ({
                ...b,
                color:
                  b.label === REFERRAL_STATUS_LABEL.CONCLUIDO ? SERIES.green : b.label === REFERRAL_STATUS_LABEL.CANCELADO ? SERIES.amber : SERIES.blue,
                textured: b.label === REFERRAL_STATUS_LABEL.SOLICITADO || b.label === REFERRAL_STATUS_LABEL.CANCELADO,
              }))}
            />
          ) : (
            <Skeleton className="h-20" />
          )}
        </Card>
        <Card className="min-w-0 flex-[1_1_380px]">
          <CardTitle>Prioridade dos encaminhamentos</CardTitle>
          {data ? (
            <BarList
              label="Encaminhamentos por prioridade"
              data={toBuckets(data.referralsByPriority, PRIORITY_LABEL, ['ROTINA', 'PRIORITARIO', 'URGENTE'])}
              color={SERIES.amber}
              total={valueOf(data.summary.referrals) ?? undefined}
            />
          ) : (
            <Skeleton className="h-32" />
          )}
        </Card>
      </div>

      <Card>
        <CardTitle>Pessoas atendidas por faixa etária</CardTitle>
        <p className="-mt-1 mb-4 text-sm text-muted">Idade na data do atendimento. A data de nascimento não sai do servidor.</p>
        {data ? (
          <BarList
            label="Pessoas atendidas por faixa etária"
            data={toBuckets(data.patientsByAgeBand, AGE_BAND_LABEL, Object.keys(AGE_BAND_LABEL))}
            color={SERIES.green}
            total={valueOf(data.summary.patientsAttended) ?? undefined}
          />
        ) : (
          <Skeleton className="h-40" />
        )}
        <p className="mt-5 text-[13px] leading-relaxed text-muted">
          Pesquisadores: estudos com dados pseudonimizados só dentro do órgão de pesquisa, em ambiente controlado, sem repasse a terceiros
          (LGPD art. 13). Daqui só saem dados agregados. Cada consulta a esta página fica registrada.
        </p>
      </Card>
    </>
  );
}
