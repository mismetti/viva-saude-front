import { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChevronRight, FileText } from 'lucide-react';
import { DocumentUpload } from '@/components/forms/DocumentUpload';
import { Badge, SourceBadge } from '@/components/ui/badge';
import { EmptyState, ErrorState, LoadingBlock, Notice } from '@/components/ui/feedback';
import { Card, CardTitle, PageHeader } from '@/components/ui/page';
import { useUser } from '@/contexts/AuthContext';
import { useAsync } from '@/hooks/useAsync';
import { healthRecordService } from '@/services/health-record-service';
import type { ExamStatus } from '@/types';
import { formatDate } from '@/utils/format';

export const EXAM_STATUS: Record<ExamStatus, { label: string; tone: 'brand' | 'warning' }> = {
  disponivel: { label: 'Disponível', tone: 'brand' },
  em_analise: { label: 'Em análise', tone: 'warning' },
  laudo: { label: 'Laudo disponível', tone: 'brand' },
};

export function ExamsPage() {
  const user = useUser();
  const [params, setParams] = useSearchParams();
  const focusUpload = params.get('enviar') === '1';
  const exams = useAsync(() => healthRecordService.exams(user.mockId), [user.mockId]);
  const docs = useAsync(() => healthRecordService.documents(user.mockId), [user.mockId]);

  useEffect(() => {
    if (focusUpload) setTimeout(() => setParams({}, { replace: true }), 0);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const list = [...(exams.data ?? [])].sort((a, b) => b.date.localeCompare(a.date));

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
          ) : exams.loading ? (
            <LoadingBlock label="Carregando exames" />
          ) : list.length === 0 ? (
            <EmptyState title="Nenhum exame registrado" description="Quando um laboratório liberar um resultado, ele aparece aqui." />
          ) : (
            <ul className="flex flex-col gap-3">
              {list.map((e) => (
                <li key={e.id}>
                  <Link to={`/exames/${e.id}`} className="group flex items-center gap-4 rounded-xl border border-line bg-surface p-4 transition-colors hover:border-line-strong sm:p-5">
                    <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                      <span className="flex flex-wrap items-center gap-2">
                        <strong className="text-base">{e.name}</strong>
                        <Badge tone={EXAM_STATUS[e.status].tone}>{EXAM_STATUS[e.status].label}</Badge>
                      </span>
                      <span className="text-sm text-muted">Realizado em {formatDate(e.date)} · {e.lab}</span>
                      <SourceBadge source={e.source} short />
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
          <DocumentUpload patientId={user.mockId} onUploaded={docs.reload} autoFocus={focusUpload} />
          <Card>
            <CardTitle>Documentos</CardTitle>
            {docs.loading && <LoadingBlock rows={2} />}
            {docs.data?.map((d) => (
              <div key={d.id} className="flex items-start gap-3 border-t border-[#EEF2EF] py-3">
                <FileText className="mt-0.5 size-5 shrink-0 text-muted" aria-hidden />
                <span className="flex min-w-0 flex-col gap-1">
                  <strong className="break-words text-[15px]">{d.name}</strong>
                  <span className="text-[13px] text-muted">{formatDate(d.date)} · {d.sizeKb} KB</span>
                  <SourceBadge source={d.source} short />
                </span>
              </div>
            ))}
          </Card>
          <Notice tone="info">O VIVA+ Saúde não interpreta resultados nem indica diagnósticos.</Notice>
        </aside>
      </div>
    </>
  );
}
