import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ButtonLink } from '@/components/ui/button';
import { StatCard } from '@/components/cards/StatCard';
import { DemoChip, EmptyState, ErrorState, LoadingBlock } from '@/components/ui/feedback';
import { ChoiceGroup } from '@/components/ui/form';
import { Card, CardTitle, PageHeader } from '@/components/ui/page';
import { useUser } from '@/contexts/AuthContext';
import { useAsync } from '@/hooks/useAsync';
import { professionalService } from '@/services/professional-service';
import { networkService } from '@/services/network-service';
import { APP_CONFIG } from '@/config/app';
import { ageFrom, formatDate, formatDateLong, formatTime } from '@/utils/format';
import { AgendaStatusBadge } from './agenda-status';

const FILTERS = ['Todas', 'Pendentes', 'Próximas'] as const;

export function AgendaPage() {
  const user = useUser();
  const { data, loading, error, retry } = useAsync(() => professionalService.agenda(user.mockId), [user.mockId]);
  const authorized = useAsync(() => professionalService.authorizedPatients(), [user.id]);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('Todas');

  const days = useMemo(() => {
    const items = (data ?? []).filter((i) =>
      filter === 'Todas' ? true : filter === 'Pendentes' ? i.status === 'avaliacao_pendente' : i.status === 'agendada',
    );
    const map = new Map<string, typeof items>();
    items.forEach((i) => {
      const d = i.appointment.date.slice(0, 10);
      map.set(d, [...(map.get(d) ?? []), i]);
    });
    return [...map.entries()];
  }, [data, filter]);

  const all = data ?? [];
  const pending = all.filter((i) => i.status === 'avaliacao_pendente').length;

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Área do profissional' }, { label: 'Agenda' }]}
        title={`Olá, ${user.name.replace(/^Dra?\.\s*/, '').split(' ')[0]}`}
        docTitle="Agenda"
        description={`${networkService.unitName(user.unitId ?? '')} · ${user.roleLabel.split(' · ')[0]}`}
        actions={<DemoChip>Demonstração · pacientes fictícios</DemoChip>}
      />

      <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4">
        <StatCard value={all.length} label="consultas na agenda" />
        <StatCard value={all.filter((i) => i.status === 'avaliada').length} label="avaliadas" />
        <StatCard value={pending} label="aguardam avaliação" to="/profissional/avaliacoes" tone="highlight" />
        <StatCard value={all.filter((i) => i.status === 'faltou').length} label="faltas registradas" />
      </div>

      <div className="flex flex-wrap items-start gap-5">
        <Card className="min-w-0 flex-[2_1_520px]">
          <CardTitle action={<ChoiceGroup label="Filtrar consultas" options={FILTERS} value={filter} onChange={setFilter} tone="info" size="sm" />}>
            Consultas
          </CardTitle>
          {error ? (
            <ErrorState message={error} onRetry={retry} />
          ) : loading ? (
            <LoadingBlock rows={4} label="Carregando agenda" />
          ) : days.length === 0 ? (
            <EmptyState title="Nenhuma consulta neste filtro" />
          ) : (
            days.map(([day, items]) => (
              <section key={day} aria-label={formatDateLong(day)} className="mt-2">
                <h3 className="py-2 text-sm font-bold capitalize text-muted">{formatDateLong(day)}</h3>
                <ol>
                  {items.map(({ appointment: a, patient, status }) => (
                    <li key={a.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[#EEF2EF] py-3.5">
                      <strong className="tabular w-14 shrink-0">{formatTime(a.date)}</strong>
                      <div className="flex min-w-0 flex-[1_1_220px] flex-col">
                        <strong>{patient.name}</strong>
                        <span className="text-sm text-muted">{ageFrom(patient.birthDate)} anos · {a.title} · {a.modality}</span>
                      </div>
                      <AgendaStatusBadge status={status} />
                      {status === 'avaliacao_pendente' ? (
                        <ButtonLink to={`/profissional/avaliacoes/${a.id}`} variant="info" size="sm">Avaliar</ButtonLink>
                      ) : status === 'avaliada' || status === 'faltou' ? (
                        <ButtonLink to={`/profissional/avaliacoes/${a.id}`} variant="ghost" size="sm">Revisar</ButtonLink>
                      ) : null}
                    </li>
                  ))}
                </ol>
              </section>
            ))
          )}
          <p className="mt-3 border-t border-[#EEF2EF] pt-3 text-[13px] leading-relaxed text-muted">
            Você vê apenas pacientes sob seus cuidados (LGPD art. 11, II, f). Cada acesso fica registrado e o paciente pode consultá-lo.
          </p>
        </Card>

        <aside className="flex min-w-0 flex-[1_1_300px] flex-col gap-4">
          <section className="flex flex-col gap-3 rounded-xl bg-info-soft p-6">
            <h2 className="text-lg font-bold text-info">Como os atendimentos viram estatística</h2>
            <ol className="flex list-decimal flex-col gap-2 pl-5 text-[15px] leading-relaxed">
              <li>Atendimentos e encaminhamentos que você registra no prontuário entram nas estatísticas.</li>
              <li>A API remove nome, CPF, Cartão SUS, endereço, seu nome e as anotações clínicas.</li>
              <li>Idade vira faixa etária e a data vira mês.</li>
              <li>Só grupos com {APP_CONFIG.privacy.minGroupSize} ou mais pessoas aparecem nos painéis.</li>
            </ol>
            <Link to="/estatisticas" className="font-bold text-info underline-offset-4 hover:underline">Ver estatísticas da rede</Link>
          </section>
          <Card>
            <CardTitle>Pacientes que autorizaram você</CardTitle>
            <p className="mb-2 text-[13px] text-muted">Autorizações de atendimento ativas, vindas da API.</p>
            {authorized.error ? (
              <ErrorState message={authorized.error} onRetry={authorized.retry} />
            ) : authorized.loading ? (
              <LoadingBlock rows={2} label="Carregando autorizações" />
            ) : !authorized.data?.length ? (
              <p className="text-[15px] text-muted">Nenhuma autorização ativa.</p>
            ) : (
              authorized.data.map((p) => (
                <div key={p.patientId} className="flex flex-col border-t border-[#EEF2EF] py-2.5">
                  <strong className="text-[15px]">{p.fullName}</strong>
                  <span className="text-sm text-muted">
                    {p.reason} · desde {formatDate(p.grantedAt)}
                    {p.expiresAt ? ` · até ${formatDate(p.expiresAt)}` : ''}
                  </span>
                </div>
              ))
            )}
          </Card>
          <Card>
            <CardTitle>Encaminhamentos recebidos</CardTitle>
            <p className="mb-2 text-[13px] text-muted">Exibidos com o mínimo de informação até o acolhimento.</p>
            {[['Paciente de 27 anos · ansiedade', 'De UBS Vila Nova · ontem'], ['Paciente de 45 anos · acompanhamento', 'De UPA 24h Centro · 2 dias atrás']].map(([t, s]) => (
              <div key={t} className="flex flex-col border-t border-[#EEF2EF] py-2.5">
                <strong className="text-[15px]">{t}</strong>
                <span className="text-sm text-muted">{s}</span>
              </div>
            ))}
          </Card>
        </aside>
      </div>
    </>
  );
}
