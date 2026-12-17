import { useMemo, useState } from 'react';
import { Input, Select } from '@/components/ui/form';
import { useAsync } from '@/hooks/useAsync';
import { networkService, type NetworkUnit } from '@/services/network-service';
import { normalize } from '@/utils/format';

const LAST_PLACE = 'vs.rede.municipio';
const MAX_OPTIONS = 300;

function lastPlace(): { uf: string; code: number } | null {
  try {
    const v = JSON.parse(localStorage.getItem(LAST_PLACE) ?? 'null') as { uf?: string; code?: number } | null;
    return v?.uf && v.code ? { uf: v.uf, code: v.code } : null;
  } catch {
    return null;
  }
}

/**
 * Escolha de uma unidade de saúde do CNES: estado, município e unidade (com filtro pelo nome).
 * O município escolhido fica lembrado neste navegador, para o próximo registro.
 */
export function UnitPicker({
  id,
  value,
  valueName,
  onChange,
  describedBy,
  invalid,
}: {
  /** Id do campo principal (a lista de unidades), ligado ao rótulo do Field. */
  id: string;
  value: string;
  /** Nome da unidade já gravada, quando ela não está na lista carregada. */
  valueName?: string;
  onChange: (id: string, unit?: NetworkUnit) => void;
  describedBy?: string;
  invalid?: boolean;
}) {
  const last = useMemo(lastPlace, []);
  const [uf, setUf] = useState(last?.uf ?? '');
  const [code, setCode] = useState<number | ''>(last?.code ?? '');
  const [filter, setFilter] = useState('');
  const states = useAsync(() => networkService.states(), []);
  const municipalities = useAsync(() => (uf ? networkService.municipalities(uf) : Promise.resolve([])), [uf]);
  const units = useAsync(() => (code ? networkService.byMunicipality(code) : Promise.resolve([])), [code]);

  const options = useMemo(() => {
    const f = normalize(filter.trim());
    return (units.data ?? []).filter((u) => !f || normalize(`${u.name} ${u.address} ${u.type}`).includes(f)).slice(0, MAX_OPTIONS);
  }, [units.data, filter]);
  const total = units.data?.length ?? 0;

  const pickMunicipality = (v: string) => {
    const c = v ? Number(v) : '';
    setCode(c);
    setFilter('');
    if (c) localStorage.setItem(LAST_PLACE, JSON.stringify({ uf, code: c }));
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="grid gap-2 sm:grid-cols-2">
        <Select
          aria-label="Estado da unidade"
          value={uf}
          onChange={(e) => {
            setUf(e.target.value);
            setCode('');
          }}
        >
          <option value="">{states.loading ? 'Carregando estados…' : 'Estado'}</option>
          {states.data?.map((s) => (
            <option key={s.uf} value={s.uf}>
              {s.name}
            </option>
          ))}
        </Select>
        <Select aria-label="Município da unidade" value={code} disabled={!uf || municipalities.loading} onChange={(e) => pickMunicipality(e.target.value)}>
          <option value="">{!uf ? 'Município' : municipalities.loading ? 'Carregando municípios…' : 'Município'}</option>
          {municipalities.data?.map((m) => (
            <option key={m.code} value={m.code}>
              {m.name}
            </option>
          ))}
        </Select>
      </div>
      {code !== '' && total > 8 && (
        <Input type="search" aria-label="Filtrar unidades pelo nome" placeholder="Filtrar pelo nome ou bairro" value={filter} onChange={(e) => setFilter(e.target.value)} />
      )}
      <Select
        id={id}
        aria-describedby={describedBy}
        aria-invalid={invalid || undefined}
        value={value}
        onChange={(e) => onChange(e.target.value, units.data?.find((u) => u.id === e.target.value))}
      >
        <option value="">
          {units.loading ? 'Buscando unidades no CNES…' : code === '' ? 'Não informada (escolha o município para ver as unidades)' : 'Não informada'}
        </option>
        {value && !options.some((u) => u.id === value) && <option value={value}>{valueName ?? 'Unidade atual'}</option>}
        {options.map((u) => (
          <option key={u.id} value={u.id}>
            {u.name} ({u.type})
          </option>
        ))}
      </Select>
      {units.error && <p role="alert" className="text-sm text-danger">{units.error}</p>}
      {code !== '' && !units.loading && !units.error && (
        <p className="text-[13px] text-muted">
          {total === 0
            ? 'O CNES não tem unidades públicas cadastradas neste município.'
            : options.length < total
              ? `Mostrando ${options.length} de ${total} unidades. Filtre pelo nome para achar outra.`
              : `${total} unidades do CNES neste município.`}
        </p>
      )}
    </div>
  );
}
