import { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChevronRight, FileText } from 'lucide-react';
import { DocumentUpload } from '@/components/forms/DocumentUpload';
import { Badge, SourceBadge } from '@/components/ui/badge';
import { EmptyState, ErrorState, LoadingBlock, Notice } from '@/components/ui/feedback';
import { Card, CardTitle, PageHeader } from '@/components/ui/page';
import { useToast } from '@/contexts/ToastContext';
import { useAsync } from '@/hooks/useAsync';
import { eventDateText, toSource } from '@/pages/health-record/record-config';
import { errorText, prontuarioService } from '@/services/prontuario-service';
import { myRecords, type ExamStatus } from '@/services/my-records-service';

export const EXAM_STATUS: Record<ExamStatus, { label: string; tone: 'brand' | 'warning' | 'neutral' }> = {
  SOLICITADO: { label: 'Solicitado', tone: 'neutral' },
  EM_ANALISE: { label: 'Em análise', tone: 'warning' },
  DISPONIVEL: { label: 'Resultado disponível', tone: 'brand' },
};

const sizeText = (bytes: number) => (bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1).replace('.', ',')} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);

/** Exames e documentos do paciente, a partir do prontuário na API. */
export function ExamsPage() {
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const focusUpload = params.get('enviar') === '1';
  const exams = useAsync(() => myRecords.exams(), []);
  const docs = useAsync(() => myRecords.documents(), []);

  useEffect(() => {
    if (focusUpload) setTimeout(() => setParams({}, { replace: true }), 0);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const list = exams.data?.items ?? [];

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Início', to: '/' }, { label: 'Exames' }]}
        title="Exames"
        description="Resultados e laudos em um só lugar. A interpretação deve ser feita sempre com um profissional de saúde."
      />
      <div className="flex flex-wrap items-start gap-5">
        <section aria-labelledby="hist-ex" className="flex min-w-0 flex-[2_1_480px] flex-col gap-3">
          <h2 id="hist-ex" className="text-lg font-bold">Histórico de exames</h2>
          {exams.error ? (
            <ErrorState message={exams.error} onRetry={exams.retry} />
          ) : exams.loading || !exams.data ? (
            <LoadingBlock label="Carregando exames" />
          ) : list.length === 0 ? (
            <EmptyState title="Nenhum exame registrado" description="Quando um laboratório ou a sua unidade registrar um exame, ele aparece aqui." />
          ) : (
            <ul className="flex flex-col gap-3">
              {list.map(({ record: r, details: d }) => (
                <li key={r.id}>
                  <Link to={`/exames/${r.id}`} className="group flex items-center gap-4 rounded-xl border border-line bg-surface p-4 transition-colors hover:border-line-strong sm:p-5">
                    <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                      <span className="flex flex-wrap items-center gap-2">
                        <strong className="text-base">{r.title}</strong>
                        <Badge tone={EXAM_STATUS[d.status].tone}>{EXAM_STATUS[d.status].label}</Badge>
                      </span>
                      <span className="text-sm text-muted">
                        {eventDateText(r.eventDate, r.eventDatePrecision)}
                        {(d.laboratory ?? r.healthUnitName) && ` · ${d.laboratory ?? r.healthUnitName}`}
                      </span>
                      <SourceBadge source={toSource(r.provenance.source)} short />
                    </div>
                    <span className="flex items-center gap-1 text-sm font-bold text-brand-strong">
                      <span className="hidden sm:inline">Ver detalhes</span>
                      <ChevronRight className="size-5 transition-transform group-hover:translate-x-0.5" aria-hidden />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <aside className="flex min-w-0 flex-[1_1_300px] flex-col gap-4">
          <DocumentUpload onUploaded={docs.reload} autoFocus={focusUpload} />
          <Card>
            <CardTitle>Documentos</CardTitle>
            {docs.error && <ErrorState message={docs.error} onRetry={docs.retry} />}
            {docs.loading && <LoadingBlock rows={2} />}
            {docs.data && docs.data.items.length === 0 && <p className="border-t border-[#EEF2EF] py-3 text-[15px] text-muted">Nenhum documento enviado.</p>}
            {docs.data?.items.map(({ record: r, details: d }) => (
              <button
                key={r.id}
                type="button"
                onClick={() =>
                  void prontuarioService.openDocument('me', r.id, d.fileName).catch((e) => toast.error('Não foi possível abrir o documento.', errorText(e)))
                }
                className="flex w-full items-start gap-3 border-t border-[#EEF2EF] py-3 text-left hover:bg-canvas/60"
              >
                <FileText className="mt-0.5 size-5 shrink-0 text-muted" aria-hidden />
                <span className="flex min-w-0 flex-col gap-1">
                  <strong className="break-words text-[15px]">{r.title}</strong>
                  <span className="text-[13px] text-muted">
                    {eventDateText(r.eventDate, r.eventDatePrecision)}
                    {d.sizeBytes ? ` · ${sizeText(d.sizeBytes)}` : ''}
                  </span>
                  <SourceBadge source={toSource(r.provenance.source)} short />
                </span>
              </button>
            ))}
          </Card>
          <Notice tone="info">O VIVA+ Saúde não interpreta resultados nem indica diagnósticos.</Notice>
        </aside>
      </div>
    </>
  );
}
