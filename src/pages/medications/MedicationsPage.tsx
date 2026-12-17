import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Info, Plus } from 'lucide-react';
import { MedicationForm } from '@/components/forms/MedicationForm';
import { Badge, SourceBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { EmptyState, ErrorState, LoadingBlock } from '@/components/ui/feedback';
import { ChoiceGroup } from '@/components/ui/form';
import { Card, CardTitle, PageHeader } from '@/components/ui/page';
import { Tooltip } from '@/components/ui/tooltip';
import { useUser } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { useAsync } from '@/hooks/useAsync';
import { healthRecordService } from '@/services/health-record-service';
import { networkService } from '@/services/network-service';
import type { MedicationStatus } from '@/types';
import { formatDate } from '@/utils/format';

const FILTERS = ['Em uso', 'Finalizados', 'Interrompidos', 'Todos'] as const;
type Filter = (typeof FILTERS)[number];
const FILTER_STATUS: Record<Exclude<Filter, 'Todos'>, MedicationStatus> = { 'Em uso': 'em_uso', Finalizados: 'finalizado', Interrompidos: 'interrompido' };
const STATUS_BADGE: Record<MedicationStatus, { label: string; tone: 'brandSolid' | 'neutral' | 'danger' }> = {
  em_uso: { label: 'Em uso', tone: 'brandSolid' },
  finalizado: { label: 'Finalizado', tone: 'neutral' },
  interrompido: { label: 'Interrompido', tone: 'danger' },
};

export function MedicationsPage() {
  const user = useUser();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const [filter, setFilter] = useState<Filter>('Todos');
  const [formOpen, setFormOpen] = useState(params.get('novo') === '1');
  const meds = useAsync(() => healthRecordService.medications(user.mockId), [user.mockId]);
  const rx = useAsync(() => healthRecordService.prescriptions(user.mockId), [user.mockId]);

  useEffect(() => {
    if (params.get('novo')) setParams({}, { replace: true });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const all = meds.data ?? [];
  const rows = useMemo(
    () => (filter === 'Todos' ? all : all.filter((m) => m.status === FILTER_STATUS[filter])).slice().sort((a, b) => b.startDate.localeCompare(a.startDate)),
    [all, filter],
  );
  const count = (f: Filter) => (f === 'Todos' ? all.length : all.filter((m) => m.status === FILTER_STATUS[f]).length);

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Início', to: '/' }, { label: 'Medicamentos' }]}
        title="Medicamentos"
        description="Organize o que você usa e o que já usou. Mudanças no tratamento devem ser sempre conversadas com quem prescreveu."
        actions={
          <Button size="lg" icon={<Plus className="size-5" aria-hidden />} onClick={() => setFormOpen(true)}>
            Cadastrar medicamento
          </Button>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <ChoiceGroup label="Filtrar por situação" options={FILTERS} value={filter} onChange={setFilter} getLabel={(f) => `${f} · ${count(f)}`} />
        <p className="text-sm text-muted" aria-live="polite">
          Exibindo {rows.length} de {all.length} registros
        </p>
      </div>

      {meds.error ? (
        <ErrorState message={meds.error} onRetry={meds.retry} />
      ) : meds.loading ? (
        <LoadingBlock label="Carregando medicamentos" />
      ) : rows.length === 0 ? (
        <EmptyState
          title="Nenhum medicamento nesta situação"
          description="Tente outro filtro ou cadastre um medicamento que você usa."
          action={<Button variant="secondary" onClick={() => setFilter('Todos')}>Ver todos</Button>}
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-line bg-surface">
          <table className="w-full min-w-[880px] border-collapse text-left text-[15px]">
            <caption className="sr-only">Lista de medicamentos</caption>
            <thead>
              <tr className="text-[13px] text-muted">
                {['Medicamento', 'Dosagem', 'Frequência', 'Início', 'Término', 'Situação', 'Origem do registro'].map((h) => (
                  <th key={h} scope="col" className="whitespace-nowrap px-4 py-3 font-bold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((m) => (
                <tr key={m.id} className="border-t border-[#EEF2EF] align-top transition-colors hover:bg-canvas/60">
                  <th scope="row" className="px-4 py-4 font-bold">
                    {m.name}
                    {m.notes && <span className="block text-[13px] font-normal text-muted">{m.notes}</span>}
                  </th>
                  <td className="px-4 py-4">{m.dosage}</td>
                  <td className="px-4 py-4">{m.frequency}</td>
                  <td className="tabular whitespace-nowrap px-4 py-4">{formatDate(m.startDate)}</td>
                  <td className="tabular whitespace-nowrap px-4 py-4 text-muted">{m.endDate ? formatDate(m.endDate) : '—'}</td>
                  <td className="px-4 py-4">
                    <Badge tone={STATUS_BADGE[m.status].tone}>{STATUS_BADGE[m.status].label}</Badge>
                  </td>
                  <td className="px-4 py-4">
                    <span className="flex flex-col items-start gap-1.5">
                      <SourceBadge source={m.source} />
                      <span className="text-[13px] text-muted">{m.origin}</span>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex flex-wrap gap-5">
        <Card className="min-w-0 flex-[2_1_420px]">
          <CardTitle>Histórico de prescrições</CardTitle>
          {rx.loading && <LoadingBlock rows={2} />}
          {rx.data?.map((p) => (
            <div key={p.id} className="flex flex-wrap justify-between gap-2 border-t border-[#EEF2EF] py-3.5">
              <span className="flex flex-col gap-0.5">
                <strong className="text-[15px]">{p.title}</strong>
                <span className="text-sm text-muted">
                  {p.prescriber} · {networkService.unitName(p.unitId)}
                </span>
              </span>
              <span className="tabular text-sm text-muted">{formatDate(p.date)}</span>
            </div>
          ))}
        </Card>
        <aside className="flex min-w-0 flex-[1_1_280px] flex-col gap-2.5 rounded-xl bg-info-soft p-6">
          <h2 className="flex items-center gap-2 text-lg font-bold text-info">
            Importante
            <Tooltip content="Esta é uma ferramenta de organização. Decisões sobre tratamento são sempre da equipe de saúde com você.">
              <button className="rounded-full p-1 text-info hover:bg-white/60" aria-label="Por que este aviso?">
                <Info className="size-4" aria-hidden />
              </button>
            </Tooltip>
          </h2>
          <p className="text-[15px] leading-relaxed">O VIVA+ Saúde apenas organiza suas informações. Ele não recomenda medicamentos e não altera prescrições.</p>
          <p className="text-[15px] leading-relaxed">Registros “Informado por você” não substituem a receita do profissional.</p>
        </aside>
      </div>

      <Dialog open={formOpen} onOpenChange={setFormOpen} title="Cadastrar medicamento" description="Será registrado como “Informado por você”.">
        <MedicationForm
          onCancel={() => setFormOpen(false)}
          onSubmit={async (v) => {
            try {
              await healthRecordService.addMedication(user.mockId, v);
              setFormOpen(false);
              setFilter('Todos');
              await meds.reload();
              toast.success('Medicamento adicionado.', 'Ele aparece com o selo “Informado por você”.');
            } catch {
              toast.error('Não foi possível salvar.', 'Tente novamente em instantes.');
            }
          }}
        />
      </Dialog>
    </>
  );
}
