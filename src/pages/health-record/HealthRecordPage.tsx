import { useState } from 'react';
import { Archive, IdCard } from 'lucide-react';
import { SourceLegend } from '@/components/cards/SourceLegend';
import { Button, ButtonLink } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { EmptyState, ErrorState, LoadingBlock } from '@/components/ui/feedback';
import { PageHeader } from '@/components/ui/page';
import { useUser } from '@/contexts/AuthContext';
import { useAsync } from '@/hooks/useAsync';
import { prontuarioService } from '@/services/prontuario-service';
import { formatDate } from '@/utils/format';
import { HealthRecordView } from './HealthRecordView';
import { categoryLabel, eventDateText } from './record-config';

/** Prontuário do próprio paciente, ligado à API. */
export function HealthRecordPage() {
  const user = useUser();
  const [deletedOpen, setDeletedOpen] = useState(false);
  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Início', to: '/' }, { label: 'Meu histórico de saúde' }]}
        title="Meu histórico de saúde"
        description="Sua trajetória de cuidado em ordem cronológica. Cada registro mostra de onde veio a informação, quem registrou e se foi verificado."
        actions={
          <>
            <ButtonLink to="/meu-cadastro" variant="ghost" icon={<IdCard className="size-[18px]" aria-hidden />}>
              Meu cadastro
            </ButtonLink>
            <Button variant="ghost" icon={<Archive className="size-[18px]" aria-hidden />} onClick={() => setDeletedOpen(true)}>
              Registros excluídos
            </Button>
          </>
        }
      />
      <SourceLegend />
      <HealthRecordView patient="me" userId={user.id} professional={false} />
      <DeletedRecordsDialog open={deletedOpen} onOpenChange={setDeletedOpen} />
    </>
  );
}

/** O paciente vê o que foi excluído do próprio prontuário, por quem e por quê. */
function DeletedRecordsDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      title="Registros excluídos"
      description="Eles não aparecem no histórico, mas continuam guardados. Só você vê esta lista."
    >
      {open && <DeletedList />}
    </Dialog>
  );
}

function DeletedList() {
  const { data, loading, error, retry } = useAsync(() => prontuarioService.deleted(), []);
  if (loading) return <LoadingBlock rows={2} />;
  if (error) return <ErrorState message={error} onRetry={retry} />;
  if (!data?.items.length) return <EmptyState title="Nenhum registro excluído" />;
  return (
    <ol className="flex flex-col gap-3">
      {data.items.map((d) => (
        <li key={d.record.id} className="rounded-lg border border-line px-4 py-3 text-[15px]">
          <p className="font-bold">{d.record.title}</p>
          <p className="text-sm text-muted">
            {categoryLabel(d.record.category)} · {eventDateText(d.record.eventDate, d.record.eventDatePrecision)}
          </p>
          <p className="mt-1.5 text-sm">
            Excluído em {formatDate(d.deletedAt)} por {d.deletedBy ?? 'responsável não identificado'}. Motivo: {d.reason}
          </p>
        </li>
      ))}
    </ol>
  );
}
