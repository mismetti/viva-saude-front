import { Link } from 'react-router-dom';
import { CalendarDays, FlaskConical, HeartHandshake, LifeBuoy, Pill, Syringe } from 'lucide-react';
import { StatCard } from '@/components/cards/StatCard';
import { TimelineList } from '@/components/cards/TimelineList';
import { Badge } from '@/components/ui/badge';
import { ButtonLink } from '@/components/ui/button';
import { DemoChip, ErrorState, Skeleton } from '@/components/ui/feedback';
import { Card, CardTitle } from '@/components/ui/page';
import { useUser } from '@/contexts/AuthContext';
import { useAsync } from '@/hooks/useAsync';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { appointmentService } from '@/services/appointment-service';
import { prontuarioService, type TimelineItem } from '@/services/prontuario-service';
import { isCurrentMedication, myRecords } from '@/services/my-records-service';
import { EXAM_STATUS } from '@/pages/exams/ExamsPage';
import { CATEGORIES, SOURCE_LABEL, eventDateText, toSource, toVerification } from '@/pages/health-record/record-config';
import type { TimelineEntry } from '@/types';
import { networkService } from '@/services/network-service';
import { ageFrom, formatDate, formatDateLong, formatTime } from '@/utils/format';

/** Item da linha do tempo da API no formato do componente de lista. */
function toTimelineEntry({ record: r }: TimelineItem): TimelineEntry {
  const p = r.provenance;
  return {
    id: r.id,
    date: r.eventDate,
    title: r.title,
    category: CATEGORIES.find((c) => c.value === r.category)?.label ?? r.category,
    origin: r.healthUnitName ?? p.informationSource ?? SOURCE_LABEL[p.source],
    source: toSource(p.source),
    verification: toVerification(p.verificationStatus),
    detail: p.recordedBy ? `Registrado por ${p.recordedBy}.` : SOURCE_LABEL[p.source] + '.',
    href: r.category === 'VACINA' ? '/vacinacao' : r.category === 'MEDICAMENTO' ? '/medicamentos' : r.category === 'EXAME' ? `/exames/${r.id}` : '/historico',
  };
}

export function DashboardPage() {
  useDocumentTitle('Visão geral');
  const user = useUser();
  const { data, loading, error, retry } = useAsync(async () => {
    const [meds, vacs, exams, apps, timeline] = await Promise.all([
      myRecords.medications(),
      myRecords.vaccinations(),
      myRecords.exams(),
      appointmentService.forPatient(user.mockId),
      prontuarioService.timeline('me', {}, 0, 4),
    ]);
    const now = new Date();
    const upcoming = apps
      .filter((a) => a.kind === 'consulta' && a.status === 'agendada' && new Date(a.date) > now)
      .sort((a, b) => a.date.localeCompare(b.date));
    return {
      activeMeds: meds.items.filter((m) => isCurrentMedication(m.details)),
      vacs: vacs.items,
      exams: exams.items,
      upcoming,
      timeline: timeline.items.map(toTimelineEntry),
    };
  }, [user.mockId]);

  return (
    <>
      <div className="flex flex-col gap-5">
        <nav aria-label="Trilha de navegação" className="text-sm text-muted">
          <span aria-current="page" className="text-ink">Início</span>
        </nav>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-1.5">
            <h1 className="text-[clamp(1.625rem,2.6vw,2.125rem)] font-bold leading-tight">
              Olá, {user.firstName}! Como podemos cuidar de você hoje?
            </h1>
            <p className="text-muted first-letter:uppercase">
              {formatDateLong(new Date())}{user.cns ? ` · Cartão SUS ${user.cns}` : ''}
            </p>
          </div>
          <DemoChip />
        </div>
      </div>

      {error && <ErrorState message={error} onRetry={retry} />}

      <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4" aria-busy={loading}>
        {loading || !data ? (
          Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-[124px] rounded-xl" />)
        ) : (
          <>
            <StatCard icon={Pill} value={data.activeMeds.length} label={data.activeMeds.length === 1 ? 'medicamento atual' : 'medicamentos atuais'} to="/medicamentos" />
            <StatCard icon={Syringe} value={data.vacs.length} label="vacinas registradas" to="/vacinacao" />
            <StatCard icon={FlaskConical} value={data.exams.length} label="exames realizados" to="/exames" tone="info" />
            <StatCard icon={CalendarDays} value={data.upcoming.length} label={data.upcoming.length === 1 ? 'consulta próxima' : 'consultas próximas'} to="/atendimentos" tone="info" />
          </>
        )}
      </div>

      <section aria-labelledby="em-um-lugar" className="flex flex-col gap-4">
        <h2 id="em-um-lugar" className="text-[22px] font-bold">
          Sua saúde em um só lugar
        </h2>
        <div className="flex flex-wrap items-start gap-5">
          <Card className="min-w-0 flex-[2_1_460px]">
            <CardTitle action={<Link to="/historico" className="font-bold text-brand-strong underline-offset-4 hover:underline">Ver histórico completo</Link>}>
              Últimos acontecimentos
            </CardTitle>
            {loading || !data ? <Skeleton className="h-72" /> : <TimelineList entries={data.timeline} compact />}
          </Card>

          <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-4">
            <Card>
              <CardTitle>Resumo do perfil</CardTitle>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-[15px]">
                <div><dt className="text-[13px] text-muted">Idade</dt><dd className="font-bold">{user.birthDate ? `${ageFrom(user.birthDate)} anos` : '—'}</dd></div>
                <div><dt className="text-[13px] text-muted">Tipo sanguíneo</dt><dd className="font-bold">{user.bloodType ?? '—'}</dd></div>
                <div><dt className="text-[13px] text-muted">Alergias</dt><dd className="font-bold">{user.allergies?.join(', ') || 'Nenhuma registrada'}</dd></div>
                <div><dt className="text-[13px] text-muted">Unidade de referência</dt><dd className="font-bold">{user.unitId ? networkService.unitName(user.unitId) : '—'}</dd></div>
              </dl>
            </Card>
            <section aria-labelledby="proximo" className="flex flex-col gap-2.5 rounded-xl bg-info-soft p-5 sm:p-6">
              <p id="proximo" className="text-[13px] font-bold uppercase tracking-wide text-info">Próximo atendimento</p>
              {loading || !data ? (
                <Skeleton className="h-24 bg-white/60" />
              ) : data.upcoming[0] ? (
                <>
                  <strong className="font-display text-lg">{data.upcoming[0].title}</strong>
                  <p className="text-[15px]">
                    {formatDate(data.upcoming[0].date)} às {formatTime(data.upcoming[0].date)} · {data.upcoming[0].modality}
                    <br />
                    {networkService.unitName(data.upcoming[0].unitId)}
                  </p>
                  <ButtonLink to="/atendimentos" variant="info" className="mt-1">
                    Ver detalhes
                  </ButtonLink>
                </>
              ) : (
                <p className="text-[15px]">
                  Nenhuma consulta agendada. <Link to="/atendimentos" className="font-bold text-info underline">Solicitar atendimento</Link>
                </p>
              )}
            </section>
          </div>
        </div>
      </section>

      <div className="flex flex-wrap gap-5">
        <section aria-labelledby="raps" className="on-dark flex min-w-0 flex-[2_1_460px] flex-wrap items-center justify-between gap-5 rounded-xl bg-brand-strong p-6 text-white sm:p-7">
          <div className="flex flex-[1_1_280px] flex-col gap-2">
            <Badge tone="highlight" className="self-start">Rede de Atenção Psicossocial</Badge>
            <h2 id="raps" className="text-[22px] font-bold text-white">
              Cuidado em saúde mental pelo SUS, perto de você
            </h2>
            <p className="text-[15px] leading-relaxed text-brand-soft">
              Encontre CAPS, UBS com equipe de saúde mental e serviços de acolhimento no seu município.
            </p>
          </div>
          <Link to="/rede-sus?tipo=CAPS" className="inline-flex min-h-12 items-center gap-2 rounded-md bg-white px-5 font-bold text-brand-strong transition-colors hover:bg-brand-soft">
            <HeartHandshake className="size-5" aria-hidden /> Encontrar serviços
          </Link>
        </section>
        <section aria-labelledby="crise" className="flex min-w-0 flex-[1_1_300px] flex-col gap-2.5 rounded-xl border-[1.5px] border-[#F2C4C9] bg-surface p-6">
          <h2 id="crise" className="text-lg font-bold text-danger-strong">Está passando por um momento difícil?</h2>
          <p className="text-[15px] leading-relaxed">Você não precisa enfrentar isso sozinha. CVV 188, 24 horas, ligação gratuita.</p>
          <ButtonLink to="/ajuda" variant="danger" size="lg" icon={<LifeBuoy className="size-5" aria-hidden />}>
            Preciso de ajuda
          </ButtonLink>
        </section>
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-5">
        <Card>
          <CardTitle action={<Link to="/medicamentos" className="text-sm font-bold text-brand-strong hover:underline">Ver todos</Link>}>Medicamentos atuais</CardTitle>
          {data?.activeMeds.map(({ record: r, details: d }) => (
            <div key={r.id} className="flex flex-col gap-0.5 border-t border-[#EEF2EF] py-2.5">
              <strong className="text-[15px]">{r.title}</strong>
              <span className="text-sm text-muted">
                {[
                  d.useStatus === 'EM_USO' ? 'em uso' : 'situação não informada',
                  d.dosage,
                  d.frequency?.toLowerCase(),
                  r.provenance.source === 'PACIENTE' && 'informado por você',
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
            </div>
          ))}
          {data && !data.activeMeds.length && <p className="border-t border-[#EEF2EF] py-2.5 text-[15px] text-muted">Nenhum medicamento atual registrado.</p>}
          {loading && <Skeleton className="h-24" />}
        </Card>
        <Card>
          <CardTitle action={<Link to="/vacinacao" className="text-sm font-bold text-brand-strong hover:underline">Carteira</Link>}>Últimas vacinas</CardTitle>
          {data?.vacs.slice(0, 3).map(({ record: r, details }) => (
            <div key={r.id} className="flex justify-between gap-3 border-t border-[#EEF2EF] py-2.5 text-[15px]">
              <strong>
                {r.title}
                {details.dose && <span className="font-normal text-muted"> · {details.dose}</span>}
              </strong>
              <span className="tabular text-muted">{eventDateText(r.eventDate, r.eventDatePrecision)}</span>
            </div>
          ))}
          {data && !data.vacs.length && <p className="border-t border-[#EEF2EF] py-2.5 text-[15px] text-muted">Nenhuma vacina registrada ainda.</p>}
          {loading && <Skeleton className="h-24" />}
        </Card>
        <Card>
          <CardTitle action={<Link to="/exames" className="text-sm font-bold text-brand-strong hover:underline">Ver todos</Link>}>Exames recentes</CardTitle>
          {data?.exams.slice(0, 3).map(({ record: r, details: d }) => (
            <Link key={r.id} to={`/exames/${r.id}`} className="flex items-center justify-between gap-3 border-t border-[#EEF2EF] py-2.5 text-[15px] hover:text-brand-strong">
              <strong>{r.title}</strong>
              <Badge tone={EXAM_STATUS[d.status].tone}>{EXAM_STATUS[d.status].label}</Badge>
            </Link>
          ))}
          {data && !data.exams.length && <p className="border-t border-[#EEF2EF] py-2.5 text-[15px] text-muted">Nenhum exame registrado ainda.</p>}
          {loading && <Skeleton className="h-24" />}
        </Card>
      </div>
    </>
  );
}
