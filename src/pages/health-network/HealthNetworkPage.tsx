import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Clock, ExternalLink, LocateFixed, MapPin, Phone, TriangleAlert } from 'lucide-react';
import { UnitMap } from '@/components/cards/UnitMap';
import { Badge, type BadgeTone } from '@/components/ui/badge';
import { Button, buttonClasses } from '@/components/ui/button';
import { EmptyState, ErrorState, LoadingBlock, Notice } from '@/components/ui/feedback';
import { ChoiceGroup, Field, Input, Select } from '@/components/ui/form';
import { PageHeader } from '@/components/ui/page';
import { useAuth } from '@/contexts/AuthContext';
import { useAsync } from '@/hooks/useAsync';
import { networkService, type Municipality, type NetworkUnit } from '@/services/network-service';
import type { UnitType } from '@/types';
import { cn, formatDate, normalize } from '@/utils/format';

const TYPE_TONE: Record<UnitType, BadgeTone> = { UBS: 'brand', CAPS: 'info', 'CAPS AD': 'info', 'CAPS IJ': 'info', UPA: 'danger', Hospital: 'neutral' };
const TYPES = ['Todos', 'UBS', 'CAPS', 'CAPS AD', 'CAPS IJ', 'UPA', 'Hospital'] as const;
type TypeFilter = (typeof TYPES)[number];
const TYPE_LABEL: Record<TypeFilter, string> = {
  Todos: 'Todos',
  UBS: 'UBS',
  CAPS: 'CAPS',
  'CAPS AD': 'CAPS AD',
  'CAPS IJ': 'CAPS IJ',
  UPA: 'UPA e pronto-socorro',
  Hospital: 'Hospital',
};
const RADII = [1, 3, 5, 10, 20] as const;
/** Só o município escolhido na lista (nunca a localização) fica salvo, para abrir a tela no mesmo lugar. */
const LAST_PLACE = 'vs.rede.municipio';

type Search =
  | { kind: 'location'; lat: number; lng: number; radiusKm: number }
  | { kind: 'municipality'; code: number };

interface Result {
  units: NetworkUnit[];
  origin?: Municipality;
  attribution?: string;
}

const distanceText = (m: number) => (m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1).replace('.', ',')} km`);

function directionsUrl(u: NetworkUnit) {
  const destination = u.approximate ? `${u.name}, ${u.address}, ${u.municipality} - ${u.state}` : `${u.latitude},${u.longitude}`;
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`;
}

function readLastPlace(): { uf: string; code: number } | null {
  try {
    const v = JSON.parse(localStorage.getItem(LAST_PLACE) ?? 'null') as { uf?: string; code?: number } | null;
    return v?.uf && v.code ? { uf: v.uf, code: v.code } : null;
  } catch {
    return null;
  }
}

export function HealthNetworkPage() {
  const { user } = useAuth();
  const [params] = useSearchParams();
  const last = useMemo(readLastPlace, []);
  const [uf, setUf] = useState(last?.uf ?? '');
  const [code, setCode] = useState<number | ''>(last?.code ?? '');
  const [radiusKm, setRadiusKm] = useState<number>(3);
  const [search, setSearch] = useState<Search | null>(last ? { kind: 'municipality', code: last.code } : null);
  const [locating, setLocating] = useState(false);
  const [locError, setLocError] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [type, setType] = useState<TypeFilter>((TYPES as readonly string[]).includes(params.get('tipo') ?? '') ? (params.get('tipo') as TypeFilter) : 'Todos');
  const [selected, setSelected] = useState<string | null>(params.get('unidade'));

  const states = useAsync(() => networkService.states(), []);
  const municipalities = useAsync(() => (uf ? networkService.municipalities(uf) : Promise.resolve([])), [uf]);

  // Link direto para uma unidade (?unidade=id): abre o município dela.
  useEffect(() => {
    const id = params.get('unidade');
    if (!id) return;
    networkService
      .unit(id)
      .then((u) => {
        if (!u.municipalityCode) return;
        setUf(u.state);
        setCode(u.municipalityCode);
        setSearch({ kind: 'municipality', code: u.municipalityCode });
        setSelected(u.id);
      })
      .catch(() => undefined);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const result = useAsync<Result | null>(async () => {
    if (!search) return null;
    if (search.kind === 'location') {
      const r = await networkService.nearby(search.lat, search.lng, search.radiusKm);
      return { units: r.units, origin: r.origin, attribution: r.attribution };
    }
    return { units: await networkService.byMunicipality(search.code) };
  }, [search]);

  const useLocation = () => {
    setLocError(null);
    if (!('geolocation' in navigator)) {
      setLocError('Este navegador não informa a localização. Escolha o estado e o município.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        setSelected(null);
        setSearch({ kind: 'location', lat: pos.coords.latitude, lng: pos.coords.longitude, radiusKm });
      },
      (err) => {
        setLocating(false);
        setLocError(
          err.code === err.PERMISSION_DENIED
            ? 'Você não permitiu o uso da localização. Tudo bem: escolha o estado e o município.'
            : 'Não foi possível obter a sua localização agora. Escolha o estado e o município.',
        );
      },
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 300000 },
    );
  };

  const chooseMunicipality = (value: string) => {
    const c = value ? Number(value) : '';
    setCode(c);
    setSelected(null);
    if (c) {
      setSearch({ kind: 'municipality', code: c });
      localStorage.setItem(LAST_PLACE, JSON.stringify({ uf, code: c }));
    }
  };

  const changeRadius = (r: number) => {
    setRadiusKm(r);
    if (search?.kind === 'location') setSearch({ ...search, radiusKm: r });
  };

  const units = result.data?.units ?? [];
  const filtered = useMemo(
    () =>
      units.filter(
        (u) =>
          (type === 'Todos' || u.type === type) &&
          (!q || normalize(`${u.name} ${u.address} ${u.services.join(' ')}`).includes(normalize(q))),
      ),
    [units, type, q],
  );
  const located = useMemo(() => filtered.filter((u) => !u.approximate).map((u, i) => ({ ...u, number: i + 1 })), [filtered]);
  const approximate = filtered.filter((u) => u.approximate);
  const count = (t: TypeFilter) => (t === 'Todos' ? units.length : units.filter((u) => u.type === t).length);
  const latestUpdate = units.reduce<string | undefined>((a, u) => (u.updatedOn && (!a || u.updatedOn > a) ? u.updatedOn : a), undefined);
  const you = search?.kind === 'location' ? { lat: search.lat, lng: search.lng } : null;
  const placeLabel =
    search?.kind === 'location'
      ? `num raio de ${search.radiusKm} km${result.data?.origin ? ` (${result.data.origin.name} - ${result.data.origin.uf})` : ''}`
      : (() => {
          const m = municipalities.data?.find((x) => x.code === search?.code);
          return m ? `em ${m.name} - ${m.uf}` : '';
        })();

  useEffect(() => {
    if (selected) document.getElementById(`unit-${selected}`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [selected]);

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Início', to: '/' }, { label: 'Rede SUS' }]}
        title="Rede SUS perto de você"
        description="Unidades básicas, CAPS, UPAs e hospitais do Cadastro Nacional de Estabelecimentos de Saúde (CNES), com endereço, horário e telefone."
      />

      <section aria-labelledby="onde" className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-4 sm:p-5">
        <h2 id="onde" className="text-lg font-bold">Onde você quer procurar?</h2>
        <div className="flex flex-wrap items-end gap-3">
          <Button icon={<LocateFixed className="size-[18px]" aria-hidden />} onClick={useLocation} loading={locating}>
            Usar minha localização
          </Button>
          <Field id="rede-raio" label="Distância" className="w-[150px]">
            <Select id="rede-raio" value={radiusKm} onChange={(e) => changeRadius(Number(e.target.value))}>
              {RADII.map((r) => (
                <option key={r} value={r}>
                  Até {r} km
                </option>
              ))}
            </Select>
          </Field>
          <span className="pb-3 text-sm font-bold text-muted">ou</span>
          <Field id="rede-uf" label="Estado" className="w-[200px]">
            <Select
              id="rede-uf"
              value={uf}
              onChange={(e) => {
                setUf(e.target.value);
                setCode('');
              }}
            >
              <option value="">{states.loading ? 'Carregando…' : 'Escolha'}</option>
              {states.data?.map((s) => (
                <option key={s.uf} value={s.uf}>
                  {s.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field id="rede-mun" label="Município" className="min-w-[220px] flex-1">
            <Select id="rede-mun" value={code} disabled={!uf || municipalities.loading} onChange={(e) => chooseMunicipality(e.target.value)}>
              <option value="">{!uf ? 'Escolha o estado antes' : municipalities.loading ? 'Carregando municípios…' : 'Escolha'}</option>
              {municipalities.data?.map((m) => (
                <option key={m.code} value={m.code}>
                  {m.name}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        {locError && <p role="alert" className="text-sm text-danger">{locError}</p>}
        {municipalities.error && <p role="alert" className="text-sm text-danger">{municipalities.error}</p>}
        <p className="text-sm text-muted">
          Sua localização é usada só para esta busca e não fica gravada. Ao Ministério da Saúde vai apenas o código do município.
        </p>
      </section>

      {!search ? (
        <EmptyState
          title="Escolha como encontrar unidades"
          description="Use a sua localização para ver as mais próximas, ou escolha o estado e o município."
        />
      ) : result.error ? (
        <ErrorState message={result.error} onRetry={result.retry} />
      ) : result.loading || !result.data ? (
        <div className="flex flex-col gap-2">
          <p role="status" className="text-sm text-muted">
            Buscando unidades no Cadastro Nacional de Estabelecimentos de Saúde… A primeira busca numa cidade pode levar alguns segundos.
          </p>
          <LoadingBlock rows={3} label="Carregando unidades" />
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-3">
            <Field id="rede-q" label="Filtrar por nome, endereço ou serviço">
              <Input id="rede-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ex.: Santo Amaro, saúde mental, 24 horas" />
            </Field>
            <ChoiceGroup
              label="Tipo de unidade"
              options={TYPES}
              value={type}
              onChange={setType}
              size="sm"
              getLabel={(t) => `${TYPE_LABEL[t]} · ${count(t)}`}
            />
          </div>

          <div className="flex flex-wrap items-start gap-5">
            <section aria-label="Unidades encontradas" className="flex min-w-0 flex-[1_1_400px] flex-col gap-3">
              <p role="status" className="text-sm text-muted">
                {filtered.length} {filtered.length === 1 ? 'unidade' : 'unidades'} {placeLabel}
                {search.kind === 'location' && ', da mais próxima para a mais distante'}
              </p>
              {filtered.length === 0 ? (
                <EmptyState
                  title="Nenhuma unidade encontrada"
                  description={
                    units.length
                      ? 'Tente outro tipo ou outro termo de busca.'
                      : search.kind === 'location'
                        ? 'Aumente a distância ou escolha o município.'
                        : 'O CNES não tem unidades públicas com endereço neste município.'
                  }
                  action={
                    units.length ? (
                      <Button variant="secondary" onClick={() => { setQ(''); setType('Todos'); }}>
                        Limpar filtros
                      </Button>
                    ) : undefined
                  }
                />
              ) : (
                <>
                  {located.map((u) => (
                    <UnitCard key={u.id} unit={u} number={u.number} selected={selected === u.id} onSelect={setSelected} patient={user?.role === 'paciente'} />
                  ))}
                  {approximate.length > 0 && (
                    <section aria-labelledby="aprox" className="mt-2 flex flex-col gap-3">
                      <h2 id="aprox" className="flex items-center gap-2 text-base font-bold">
                        <TriangleAlert className="size-5 text-warning" aria-hidden />
                        Sem localização exata no CNES ({approximate.length})
                      </h2>
                      <p className="text-sm text-muted">
                        O cadastro oficial destas unidades aponta para um ponto genérico da cidade, por isso elas não aparecem no mapa. Use o endereço.
                      </p>
                      {approximate.map((u) => (
                        <UnitCard key={u.id} unit={u} selected={false} onSelect={setSelected} patient={user?.role === 'paciente'} />
                      ))}
                    </section>
                  )}
                </>
              )}
            </section>
            <section aria-label="Mapa" className="min-w-0 flex-[1_1_380px] lg:sticky lg:top-24">
              <UnitMap units={located} selectedId={selected} onSelect={setSelected} you={you} />
            </section>
          </div>

          <Notice tone="info">
            {result.data.attribution ??
              'Fonte: CNES – Cadastro Nacional de Estabelecimentos de Saúde (Ministério da Saúde), pela API de Dados Abertos do SUS. Limites municipais: IBGE.'}
            {latestUpdate && ` Cadastro mais recente: ${formatDate(latestUpdate)}.`} Horários e telefones são informados pelos próprios estabelecimentos: confirme
            antes de ir. Em emergência, ligue 192 (SAMU).
          </Notice>
        </>
      )}
    </>
  );
}

function UnitCard({
  unit: u,
  number,
  selected,
  onSelect,
  patient,
}: {
  unit: NetworkUnit;
  number?: number;
  selected: boolean;
  onSelect: (id: string) => void;
  patient: boolean;
}) {
  const phoneDigits = u.phone?.replace(/\D/g, '') ?? '';
  return (
    <article
      id={`unit-${u.id}`}
      className={cn('flex scroll-mt-24 flex-col gap-3 rounded-xl bg-surface p-5', selected ? 'border-2 border-brand' : 'border border-line')}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          {number !== undefined && (
            <span aria-hidden className={cn('flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-bold', selected ? 'bg-brand text-white' : 'bg-[#EEF2EF]')}>
              {number}
            </span>
          )}
          <div className="flex flex-col gap-0.5">
            <h3 className="text-[17px] font-bold">{u.name}</h3>
            <p className="flex items-start gap-1.5 text-sm text-muted">
              <MapPin className="mt-0.5 size-3.5 shrink-0" aria-hidden />
              <span>
                {u.address} · {u.municipality} - {u.state}
                {u.distanceMeters !== undefined && <strong className="text-ink"> · a {distanceText(u.distanceMeters)}</strong>}
              </span>
            </p>
          </div>
        </div>
        <Badge tone={TYPE_TONE[u.type]}>{u.type}</Badge>
      </div>
      <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
        {u.hours && (
          <span className="flex items-center gap-1.5">
            <Clock className="size-4 text-muted" aria-hidden />
            {u.hours}
          </span>
        )}
        {u.phone && phoneDigits.length >= 8 && (
          <a href={`tel:${phoneDigits}`} className="flex items-center gap-1.5 hover:underline">
            <Phone className="size-4 text-muted" aria-hidden />
            {u.phone}
          </a>
        )}
      </div>
      {u.services.length > 0 && (
        <p className="text-sm leading-relaxed text-muted">
          <strong className="text-ink">No CNES:</strong> {u.services.join(', ')}
        </p>
      )}
      {u.cnes && <p className="text-[13px] text-muted">CNES {u.cnes}</p>}
      <div className="flex flex-wrap gap-2">
        {!u.approximate && (
          <Button variant="ghost" size="sm" onClick={() => onSelect(u.id)} aria-pressed={selected}>
            Ver no mapa
          </Button>
        )}
        <a href={directionsUrl(u)} target="_blank" rel="noopener noreferrer" className={buttonClasses('ghost', 'sm')}>
          Como chegar <ExternalLink className="size-3.5" aria-hidden />
          <span className="sr-only">(abre o Google Maps em nova aba)</span>
        </a>
        {patient && (
          <Link to="/atendimentos" className={buttonClasses('subtle', 'sm')}>
            Solicitar atendimento
          </Link>
        )}
      </div>
    </article>
  );
}
