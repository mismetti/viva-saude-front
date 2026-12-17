import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Info, Plus } from 'lucide-react';
import { Badge, SourceBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EmptyState, ErrorState, LoadingBlock } from '@/components/ui/feedback';
import { ChoiceGroup } from '@/components/ui/form';
import { Card, CardTitle, PageHeader } from '@/components/ui/page';
import { Tooltip } from '@/components/ui/tooltip';
import { useUser } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { useAsync } from '@/hooks/useAsync';
import { RecordDetail } from '@/pages/health-record/RecordDetail';
import { RecordForm } from '@/pages/health-record/RecordForm';
import { eventDateText, toSource } from '@/pages/health-record/record-config';
import { myRecords, type MedicationKind, type MedicationRecord, type MedicationUseStatus } from '@/services/my-records-service';
import { formatDate } from '@/utils/format';

const FILTERS = ['Em uso', 'Sem situação informada', 'Finalizados', 'Interrompidos', 'Todos'] as const;
type Filter = (typeof FILTERS)[number];
const FILTER_STATUS: Record<Exclude<Filter, 'Todos'>, MedicationUseStatus> = {
  'Em uso': 'EM_USO',
  'Sem situação informada': 'NAO_INFORMADO',
  Finalizados: 'FINALIZADO',
  Interrompidos: 'INTERROMPIDO',
};
const STATUS_BADGE: Record<MedicationUseStatus, { label: string; tone: 'brandSolid' | 'neutral' | 'danger' }> = {
  EM_USO: { label: 'Em uso', tone: 'brandSolid' },
  FINALIZADO: { label: 'Finalizado', tone: 'neutral' },
  INTERROMPIDO: { label: 'Interrompido', tone: 'danger' },
  NAO_INFORMADO: { label: 'Situação não informada', tone: 'neutral' },
};
const KIND_LABEL: Record<MedicationKind, string> = {
  PRESCRITO: 'Prescrito',
  DISPENSADO: 'Dispensado na farmácia',
  ADMINISTRADO: 'Aplicado na unidade',
  DECLARADO_PACIENTE: 'Informado por você',
};

const startOf = (m: MedicationRecord) => m.details.startDate ?? m.record.eventDate;

/** Medicamentos do paciente, a partir do prontuário na API. */
export function MedicationsPage() {
  const user = useUser();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const [filter, setFilter] = useState<Filter>('Todos');
  const [formOpen, setFormOpen] = useState(params.get('novo') === '1');
  const [selected, setSelected] = useState<string | null>(null);
  const meds = useAsync(() => myRecords.medications(), []);

  useEffect(() => {
    if (params.get('novo')) setParams({}, { replace: true });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const all = useMemo(() => meds.data?.items ?? [], [meds.data]);
  const matches = (m: MedicationRecord, f: Filter) => f === 'Todos' || m.details.useStatus === FILTER_STATUS[f];
  const rows = useMemo(
    () => all.filter((m) => matches(m, filter)).sort((a, b) => startOf(b).localeCompare(startOf(a))),
    [all, filter],
  );
  const prescriptions = all.filter((m) => m.details.kind === 'PRESCRITO');
  const count = (f: Filter) => all.filter((m) => matches(m, f)).length;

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
      ) : meds.loading || !meds.data ? (
        <LoadingBlock label="Carregando medicamentos" />
      ) : rows.length === 0 ? (
        <EmptyState
          title={all.length ? 'Nenhum medicamento nesta situação' : 'Nenhum medicamento registrado'}
          description={all.length ? 'Tente outro filtro.' : 'Cadastre um medicamento que você usa. Prescrições feitas na rede aparecem aqui automaticamente.'}
          action={
            all.length ? (
              <Button variant="secondary" onClick={() => setFilter('Todos')}>Ver todos</Button>
            ) : (
              <Button variant="secondary" onClick={() => setFormOpen(true)}>Cadastrar medicamento</Button>
            )
          }
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-line bg-surface">
          <table className="w-full min-w-[880px] border-collapse text-left text-[15px]">
            <caption className="sr-only">Lista de medicamentos</caption>
            <thead>
              <tr className="text-[13px] text-muted">
                {['Medicamento', 'Dose', 'Frequência', 'Início', 'Término', 'Situação', 'Origem do registro'].map((h) => (
                  <th key={h} scope="col" className="whitespace-nowrap px-4 py-3 font-bold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(({ record: r, details: d, notes }) => (
                <tr key={r.id} className="border-t border-[#EEF2EF] align-top transition-colors hover:bg-canvas/60">
                  <th scope="row" className="px-4 py-4 font-bold">
                    <button type="button" onClick={() => setSelected(r.id)} className="text-left underline-offset-4 hover:underline">
                      {r.title}
                    </button>
                    {d.kind && <span className="block text-[13px] font-normal text-muted">{KIND_LABEL[d.kind]}</span>}
                    {notes && <span className="block text-[13px] font-normal text-muted">{notes}</span>}
                  </th>
                  <td className="px-4 py-4">{d.dosage ?? '—'}</td>
                  <td className="px-4 py-4">{d.frequency ?? '—'}</td>
                  <td className="tabular whitespace-nowrap px-4 py-4">
                    {d.startDate ? formatDate(d.startDate) : eventDateText(r.eventDate, r.eventDatePrecision)}
                  </td>
                  <td className="tabular whitespace-nowrap px-4 py-4 text-muted">{d.endDate ? formatDate(d.endDate) : '—'}</td>
                  <td className="px-4 py-4">
                    {d.useStatus ? <Badge tone={STATUS_BADGE[d.useStatus].tone}>{STATUS_BADGE[d.useStatus].label}</Badge> : <span className="text-muted">—</span>}
                  </td>
                  <td className="px-4 py-4">
                    <span className="flex flex-col items-start gap-1.5">
                      <SourceBadge source={toSource(r.provenance.source)} />
                      {(r.healthUnitName ?? r.provenance.informationSource) && (
                        <span className="text-[13px] text-muted">{r.healthUnitName ?? r.provenance.informationSource}</span>
                      )}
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
          {meds.loading && <LoadingBlock rows={2} />}
          {meds.data && prescriptions.length === 0 && (
            <p className="border-t border-[#EEF2EF] py-3.5 text-[15px] text-muted">Nenhuma prescrição registrada pela rede.</p>
          )}
          {prescriptions.map(({ record: r, details: d }) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setSelected(r.id)}
              className="flex w-full flex-wrap justify-between gap-2 border-t border-[#EEF2EF] py-3.5 text-left hover:bg-canvas/60"
            >
              <span className="flex flex-col gap-0.5">
                <strong className="text-[15px]">{r.title}</strong>
                <span className="text-sm text-muted">
                  {[d.prescriberName ?? (r.provenance.source === 'PROFISSIONAL_SAUDE' ? r.provenance.recordedBy : undefined), r.healthUnitName].filter(Boolean).join(' · ') || 'Prescritor não informado'}
                </span>
              </span>
              <span className="tabular text-sm text-muted">{eventDateText(r.eventDate, r.eventDatePrecision)}</span>
            </button>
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

      <RecordDetail
        target={selected ? { id: selected, category: 'MEDICAMENTO' } : null}
        onClose={() => setSelected(null)}
        patient="me"
        userId={user.id}
        professional={false}
        onChanged={() => void meds.reload()}
      />

      <RecordForm
        open={formOpen}
        onOpenChange={setFormOpen}
        patient="me"
        professional={false}
        initialCategory="MEDICAMENTO"
        lockCategory
        onSaved={() => {
          setFormOpen(false);
          setFilter('Todos');
          void meds.reload();
          toast.success('Medicamento adicionado.', 'Ele aparece com o selo “Informado por você”.');
        }}
      />
    </>
  );
}
