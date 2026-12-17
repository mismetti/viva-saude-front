import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { ArrowLeft, FileText } from 'lucide-react';
import { Badge, SourceBadge } from '@/components/ui/badge';
import { Button, ButtonLink } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { EmptyState, ErrorState, LoadingBlock, Notice } from '@/components/ui/feedback';
import { Card, PageHeader } from '@/components/ui/page';
import { useAsync } from '@/hooks/useAsync';
import { healthRecordService } from '@/services/health-record-service';
import { useUser } from '@/contexts/AuthContext';
import { formatDate } from '@/utils/format';
import { EXAM_STATUS } from './ExamsPage';

export function ExamDetailPage() {
  const { id = '' } = useParams();
  const user = useUser();
  const { data: exam, loading, error, retry } = useAsync(() => healthRecordService.exam(id), [id]);
  const [docOpen, setDocOpen] = useState(false);

  if (error) return <ErrorState message={error} onRetry={retry} />;
  if (loading) return <LoadingBlock label="Carregando exame" />;
  if (!exam || exam.patientId !== user.mockId)
    return <EmptyState title="Exame não encontrado" description="Ele pode ter sido removido." action={<ButtonLink to="/exames">Voltar aos exames</ButtonLink>} />;

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Início', to: '/' }, { label: 'Exames', to: '/exames' }, { label: exam.name }]}
        title={exam.name}
        description={`Realizado em ${formatDate(exam.date)} · ${exam.lab}`}
        actions={<ButtonLink to="/exames" variant="ghost" icon={<ArrowLeft className="size-[18px]" aria-hidden />}>Todos os exames</ButtonLink>}
      />
      <Card className="flex flex-col gap-5">
        <div className="flex flex-wrap gap-2">
          <SourceBadge source={exam.source} />
          <Badge tone={EXAM_STATUS[exam.status].tone}>{EXAM_STATUS[exam.status].label}</Badge>
        </div>

        {exam.parameters.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] border-collapse text-left text-[15px]">
              <caption className="sr-only">Parâmetros do exame {exam.name}</caption>
              <thead>
                <tr className="text-[13px] text-muted">
                  <th scope="col" className="px-3 py-2.5 font-bold">Parâmetro</th>
                  <th scope="col" className="px-3 py-2.5 font-bold">Resultado</th>
                  <th scope="col" className="px-3 py-2.5 font-bold">Unidade</th>
                  <th scope="col" className="px-3 py-2.5 font-bold">Valores de referência do laboratório</th>
                </tr>
              </thead>
              <tbody>
                {exam.parameters.map((p) => (
                  <tr key={p.name} className="border-t border-[#EEF2EF]">
                    <th scope="row" className="px-3 py-3.5 font-normal">{p.name}</th>
                    <td className="tabular px-3 py-3.5 font-bold">{p.value}</td>
                    <td className="px-3 py-3.5 text-muted">{p.unit}</td>
                    <td className="tabular px-3 py-3.5 text-muted">{p.reference}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {exam.status === 'em_analise' && (
          <div className="flex flex-col items-center gap-2 rounded-lg bg-canvas px-6 py-8 text-center">
            <strong className="text-[17px]">Resultado ainda não liberado</strong>
            <p className="text-[15px] text-muted">A coleta foi registrada. Você receberá uma notificação quando o laboratório liberar o resultado.</p>
          </div>
        )}

        {exam.documentName && (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg bg-canvas p-5">
            <span className="flex items-center gap-3">
              <FileText className="size-6 text-muted" aria-hidden />
              <span className="flex flex-col">
                <strong>{exam.documentName}</strong>
                <span className="text-sm text-muted">PDF · enviado pelo serviço de saúde</span>
              </span>
            </span>
            <Button variant="info" onClick={() => setDocOpen(true)}>Abrir laudo</Button>
          </div>
        )}

        <Notice tone="info">
          O VIVA+ Saúde não interpreta resultados nem indica diagnósticos. Os valores de referência são os informados pelo laboratório. Leve este exame à sua consulta para conversar com a equipe de saúde.
        </Notice>
      </Card>

      <Dialog open={docOpen} onOpenChange={setDocOpen} title={exam.documentName ?? 'Laudo'} description="Visualização demonstrativa" size="lg" footer={<Button onClick={() => setDocOpen(false)}>Fechar</Button>}>
        <div className="flex flex-col gap-3 rounded-lg border border-line bg-canvas p-6 text-[15px] leading-relaxed">
          <p className="font-bold">{exam.lab}</p>
          <p>Exame: {exam.name} · Data: {formatDate(exam.date)}</p>
          <p className="text-muted">Este é um documento fictício para demonstração. Em produção, o PDF original do serviço de saúde seria exibido aqui.</p>
        </div>
      </Dialog>
    </>
  );
}
