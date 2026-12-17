import { useParams } from 'react-router-dom';
import { ChevronRight, UsersRound } from 'lucide-react';
import { SourceLegend } from '@/components/cards/SourceLegend';
import { ButtonLink } from '@/components/ui/button';
import { EmptyState, ErrorState, LoadingBlock } from '@/components/ui/feedback';
import { PageHeader } from '@/components/ui/page';
import { useUser } from '@/contexts/AuthContext';
import { useAsync } from '@/hooks/useAsync';
import { prontuarioService } from '@/services/prontuario-service';
import { formatDate } from '@/utils/format';
import { HealthRecordView } from '@/pages/health-record/HealthRecordView';
import { ProfileView } from '@/pages/patient-profile/PatientProfilePage';

/** Pacientes que autorizaram o profissional. Sem autorização ativa, o paciente não aparece aqui. */
export function PatientsPage() {
  const { data, loading, error, retry } = useAsync(() => prontuarioService.authorizedPatients(), []);
  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Área do profissional' }, { label: 'Pacientes' }]}
        title="Pacientes"
        description="Só aparecem pacientes com autorização de atendimento ativa para você. Cada acesso fica registrado e o paciente pode ver."
      />
      {loading ? (
        <LoadingBlock rows={3} />
      ) : error ? (
        <ErrorState message={error} onRetry={retry} />
      ) : !data?.length ? (
        <EmptyState
          icon={<UsersRound className="size-6" />}
          title="Nenhum paciente autorizado"
          description="Quando a administração conceder acesso a um paciente que você atende, ele aparece aqui."
        />
      ) : (
        <ul className="flex flex-col gap-3">
          {data.map((p) => (
            <li key={p.patientId} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface px-5 py-4">
              <span className="flex flex-col gap-0.5">
                <strong className="text-base">{p.fullName}</strong>
                <span className="text-sm text-muted">
                  {p.reason} · autorizado em {formatDate(p.grantedAt)}
                  {p.expiresAt && ` · até ${formatDate(p.expiresAt)}`}
                </span>
              </span>
              <ButtonLink to={`/profissional/pacientes/${p.patientId}`} variant="secondary" size="sm">
                Abrir prontuário <ChevronRight className="size-4" aria-hidden />
              </ButtonLink>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

/** Prontuário de um paciente, visto pelo profissional autorizado. */
export function PatientRecordPage() {
  const user = useUser();
  const { patientId = '' } = useParams();
  const profile = useAsync(() => prontuarioService.profile(patientId), [patientId]);
  const name = profile.data?.fullName ?? 'Paciente';
  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Área do profissional' }, { label: 'Pacientes', to: '/profissional/pacientes' }, { label: name }]}
        title={`Prontuário de ${name}`}
        docTitle="Prontuário do paciente"
        description="Você pode registrar, verificar e corrigir ou excluir o que você mesmo registrou."
      />
      {profile.loading ? (
        <LoadingBlock rows={1} />
      ) : profile.error ? (
        <ErrorState message={profile.error} onRetry={profile.retry} />
      ) : (
        profile.data && (
          <>
            <ProfileView
              profile={profile.data}
              footnote="Unidade de referência, telefone, endereço e contato de emergência são atualizados pela gestão da rede ou pelo próprio paciente. Se algo estiver desatualizado, avise a gestão."
            />
            <SourceLegend />
            <HealthRecordView patient={patientId} userId={user.id} professional />
          </>
        )
      )}
    </>
  );
}
