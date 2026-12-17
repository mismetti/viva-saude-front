import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { ArrowLeft, History } from 'lucide-react';
import { Badge, SourceBadge, VerificationBadge } from '@/components/ui/badge';
import { Button, ButtonLink } from '@/components/ui/button';
import { EmptyState, ErrorState, LoadingBlock, Notice } from '@/components/ui/feedback';
import { Card, PageHeader } from '@/components/ui/page';
import { useUser } from '@/contexts/AuthContext';
import { useAsync } from '@/hooks/useAsync';
import { RecordDetail } from '@/pages/health-record/RecordDetail';
import { eventDateText, toSource, toVerification } from '@/pages/health-record/record-config';
import { myRecords } from '@/services/my-records-service';
import { EXAM_STATUS } from './ExamsPage';

/** Um exame do paciente, com parâmetros e laudo como vieram do laboratório ou da unidade. */
export function ExamDetailPage() {
  const { id = '' } = useParams();
  const user = useUser();
  const { data: exam, loading, error, retry, reload } = useAsync(() => myRecords.exam(id), [id]);
  const [detailOpen, setDetailOpen] = useState(false);

  const notFound = <EmptyState title="Exame não encontrado" description="Ele pode ter sido removido." action={<ButtonLink to="/exames">Voltar aos exames</ButtonLink>} />;
  if (error) return /não encontrad|inválid/i.test(error) ? notFound : <ErrorState message={error} onRetry={retry} />;
  if (loading) return <LoadingBlock label="Carregando exame" />;
  if (!exam || exam.record.category !== 'EXAME') return notFound;

  const { record: r, details: d } = exam;
  const params = d.parameters ?? [];
  const where = d.laboratory ?? r.healthUnitName;

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Início', to: '/' }, { label: 'Exames', to: '/exames' }, { label: r.title }]}
        title={r.title}
        description={`${eventDateText(r.eventDate, r.eventDatePrecision)}${where ? ` · ${where}` : ''}`}
        actions={<ButtonLink to="/exames" variant="ghost" icon={<ArrowLeft className="size-[18px]" aria-hidden />}>Todos os exames</ButtonLink>}
      />
      <Card className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center gap-2">
          <SourceBadge source={toSource(r.provenance.source)} />
          <VerificationBadge value={toVerification(r.provenance.verificationStatus)} />
          <Badge tone={EXAM_STATUS[d.status].tone}>{EXAM_STATUS[d.status].label}</Badge>
          <Button variant="ghost" className="ml-auto" icon={<History className="size-[18px]" aria-hidden />} onClick={() => setDetailOpen(true)}>
            Origem e alterações
          </Button>
        </div>

        {params.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] border-collapse text-left text-[15px]">
              <caption className="sr-only">Parâmetros do exame {r.title}</caption>
              <thead>
                <tr className="text-[13px] text-muted">
                  <th scope="col" className="px-3 py-2.5 font-bold">Parâmetro</th>
                  <th scope="col" className="px-3 py-2.5 font-bold">Resultado</th>
                  <th scope="col" className="px-3 py-2.5 font-bold">Unidade</th>
                  <th scope="col" className="px-3 py-2.5 font-bold">Valores de referência do laboratório</th>
                </tr>
              </thead>
              <tbody>
                {params.map((p, i) => (
                  <tr key={`${p.name}-${i}`} className="border-t border-[#EEF2EF]">
                    <th scope="row" className="px-3 py-3.5 font-normal">{p.name}</th>
                    <td className="tabular px-3 py-3.5 font-bold">{p.value}</td>
                    <td className="px-3 py-3.5 text-muted">{p.unit ?? '—'}</td>
                    <td className="tabular px-3 py-3.5 text-muted">{p.referenceRange ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {d.status !== 'DISPONIVEL' && (
          <div className="flex flex-col items-center gap-2 rounded-lg bg-canvas px-6 py-8 text-center">
            <strong className="text-[17px]">Resultado ainda não liberado</strong>
            <p className="text-[15px] text-muted">
              {d.status === 'SOLICITADO' ? 'O exame foi solicitado.' : 'A coleta foi registrada e o exame está em análise.'} O resultado aparece aqui quando for registrado.
            </p>
          </div>
        )}

        {d.report && (
          <section aria-labelledby="laudo" className="flex flex-col gap-2 rounded-lg bg-canvas p-5">
            <h2 id="laudo" className="text-base font-bold">Laudo</h2>
            <p className="whitespace-pre-line text-[15px] leading-relaxed">{d.report}</p>
          </section>
        )}

        {d.status === 'DISPONIVEL' && !params.length && !d.report && (
          <p className="text-[15px] text-muted">O resultado foi marcado como disponível, mas os valores não foram registrados no VIVA+ Saúde. Procure a unidade ou o laboratório.</p>
        )}

        {exam.notes && <p className="text-[15px] text-muted">{exam.notes}</p>}

        <Notice tone="info">
          O VIVA+ Saúde não interpreta resultados nem indica diagnósticos. Os valores de referência são os informados pelo laboratório. Leve este exame à sua consulta para conversar com a equipe de saúde.
        </Notice>
      </Card>

      <RecordDetail
        target={detailOpen ? { id: r.id, category: 'EXAME' } : null}
        onClose={() => setDetailOpen(false)}
        patient="me"
        userId={user.id}
        professional={false}
        onChanged={() => void reload()}
      />
    </>
  );
}
