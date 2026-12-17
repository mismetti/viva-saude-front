import { useEffect, useState, type FormEvent } from 'react';
import { ChevronLeft, ChevronRight, Plus, Search } from 'lucide-react';
import { SourceBadge, VerificationBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EmptyState, ErrorState, LoadingBlock, Notice } from '@/components/ui/feedback';
import { Field, Input, Select } from '@/components/ui/form';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/contexts/ToastContext';
import { useAsync } from '@/hooks/useAsync';
import {
  prontuarioService,
  type ApiCategory,
  type ApiSource,
  type ApiVerification,
  type TimelineFilter,
  type TimelineItem,
} from '@/services/prontuario-service';
import { cn } from '@/utils/format';
import { RecordDetail } from './RecordDetail';
import { RecordForm } from './RecordForm';
import { CATEGORIES, MEDICATION_KIND, SOURCE_LABEL, VERIFICATION_LABEL, categoryLabel, eventDateText, toSource, toVerification } from './record-config';

const PAGE_SIZE = 20;
type Tab = 'TODOS' | ApiCategory;

/**
 * Prontuário da API: linha do tempo com abas por categoria, filtros e paginação.
 * Serve ao paciente ("me") e ao profissional autorizado (id do paciente).
 */
export function HealthRecordView({ patient, userId, professional }: { patient: string; userId: string; professional: boolean }) {
  const toast = useToast();
  const [tab, setTab] = useState<Tab>('TODOS');
  const [filter, setFilter] = useState<Omit<TimelineFilter, 'category'>>({});
  const [draft, setDraft] = useState<Omit<TimelineFilter, 'category'>>({});
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<{ id: string; category: ApiCategory } | null>(null);
  const [creating, setCreating] = useState(false);

  const category = tab === 'TODOS' ? undefined : tab;
  const list = useAsync(() => prontuarioService.timeline(patient, { ...filter, category }, page, PAGE_SIZE), [patient, tab, filter, page]);

  useEffect(() => setPage(0), [tab, filter]);

  const applyFilters = (e: FormEvent) => {
    e.preventDefault();
    if (draft.from && draft.to && draft.from > draft.to) {
      toast.error('Período inválido.', 'A data inicial deve ser anterior à final.');
      return;
    }
    setFilter({ ...draft });
  };
  const hasFilters = Object.values(filter).some(Boolean);
  const data = list.data;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs value={tab} onValueChange={(v) => setTab(v as Tab)} className="min-w-0 flex-1">
          <TabsList label="Categorias do prontuário">
            <TabsTrigger value="TODOS">Tudo</TabsTrigger>
            {CATEGORIES.map((c) => (
              <TabsTrigger key={c.value} value={c.value}>
                {c.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <Button icon={<Plus className="size-[18px]" aria-hidden />} onClick={() => setCreating(true)}>
          Novo registro
        </Button>
      </div>

      <form onSubmit={applyFilters} aria-label="Filtros" className="grid gap-3 rounded-xl border border-line bg-surface p-4 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr_1fr_auto] lg:items-end">
        <Field id="f-q" label="Buscar no título">
          <Input id="f-q" value={draft.q ?? ''} maxLength={100} onChange={(e) => setDraft({ ...draft, q: e.target.value })} />
        </Field>
        <Field id="f-from" label="De">
          <Input id="f-from" type="date" value={draft.from ?? ''} onChange={(e) => setDraft({ ...draft, from: e.target.value })} />
        </Field>
        <Field id="f-to" label="Até">
          <Input id="f-to" type="date" value={draft.to ?? ''} onChange={(e) => setDraft({ ...draft, to: e.target.value })} />
        </Field>
        <Field id="f-source" label="Origem">
          <Select id="f-source" value={draft.source ?? ''} onChange={(e) => setDraft({ ...draft, source: (e.target.value || undefined) as ApiSource | undefined })}>
            <option value="">Todas</option>
            {(Object.keys(SOURCE_LABEL) as ApiSource[]).map((s) => (
              <option key={s} value={s}>
                {SOURCE_LABEL[s]}
              </option>
            ))}
          </Select>
        </Field>
        <Field id="f-ver" label="Verificação">
          <Select id="f-ver" value={draft.verification ?? ''} onChange={(e) => setDraft({ ...draft, verification: (e.target.value || undefined) as ApiVerification | undefined })}>
            <option value="">Todas</option>
            {(Object.keys(VERIFICATION_LABEL) as ApiVerification[]).map((v) => (
              <option key={v} value={v}>
                {VERIFICATION_LABEL[v]}
              </option>
            ))}
          </Select>
        </Field>
        <div className="flex gap-2">
          <Button type="submit" variant="secondary" icon={<Search className="size-4" aria-hidden />}>
            Filtrar
          </Button>
          {hasFilters && (
            <Button
              variant="ghost"
              onClick={() => {
                setDraft({});
                setFilter({});
              }}
            >
              Limpar
            </Button>
          )}
        </div>
      </form>

      {data?.notice && <Notice>{data.notice}</Notice>}

      {list.error ? (
        <ErrorState message={list.error} onRetry={list.retry} />
      ) : list.loading || !data ? (
        <LoadingBlock label="Carregando prontuário" rows={4} />
      ) : data.items.length === 0 ? (
        <EmptyState
          title={hasFilters ? 'Nenhum registro com esses filtros' : `Nenhum registro${category ? ` em ${CATEGORIES.find((c) => c.value === category)!.label.toLowerCase()}` : ''}`}
          description="A falta de um registro não quer dizer que o evento não aconteceu."
          action={
            <Button variant="secondary" onClick={() => setCreating(true)}>
              Novo registro
            </Button>
          }
        />
      ) : (
        <>
          <section aria-label="Linha do tempo" className="rounded-xl border border-line bg-surface px-5 sm:px-6">
            <ol className="flex flex-col">
              {data.items.map((item, i) => (
                <RecordRow key={item.record.id} item={item} first={i === 0} professional={professional} onOpen={() => setSelected({ id: item.record.id, category: item.record.category })} />
              ))}
            </ol>
          </section>
          <nav aria-label="Paginação" className="flex flex-wrap items-center justify-between gap-3 text-[15px]">
            <span className="text-muted">
              {data.totalElements} {data.totalElements === 1 ? 'registro' : 'registros'} · página {data.page + 1} de {Math.max(1, data.totalPages)}
            </span>
            <span className="flex gap-2">
              <Button variant="ghost" size="sm" disabled={page === 0} icon={<ChevronLeft className="size-4" aria-hidden />} onClick={() => setPage(page - 1)}>
                Anterior
              </Button>
              <Button variant="ghost" size="sm" disabled={page + 1 >= data.totalPages} onClick={() => setPage(page + 1)}>
                Próxima <ChevronRight className="size-4" aria-hidden />
              </Button>
            </span>
          </nav>
        </>
      )}

      <RecordDetail
        target={selected}
        onClose={() => setSelected(null)}
        patient={patient}
        userId={userId}
        professional={professional}
        onChanged={() => void list.reload()}
      />
      <RecordForm
        open={creating}
        onOpenChange={setCreating}
        patient={patient}
        professional={professional}
        initialCategory={category}
        onSaved={(saved) => {
          setCreating(false);
          void list.reload();
          toast.success('Registro salvo.');
          setSelected({ id: saved.record.id, category: saved.record.category });
        }}
      />
    </div>
  );
}

function RecordRow({ item, first, professional, onOpen }: { item: TimelineItem; first: boolean; professional: boolean; onOpen: () => void }) {
  const r = item.record;
  const p = r.provenance;
  const kind = item.medicationKind && MEDICATION_KIND.find(([v]) => v === item.medicationKind)?.[1];
  return (
    <li className={cn('flex flex-wrap items-start justify-between gap-3 py-4', !first && 'border-t border-[#EEF2EF]')}>
      <div className="flex min-w-0 flex-[1_1_320px] gap-4">
        <time dateTime={r.eventDate} className="w-[84px] shrink-0 text-[15px] font-bold leading-tight">
          {eventDateText(r.eventDate, r.eventDatePrecision)}
        </time>
        <div className="flex min-w-0 flex-col gap-1.5">
          <strong className="text-base">{r.title}</strong>
          <span className="text-sm text-muted">
            {categoryLabel(r.category)}
            {kind && ` · ${kind}`}
            {r.healthUnitName && ` · ${r.healthUnitName}`}
            {p.recordedBy && ` · ${p.recordedBy}`}
          </span>
          <span className="flex flex-wrap gap-2">
            <SourceBadge source={toSource(p.source)} label={professional && p.source === 'PACIENTE' ? 'Informado pelo paciente' : undefined} />
            <VerificationBadge value={toVerification(p.verificationStatus)} />
            {r.correctedAt && <span className="text-[13px] font-bold text-muted">Corrigido</span>}
          </span>
        </div>
      </div>
      <Button variant="ghost" size="sm" onClick={onOpen} aria-label={`Ver detalhes: ${r.title}`}>
        Ver detalhes
      </Button>
    </li>
  );
}
