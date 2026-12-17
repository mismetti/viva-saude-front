import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronRight, Plus } from 'lucide-react';
import { StatCard } from '@/components/cards/StatCard';
import { SourceBadge, VerificationBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ErrorState, LoadingBlock, Notice } from '@/components/ui/feedback';
import { PageHeader } from '@/components/ui/page';
import { VACCINE_SCHEMES, schemeFor, type VaccineScheme } from '@/config/vaccines';
import { useUser } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { useAsync } from '@/hooks/useAsync';
import { RecordDetail } from '@/pages/health-record/RecordDetail';
import { RecordForm } from '@/pages/health-record/RecordForm';
import { eventDateText, toSource, toVerification } from '@/pages/health-record/record-config';
import { myRecords, type VaccineDose } from '@/services/my-records-service';
import { cn, normalize } from '@/utils/format';

interface VaccineCard {
  key: string;
  name: string;
  scheme?: VaccineScheme;
  doses: VaccineDose[];
  expected: number;
}

/** Carteira de vacinação do paciente, a partir do prontuário na API. */
export function VaccinationsPage() {
  const user = useUser();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const [form, setForm] = useState<{ open: boolean; vaccine?: string }>({ open: params.get('novo') === '1' });
  const [selected, setSelected] = useState<string | null>(null);
  const { data, loading, error, retry, reload } = useAsync(() => myRecords.vaccinations(), []);

  useEffect(() => {
    if (params.get('novo')) setParams({}, { replace: true });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const cards = useMemo<VaccineCard[]>(() => {
    const doses = data?.items ?? [];
    const byKey = new Map<string, VaccineCard>();
    for (const s of VACCINE_SCHEMES) byKey.set(s.vaccine, { key: s.vaccine, name: s.vaccine, scheme: s, doses: [], expected: s.expectedDoses });
    for (const d of doses) {
      const scheme = schemeFor(d.record.title);
      const key = scheme?.vaccine ?? normalize(d.record.title.trim());
      const card = byKey.get(key) ?? { key, name: d.record.title.trim(), doses: [], expected: 1 };
      card.doses.push(d);
      byKey.set(key, card);
    }
    return [...byKey.values()]
      .map((c) => ({
        ...c,
        doses: [...c.doses].sort((a, b) => a.record.eventDate.localeCompare(b.record.eventDate)),
        expected: Math.max(c.expected, c.doses.length),
      }))
      .sort((a, b) => Number(b.doses.length > 0) - Number(a.doses.length > 0));
  }, [data]);

  const latest = data?.items[0];
  const withDoses = cards.filter((c) => c.doses.length).length;

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Início', to: '/' }, { label: 'Vacinação' }]}
        title="Carteira de vacinação"
        description="Suas doses organizadas por vacina, com a unidade onde foram aplicadas e a origem de cada registro."
        actions={
          <Button size="lg" icon={<Plus className="size-5" aria-hidden />} onClick={() => setForm({ open: true })}>
            Adicionar registro
          </Button>
        }
      />

      <Notice tone="info" title="A ausência de registro não significa necessariamente ausência de vacinação.">
        {data?.notice ?? 'Doses antigas ou aplicadas em outros locais podem não ter sido digitalizadas.'} Se você tem a carteira em papel, leve-a à
        sua UBS para atualização.
      </Notice>

      {error ? (
        <ErrorState message={error} onRetry={retry} />
      ) : loading || !data ? (
        <LoadingBlock label="Carregando carteira de vacinação" rows={4} />
      ) : (
        <>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-4">
            <StatCard value={data.items.length} label={data.items.length === 1 ? 'dose registrada' : 'doses registradas'} />
            <StatCard value={withDoses} label={withDoses === 1 ? 'vacina diferente' : 'vacinas diferentes'} />
            <StatCard value={latest ? eventDateText(latest.record.eventDate, latest.record.eventDatePrecision) : '—'} label="última aplicação" />
          </div>

          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,360px),1fr))] gap-4">
            {cards.map((c) =>
              c.doses.length === 0 ? (
                <section key={c.key} className="flex flex-col gap-2.5 rounded-xl border-[1.5px] border-dashed border-line-strong bg-surface p-5 sm:p-6">
                  <div className="flex items-baseline justify-between gap-3">
                    <h2 className="text-lg font-bold">{c.name}</h2>
                    <span className="text-sm text-muted">sem registro</span>
                  </div>
                  <p className="text-[15px] leading-relaxed text-muted">
                    Não encontramos doses registradas. Isso pode significar apenas que a dose não foi digitalizada.
                  </p>
                  <Button variant="secondary" className="self-start" onClick={() => setForm({ open: true, vaccine: c.name })}>
                    Informar uma dose
                  </Button>
                </section>
              ) : (
                <section key={c.key} aria-labelledby={`v-${c.key}`} className="flex flex-col gap-3.5 rounded-xl border border-line bg-surface p-5 sm:p-6">
                  <div className="flex items-baseline justify-between gap-3">
                    <h2 id={`v-${c.key}`} className="text-lg font-bold">
                      {c.name}
                    </h2>
                    <span className="text-right text-sm text-muted">
                      {c.doses.length} de {c.expected} {c.scheme ? `· ${c.scheme.description}` : ''}
                    </span>
                  </div>
                  <div className="flex gap-1.5" role="img" aria-label={`${c.doses.length} de ${c.expected} doses registradas`}>
                    {Array.from({ length: c.expected }, (_, i) => (
                      <span key={i} className={cn('h-1.5 flex-1 rounded-full', i < c.doses.length ? 'bg-brand' : 'bg-line')} />
                    ))}
                  </div>
                  <ul className="flex flex-col">
                    {c.doses.map((d) => {
                      const r = d.record;
                      const place = r.healthUnitName ?? r.provenance.informationSource;
                      return (
                        <li key={r.id} className="border-t border-[#EEF2EF]">
                          <button
                            type="button"
                            onClick={() => setSelected(r.id)}
                            className="flex w-full flex-wrap items-center justify-between gap-x-3 gap-y-1.5 rounded-md py-2.5 text-left hover:bg-canvas"
                          >
                            <span className="flex flex-col">
                              <strong className="text-[15px]">
                                {d.details.dose ?? 'Dose'} · {eventDateText(r.eventDate, r.eventDatePrecision)}
                              </strong>
                              <span className="text-[13px] text-muted">
                                {c.scheme && normalize(r.title) !== normalize(c.name) ? `${r.title} · ` : ''}
                                {place ?? 'Local não informado'}
                                {d.details.lot ? ` · lote ${d.details.lot}` : ''}
                              </span>
                            </span>
                            <span className="flex flex-wrap items-center gap-1.5">
                              <SourceBadge source={toSource(r.provenance.source)} />
                              <VerificationBadge value={toVerification(r.provenance.verificationStatus)} />
                              <ChevronRight className="size-4 text-muted" aria-hidden />
                              <span className="sr-only">Ver detalhes</span>
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ),
            )}
          </div>
        </>
      )}

      <RecordDetail
        target={selected ? { id: selected, category: 'VACINA' } : null}
        onClose={() => setSelected(null)}
        patient="me"
        userId={user.id}
        professional={false}
        onChanged={() => void reload()}
      />

      <RecordForm
        open={form.open}
        onOpenChange={(o) => setForm({ open: o })}
        patient="me"
        professional={false}
        initialCategory="VACINA"
        lockCategory
        initialTitle={form.vaccine}
        onSaved={() => {
          setForm({ open: false });
          void reload();
          toast.success('Registro adicionado.', 'Ele fica como “Informado por você” até ser conferido.');
        }}
      />
    </>
  );
}
