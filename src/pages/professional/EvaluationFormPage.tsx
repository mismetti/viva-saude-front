import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { BarChart3, CheckCircle2, Eye, Lock } from 'lucide-react';
import { Button, ButtonLink } from '@/components/ui/button';
import { EmptyState, ErrorState, LoadingBlock, Notice } from '@/components/ui/feedback';
import { ChoiceGroup, Field, Textarea } from '@/components/ui/form';
import { Card, PageHeader } from '@/components/ui/page';
import { APP_CONFIG } from '@/config/app';
import { useUser } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { useAsync } from '@/hooks/useAsync';
import { professionalService, type EvaluationInput } from '@/services/professional-service';
import { ageBand, serviceCategory } from '@/utils/anonymize';
import type { Adherence, AnonymizedRecord, AttendanceType, Duration, Evolution, Modality, Outcome, Referral } from '@/types';
import { ageFrom, formatDate, formatMonth, formatTime, initials } from '@/utils/format';

const OUTCOMES: Outcome[] = ['Realizado', 'Paciente faltou', 'Remarcado'];
const TYPES: AttendanceType[] = ['Primeira consulta', 'Retorno', 'Acolhimento', 'Grupo'];
const MODALITIES: Modality[] = ['Presencial', 'Teleconsulta'];
const DURATIONS: Duration[] = ['30 min', '50 min', '60 min ou mais'];
const EVOLUTIONS: Evolution[] = ['Melhora', 'Estável', 'Piora', 'Não se aplica'];
const ADHERENCE: Adherence[] = ['Boa', 'Parcial', 'Baixa'];
const REFERRALS: Referral[] = ['Nenhum', 'Psiquiatria', 'CAPS AD', 'Atenção básica', 'Urgência'];

const REMOVED = ['Nome', 'CPF', 'Cartão SUS', 'Data de nascimento', 'Endereço', 'Anotações clínicas'];

export function EvaluationFormPage() {
  const { appointmentId = '' } = useParams();
  const user = useUser();
  const toast = useToast();
  const navigate = useNavigate();
  const { data, loading, error, retry } = useAsync(
    () => professionalService.appointmentForEvaluation(user.mockId, `${user.name} · ${user.roleLabel.split(' · ')[0]}`, appointmentId),
    [appointmentId],
  );
  const [form, setForm] = useState<EvaluationInput>({
    outcome: 'Realizado', type: 'Retorno', modality: 'Presencial', duration: '50 min',
    evolution: 'Estável', adherence: 'Boa', referral: 'Nenhum', clinicalNotes: '',
  });
  const [saved, setSaved] = useState<AnonymizedRecord | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!data) return;
    const e = data.existing;
    setForm(
      e
        ? { outcome: e.outcome, type: e.type, modality: e.modality, duration: e.duration, evolution: e.evolution ?? 'Estável', adherence: e.adherence ?? 'Boa', referral: e.referral ?? 'Nenhum', clinicalNotes: e.clinicalNotes }
        : (f) => ({ ...f, modality: data.appointment.modality ?? 'Presencial', type: data.appointment.title.includes('primeira') ? 'Primeira consulta' : data.appointment.service === 'Acolhimento' ? 'Acolhimento' : data.appointment.service.includes('Grupo') ? 'Grupo' : 'Retorno' }),
    );
  }, [data]);

  const set = <K extends keyof EvaluationInput>(k: K) => (v: EvaluationInput[K]) => { setForm((f) => ({ ...f, [k]: v })); setSaved(null); };
  const realized = form.outcome === 'Realizado';

  const preview = useMemo(() => {
    if (!data) return [];
    const a = data.appointment;
    return [
      ['Identificador', 'aleatório, sem vínculo com o paciente'],
      ['Faixa etária', `${ageBand(ageFrom(data.patient.birthDate))} anos`],
      ['Município', data.unit.municipality],
      ['Tipo de unidade', data.unit.type],
      ['Serviço', `${a.service} (${serviceCategory(a.service)})`],
      ['Mês', formatMonth(a.date.slice(0, 7))],
      ['Desfecho', form.outcome],
      ['Atendimento', `${form.type} · ${form.modality}`],
      ['Evolução', realized ? form.evolution : '—'],
      ['Encaminhamento', realized ? form.referral : '—'],
      ['Espera', `${a.waitDays ?? 0} dias`],
    ] as const;
  }, [data, form, realized]);

  if (error) return <ErrorState message={error} onRetry={retry} />;
  if (loading) return <LoadingBlock rows={4} label="Carregando consulta" />;
  if (!data) return <EmptyState title="Consulta não encontrada" action={<ButtonLink to="/profissional/agenda">Voltar à agenda</ButtonLink>} />;

  const { appointment: a, patient } = data;
  const future = new Date(a.date) > new Date();

  const submit = async () => {
    setSaving(true);
    try {
      const payload: EvaluationInput = realized ? form : { ...form, evolution: undefined, adherence: undefined, referral: undefined };
      const { record } = await professionalService.saveEvaluation(user.mockId, a.id, payload);
      setSaved(record);
      toast.success('Avaliação salva.', `Registro anônimo ${record.anonId} gerado (demonstração: ainda não vai para as estatísticas).`);
    } catch (e) {
      toast.error('Não foi possível salvar.', e instanceof Error ? e.message : undefined);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Área do profissional', to: '/profissional/agenda' }, { label: 'Avaliar consultas', to: '/profissional/avaliacoes' }, { label: patient.name }]}
        title={`Avaliar consulta — ${patient.name}`}
        docTitle="Avaliar consulta"
      />
      <Card className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <span aria-hidden className="flex size-12 items-center justify-center rounded-full bg-brand-soft text-lg font-bold text-brand-strong">{initials(patient.name)}</span>
        <div className="flex min-w-0 flex-[1_1_280px] flex-col gap-0.5">
          <strong className="text-lg">{patient.name}</strong>
          <span className="text-[15px] text-muted">{ageFrom(patient.birthDate)} anos · {a.title} · {formatDate(a.date)}, {formatTime(a.date)} · {a.modality}</span>
          <span className="mt-1 flex items-center gap-1.5 text-[13px] text-muted">
            <Eye className="size-3.5" aria-hidden /> Este acesso fica registrado e visível para o paciente · Base legal: tutela da saúde (LGPD art. 11, II, f)
          </span>
        </div>
      </Card>
      {data.careAccess.status === 'autorizado' ? (
        <Notice tone="success" title="Autorização de atendimento ativa (API)">
          {data.careAccess.summary.fullName}
          {data.careAccess.summary.age != null && `, ${data.careAccess.summary.age} anos`}. A leitura destes dados foi registrada no servidor e aparece para o paciente.
        </Notice>
      ) : data.careAccess.status === 'sem_autorizacao' ? (
        <Notice tone="warning" title="Sem autorização de atendimento na API">
          Este paciente não autorizou o seu acesso no servidor. A agenda e a avaliação ainda são simuladas.
        </Notice>
      ) : (
        <Notice tone="warning" title="Não foi possível conferir a autorização">{data.careAccess.message}</Notice>
      )}

      {saved && (
        <div role="status" className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-brand-soft px-5 py-4 text-brand-strong">
          <span className="flex items-center gap-3"><CheckCircle2 className="size-5" aria-hidden /><span><strong>Avaliação salva.</strong> Registro anônimo {saved.anonId} gerado. Na demonstração ele ainda não vai para as estatísticas.</span></span>
          <Button onClick={() => navigate('/profissional/avaliacoes')}>Próxima pendente</Button>
        </div>
      )}

      <div className="flex flex-wrap items-start gap-5">
        <form
          className="flex min-w-0 flex-[2_1_520px] flex-col gap-5"
          onSubmit={(e) => { e.preventDefault(); void submit(); }}
        >
          <Card className="flex flex-col gap-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-bold">Dados do atendimento</h2>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-info-soft px-3 py-1 text-[13px] font-bold text-info"><BarChart3 className="size-3.5" aria-hidden /> Demonstração: ainda fora das estatísticas</span>
            </div>
            {[
              ['O atendimento aconteceu?', <ChoiceGroup key="o" label="O atendimento aconteceu?" options={OUTCOMES} value={form.outcome} onChange={set('outcome')} tone="info" />],
              ['Tipo de atendimento', <ChoiceGroup key="t" label="Tipo de atendimento" options={TYPES} value={form.type} onChange={set('type')} tone="info" />],
              ['Modalidade', <ChoiceGroup key="m" label="Modalidade" options={MODALITIES} value={form.modality} onChange={set('modality')} tone="info" />],
              ['Duração', <ChoiceGroup key="d" label="Duração" options={DURATIONS} value={form.duration} onChange={set('duration')} tone="info" />],
              ...(realized
                ? ([
                    ['Evolução percebida pelo profissional', <ChoiceGroup key="e" label="Evolução percebida" options={EVOLUTIONS} value={form.evolution!} onChange={set('evolution')} tone="info" />],
                    ['Adesão ao plano de cuidado', <ChoiceGroup key="a" label="Adesão ao plano de cuidado" options={ADHERENCE} value={form.adherence!} onChange={set('adherence')} tone="info" />],
                    ['Encaminhamento', <ChoiceGroup key="r" label="Encaminhamento" options={REFERRALS} value={form.referral!} onChange={set('referral')} tone="info" />],
                  ] as const)
                : []),
            ].map(([label, control]) => (
              <div key={label as string} className="flex flex-col gap-2.5">
                <span className="text-[15px] font-bold" aria-hidden>{label}</span>
                {control}
              </div>
            ))}
            <p className="rounded-lg bg-canvas px-4 py-3 text-[15px]">
              <strong>Tempo de espera desde a solicitação:</strong> {a.waitDays ?? 0} dias <span className="text-[13px] text-muted">(calculado automaticamente)</span>
            </p>
          </Card>

          <Card className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-bold">Anotações clínicas</h2>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF2EF] px-3 py-1 text-[13px] font-bold"><Lock className="size-3.5" aria-hidden /> Fica só no prontuário</span>
            </div>
            <Field id="notas" label={<span className="sr-only">Anotações clínicas</span>} hint="Este texto nunca é usado nas estatísticas.">
              <Textarea id="notas" rows={5} aria-describedby="notas-hint" value={form.clinicalNotes} onChange={(e) => set('clinicalNotes')(e.target.value)} placeholder="Registro clínico da sessão." />
            </Field>
          </Card>

          <div className="flex flex-wrap justify-end gap-3">
            <ButtonLink to="/profissional/avaliacoes" variant="ghost">Voltar</ButtonLink>
            <Button type="submit" size="lg" loading={saving} disabled={future}>
              {data.existing || saved ? 'Atualizar avaliação' : 'Concluir avaliação'}
            </Button>
          </div>
          {future && <p className="text-right text-sm text-muted">Esta consulta ainda não aconteceu. A avaliação fica disponível depois do horário.</p>}
        </form>

        <aside aria-labelledby="prev" className="flex min-w-0 flex-[1_1_320px] flex-col gap-4 rounded-xl border-[1.5px] border-[#D5E1F0] bg-surface p-6 lg:sticky lg:top-24">
          <div>
            <h2 id="prev" className="text-lg font-bold text-info">Prévia do registro anônimo</h2>
            <p className="text-sm text-muted">É isto que iria para as estatísticas quando as avaliações estiverem na API.</p>
          </div>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-[15px]">
            {preview.map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="text-muted">{k}</dt>
                <dd className="font-bold">{v}</dd>
              </div>
            ))}
          </dl>
          <div className="flex flex-col gap-2 border-t border-[#EEF2EF] pt-3.5">
            <p className="text-sm font-bold">Removido antes do envio</p>
            <ul className="flex flex-wrap gap-1.5">
              {REMOVED.map((r) => (
                <li key={r} className="rounded-full bg-danger-soft px-2.5 py-0.5 text-[13px] text-danger-strong line-through">{r}</li>
              ))}
            </ul>
          </div>
          <p className="text-[13px] leading-relaxed text-muted">
            Depois de anonimizado, o registro deixa de ser dado pessoal (LGPD art. 12). Grupos com menos de {APP_CONFIG.privacy.minGroupSize} registros não aparecem nos painéis, para evitar a identificação indireta.
          </p>
        </aside>
      </div>
    </>
  );
}
