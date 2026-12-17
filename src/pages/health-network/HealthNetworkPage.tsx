import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Clock, MapPin, Phone } from 'lucide-react';
import { IllustrativeMap } from '@/components/cards/IllustrativeMap';
import { Badge, type BadgeTone } from '@/components/ui/badge';
import { Button, buttonClasses } from '@/components/ui/button';
import { DemoChip, EmptyState, ErrorState, LoadingBlock } from '@/components/ui/feedback';
import { ChoiceGroup, Field, Input, Select } from '@/components/ui/form';
import { PageHeader } from '@/components/ui/page';
import { useAuth } from '@/contexts/AuthContext';
import { mockHealthUnits, UNIT_TYPES } from '@/data/mock-health-units';
import { useAsync } from '@/hooks/useAsync';
import { networkService } from '@/services/network-service';
import type { UnitType } from '@/types';
import { cn, normalize } from '@/utils/format';

const TYPE_TONE: Record<UnitType, BadgeTone> = { UBS: 'brand', CAPS: 'info', 'CAPS AD': 'info', 'CAPS IJ': 'info', UPA: 'danger', Hospital: 'neutral' };
const TYPES = ['Todos', ...UNIT_TYPES] as const;
type TypeFilter = (typeof TYPES)[number];

export function HealthNetworkPage() {
  const { user } = useAuth();
  const [params] = useSearchParams();
  const { data, loading, error, retry } = useAsync(() => networkService.units(), []);
  const [q, setQ] = useState('');
  const [mun, setMun] = useState('Todos');
  const [type, setType] = useState<TypeFilter>((TYPES as readonly string[]).includes(params.get('tipo') ?? '') ? (params.get('tipo') as TypeFilter) : 'Todos');
  const [selected, setSelected] = useState<string | null>(params.get('unidade'));

  const numbered = useMemo(() => (data ?? []).map((u, i) => ({ ...u, number: i + 1 })), [data]);
  const municipalities = useMemo(() => [...new Set((data ?? []).map((u) => u.municipality))].sort(), [data]);

  // Links antigos (busca, atendimentos) usam ids fictícios: acha a unidade real pelo nome.
  useEffect(() => {
    if (!data || !selected || data.some((u) => u.id === selected)) return;
    const name = mockHealthUnits.find((u) => u.id === selected)?.name;
    const real = name ? data.find((u) => u.name === name) : undefined;
    if (real) setSelected(real.id);
  }, [data, selected]);
  const list = useMemo(
    () =>
      numbered.filter(
        (u) =>
          (!q || normalize(`${u.name} ${u.services.join(' ')}`).includes(normalize(q))) &&
          (mun === 'Todos' || u.municipality === mun) &&
          (type === 'Todos' || u.type === type),
      ),
    [numbered, q, mun, type],
  );

  useEffect(() => {
    if (selected) document.getElementById(`unit-${selected}`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [selected]);

  const reset = () => { setQ(''); setMun('Todos'); setType('Todos'); };

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Início', to: '/' }, { label: 'Rede SUS' }]}
        title="Rede SUS perto de você"
        description="Unidades básicas, CAPS, UPAs e hospitais, com endereço, horário e serviços."
        actions={<DemoChip>Dados da API · unidades fictícias</DemoChip>}
      />

      <div className="flex flex-wrap items-end gap-3 rounded-xl border border-line bg-surface p-4 sm:p-5">
        <Field id="rede-q" label="Buscar por nome ou serviço" className="flex-[2_1_260px]">
          <Input id="rede-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ex.: Vila Nova, psiquiatria" />
        </Field>
        <Field id="rede-mun" label="Município" className="flex-[1_1_200px]">
          <Select id="rede-mun" value={mun} onChange={(e) => setMun(e.target.value)}>
            <option>Todos</option>
            {municipalities.map((m) => <option key={m}>{m}</option>)}
          </Select>
        </Field>
        <div className="flex w-full flex-col gap-1.5">
          <span className="text-[15px] font-bold" id="rede-tipo">Tipo de unidade</span>
          <ChoiceGroup label="Tipo de unidade" options={TYPES} value={type} onChange={setType} size="sm" />
        </div>
      </div>

      {error ? (
        <ErrorState message={error} onRetry={retry} />
      ) : (
        <div className="flex flex-wrap items-start gap-5">
          <section aria-label="Unidades encontradas" className="flex min-w-0 flex-[1_1_400px] flex-col gap-3">
            <p role="status" className="text-sm text-muted">{loading ? 'Buscando unidades…' : `${list.length} ${list.length === 1 ? 'unidade encontrada' : 'unidades encontradas'}`}</p>
            {loading ? (
              <LoadingBlock rows={3} label="Carregando unidades" />
            ) : list.length === 0 ? (
              <EmptyState title="Nenhuma unidade encontrada" description="Tente outro nome, município ou tipo." action={<Button variant="secondary" onClick={reset}>Limpar filtros</Button>} />
            ) : (
              list.map((u) => {
                const on = selected === u.id;
                return (
                  <article id={`unit-${u.id}`} key={u.id} className={cn('flex scroll-mt-24 flex-col gap-3 rounded-xl bg-surface p-5', on ? 'border-2 border-brand' : 'border border-line')}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <span aria-hidden className={cn('flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-bold', on ? 'bg-brand text-white' : 'bg-[#EEF2EF]')}>{u.number}</span>
                        <div className="flex flex-col gap-0.5">
                          <h2 className="text-[17px] font-bold">{u.name}</h2>
                          <p className="flex items-center gap-1.5 text-sm text-muted"><MapPin className="size-3.5" aria-hidden />{u.address} · {u.municipality}</p>
                        </div>
                      </div>
                      <Badge tone={TYPE_TONE[u.type]}>{u.type}</Badge>
                    </div>
                    <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
                      <span className="flex items-center gap-1.5"><Clock className="size-4 text-muted" aria-hidden />{u.hours}</span>
                      <a href={`tel:${u.phone.replace(/\D/g, '')}`} className="flex items-center gap-1.5 hover:underline"><Phone className="size-4 text-muted" aria-hidden />{u.phone}</a>
                    </div>
                    <p className="text-sm leading-relaxed text-muted"><strong className="text-ink">Serviços:</strong> {u.services.join(', ')}</p>
                    <div className="flex flex-wrap gap-2">
                      <Button variant="ghost" size="sm" onClick={() => setSelected(u.id)} aria-pressed={on}>Ver no mapa</Button>
                      {user?.role === 'paciente' && (
                        <Link to="/atendimentos" className={buttonClasses('subtle', 'sm')}>Solicitar atendimento</Link>
                      )}
                    </div>
                  </article>
                );
              })
            )}
          </section>
          <section aria-label="Mapa demonstrativo" className="min-w-0 flex-[1_1_380px] lg:sticky lg:top-24">
            <IllustrativeMap units={list} selectedId={selected} onSelect={setSelected} />
          </section>
        </div>
      )}
    </>
  );
}
