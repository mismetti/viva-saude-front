import { ButtonLink } from '@/components/ui/button';
import { EmptyState, ErrorState, LoadingBlock, Notice } from '@/components/ui/feedback';
import { PageHeader } from '@/components/ui/page';
import { useUser } from '@/contexts/AuthContext';
import { useAsync } from '@/hooks/useAsync';
import { professionalService } from '@/services/professional-service';
import { formatDate, formatTime } from '@/utils/format';
import { AgendaStatusBadge } from './agenda-status';

export function EvaluationsPage() {
  const user = useUser();
  const { data, loading, error, retry } = useAsync(() => professionalService.agenda(user.mockId), [user.mockId]);
  const pending = (data ?? []).filter((i) => i.status === 'avaliacao_pendente');
  const done = (data ?? []).filter((i) => i.status === 'avaliada' || i.status === 'faltou').reverse();

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Área do profissional', to: '/profissional/agenda' }, { label: 'Avaliar consultas' }]}
        title="Avaliar consultas"
        description="Registre como foi cada atendimento. As anotações clínicas ficam só no prontuário. As avaliações ainda são simuladas e não entram nas estatísticas da rede."
      />
      <Notice tone="info">As estatísticas da rede vêm dos atendimentos e encaminhamentos registrados no prontuário. As avaliações desta tela são de demonstração.</Notice>

      {error ? (
        <ErrorState message={error} onRetry={retry} />
      ) : loading ? (
        <LoadingBlock rows={3} />
      ) : (
        <>
          <section aria-labelledby="pend" className="flex flex-col gap-3">
            <h2 id="pend" className="text-lg font-bold">Pendentes ({pending.length})</h2>
            {pending.length === 0 ? (
              <EmptyState title="Tudo avaliado" description="Não há consultas aguardando avaliação." action={<ButtonLink to="/profissional/agenda" variant="secondary">Voltar à agenda</ButtonLink>} />
            ) : (
              <ul className="flex flex-col gap-3">
                {pending.map(({ appointment: a, patient, status }) => (
                  <li key={a.id} className="flex flex-wrap items-center gap-4 rounded-xl border border-line bg-surface p-4 sm:p-5">
                    <div className="flex min-w-0 flex-[1_1_240px] flex-col">
                      <strong>{patient.name}</strong>
                      <span className="text-sm text-muted">{a.title} · {formatDate(a.date)} às {formatTime(a.date)}</span>
                    </div>
                    <AgendaStatusBadge status={status} />
                    <ButtonLink to={`/profissional/avaliacoes/${a.id}`} variant="info">Avaliar</ButtonLink>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section aria-labelledby="feitas" className="flex flex-col gap-3">
            <h2 id="feitas" className="text-lg font-bold">Já avaliadas</h2>
            <ul className="flex flex-col divide-y divide-[#EEF2EF] rounded-xl border border-line bg-surface px-5">
              {done.map(({ appointment: a, patient, status }) => (
                <li key={a.id} className="flex flex-wrap items-center gap-4 py-3.5">
                  <span className="flex min-w-0 flex-[1_1_240px] flex-col">
                    <strong className="text-[15px]">{patient.name}</strong>
                    <span className="text-sm text-muted">{a.title} · {formatDate(a.date)}</span>
                  </span>
                  <AgendaStatusBadge status={status} />
                  <ButtonLink to={`/profissional/avaliacoes/${a.id}`} variant="ghost" size="sm">Revisar</ButtonLink>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </>
  );
}
