import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { VaccinationForm } from '@/components/forms/VaccinationForm';
import { SourceBadge, VerificationBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { ErrorState, LoadingBlock, Notice } from '@/components/ui/feedback';
import { PageHeader } from '@/components/ui/page';
import { StatCard } from '@/components/cards/StatCard';
import { useUser } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { useAsync } from '@/hooks/useAsync';
import { vaccineSchemes } from '@/data/mock-vaccinations';
import { healthRecordService } from '@/services/health-record-service';
import { cn, formatDate } from '@/utils/format';

export function VaccinationsPage() {
  const user = useUser();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const [form, setForm] = useState<{ open: boolean; vaccine?: string }>({ open: params.get('novo') === '1' });
  const { data, loading, error, retry, reload } = useAsync(() => healthRecordService.vaccinations(user.mockId), [user.mockId]);

  useEffect(() => {
    if (params.get('novo')) setParams({}, { replace: true });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const cards = useMemo(() => {
    const list = data ?? [];
    const names = [...new Set([...vaccineSchemes.map((s) => s.vaccine), ...list.map((v) => v.vaccine)])];
    return names.map((name) => {
      const scheme = vaccineSchemes.find((s) => s.vaccine === name);
      const doses = list.filter((v) => v.vaccine === name).sort((a, b) => a.date.localeCompare(b.date));
      return { name, scheme, doses, expected: Math.max(scheme?.expectedDoses ?? 1, doses.length) };
    });
  }, [data]);

  const latest = data && data.length ? [...data].sort((a, b) => b.date.localeCompare(a.date))[0]!.date : null;

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Início', to: '/' }, { label: 'Vacinação' }]}
        title="Carteira de vacinação"
        description="Suas doses organizadas por vacina, com a unidade onde foram aplicadas e a origem de cada registro."
        actions={<Button size="lg" icon={<Plus className="size-5" aria-hidden />} onClick={() => setForm({ open: true })}>Adicionar registro</Button>}
      />

      <Notice tone="info" title="A ausência de registro não significa necessariamente ausência de vacinação.">
        Doses antigas ou aplicadas em outros locais podem não ter sido digitalizadas. Se você tem a carteira em papel, leve-a à sua UBS para atualização.
      </Notice>

      {error ? (
        <ErrorState message={error} onRetry={retry} />
      ) : loading || !data ? (
        <LoadingBlock label="Carregando carteira de vacinação" rows={4} />
      ) : (
        <>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-4">
            <StatCard value={data.length} label="doses registradas" />
            <StatCard value={cards.filter((c) => c.doses.length).length} label="vacinas diferentes" />
            <StatCard value={latest ? formatDate(latest) : '—'} label="última aplicação" />
          </div>

          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,360px),1fr))] gap-4">
            {cards.map((c) =>
              c.doses.length === 0 ? (
                <section key={c.name} className="flex flex-col gap-2.5 rounded-xl border-[1.5px] border-dashed border-line-strong bg-surface p-5 sm:p-6">
                  <div className="flex items-baseline justify-between gap-3">
                    <h2 className="text-lg font-bold">{c.name}</h2>
                    <span className="text-sm text-muted">sem registro</span>
                  </div>
                  <p className="text-[15px] leading-relaxed text-muted">Não encontramos doses registradas. Isso pode significar apenas que a dose não foi digitalizada.</p>
                  <Button variant="secondary" className="self-start" onClick={() => setForm({ open: true, vaccine: c.name })}>
                    Informar uma dose
                  </Button>
                </section>
              ) : (
                <section key={c.name} aria-labelledby={`v-${c.name}`} className="flex flex-col gap-3.5 rounded-xl border border-line bg-surface p-5 sm:p-6">
                  <div className="flex items-baseline justify-between gap-3">
                    <h2 id={`v-${c.name}`} className="text-lg font-bold">{c.name}</h2>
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
                    {c.doses.map((d) => (
                      <li key={d.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 border-t border-[#EEF2EF] py-2.5">
                        <span className="flex flex-col">
                          <strong className="text-[15px]">{d.dose} · {formatDate(d.date)}</strong>
                          <span className="text-[13px] text-muted">{d.unitName}{d.lot ? ` · lote ${d.lot}` : ''}</span>
                        </span>
                        <span className="flex flex-wrap gap-1.5">
                          <SourceBadge source={d.source} />
                          <VerificationBadge value={d.verification} />
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
              ),
            )}
          </div>
        </>
      )}

      <Dialog open={form.open} onOpenChange={(o) => setForm({ open: o })} title="Adicionar registro de vacina" description="Fica marcado como “Informado por você” até ser conferido pela UBS.">
        <VaccinationForm
          initialVaccine={form.vaccine}
          onCancel={() => setForm({ open: false })}
          onSubmit={async (v) => {
            try {
              await healthRecordService.addVaccination(user.mockId, v);
              setForm({ open: false });
              await reload();
              toast.success('Registro adicionado.', 'Ele fica como “Informado por você” até ser conferido.');
            } catch {
              toast.error('Não foi possível salvar.', 'Tente novamente.');
            }
          }}
        />
      </Dialog>
    </>
  );
}
