import { useEffect, useState, type FormEvent } from 'react';
import { ArrowRightLeft, ChevronLeft, ChevronRight, IdCard, Search, UserPlus, UsersRound } from 'lucide-react';
import { UnitPicker } from '@/components/forms/UnitPicker';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { EmptyState, ErrorState, LoadingBlock, Notice } from '@/components/ui/feedback';
import { Field, Input, Select, Textarea, fieldA11y } from '@/components/ui/form';
import { PageHeader } from '@/components/ui/page';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { useAsync } from '@/hooks/useAsync';
import { careTeamService, type CareTeamPatient, type PatientRegistration, type ProfessionalOption } from '@/services/care-team-service';
import { compact, errorText } from '@/services/prontuario-service';
import { formatDate } from '@/utils/format';

const PAGE_SIZE = 20;

/**
 * Gestão: pacientes ativos e quem os atende, com transferência entre profissionais.
 * Só nome e idade do paciente; a API registra cada transferência e o paciente vê quem tem acesso.
 */
export function CareTeamPage() {
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<CareTeamPatient | null>(null);
  const [editing, setEditing] = useState<CareTeamPatient | null>(null);
  // Só a gestão altera dados de contato; o admin continua só com as transferências.
  const canEditRegistration = useAuth().user?.role === 'gestor';

  // Espera a pessoa parar de digitar antes de buscar.
  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(query);
      setPage(0);
    }, 350);
    return () => clearTimeout(t);
  }, [query]);

  const list = useAsync(() => careTeamService.patients(search, page, PAGE_SIZE), [search, page]);
  const pros = useAsync(() => careTeamService.professionals(), []);
  const data = list.data;

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Gestão da rede' }, { label: 'Pacientes' }]}
        title="Pacientes ativos"
        description={
          canEditRegistration
            ? 'Veja quem atende cada paciente, transfira o atendimento e mantenha os dados de contato e a unidade de referência em dia. Nenhum dado de saúde aparece aqui. Cada alteração fica registrada e o paciente pode ver.'
            : 'Veja quem atende cada paciente e transfira o atendimento para outro profissional. Aqui aparecem só nome e idade, nenhum dado de saúde. Cada transferência fica registrada e o paciente pode ver.'
        }
      />

      <div className="flex flex-wrap items-end justify-between gap-4">
        <Field id="busca-paciente" label="Buscar paciente" className="w-full max-w-md">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-muted" aria-hidden />
            <Input
              id="busca-paciente"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Nome ou e-mail"
              className="pl-11"
              autoComplete="off"
            />
          </div>
        </Field>
        {data && (
          <p className="text-sm text-muted" aria-live="polite">
            {data.totalElements === 1 ? '1 paciente ativo' : `${data.totalElements} pacientes ativos`}
            {search.trim() && ' encontrados'}
          </p>
        )}
      </div>

      {list.loading ? (
        <LoadingBlock rows={4} label="Carregando pacientes" />
      ) : list.error ? (
        <ErrorState message={list.error} onRetry={list.retry} />
      ) : !data?.items.length ? (
        <EmptyState
          icon={<UsersRound className="size-6" />}
          title={search.trim() ? 'Nenhum paciente encontrado' : 'Nenhum paciente ativo'}
          description={search.trim() ? 'Confira o nome ou o e-mail digitado.' : 'Quando pacientes se cadastrarem, eles aparecem aqui.'}
        />
      ) : (
        <>
          <ul className="flex flex-col gap-3">
            {data.items.map((p) => (
              <li
                key={p.patientId}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-line bg-surface px-5 py-4"
              >
                <div className="flex min-w-0 flex-col gap-1.5">
                  <span className="flex flex-wrap items-baseline gap-x-2">
                    <strong className="text-base">{p.fullName}</strong>
                    {p.age != null && <span className="text-sm text-muted">{p.age} anos</span>}
                  </span>
                  {p.professionals.length ? (
                    <ul className="flex flex-wrap gap-2" aria-label={`Profissionais que atendem ${p.fullName}`}>
                      {p.professionals.map((a) => (
                        <li key={a.grantId}>
                          <Badge tone="info">
                            {a.fullName ?? 'Profissional'} · desde {formatDate(a.grantedAt)}
                          </Badge>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <Badge tone="warning" className="self-start">
                      Sem profissional
                    </Badge>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                {canEditRegistration && (
                  <Button variant="ghost" size="sm" onClick={() => setEditing(p)} icon={<IdCard className="size-4" aria-hidden />}>
                    Dados de contato
                    <span className="sr-only"> de {p.fullName}</span>
                  </Button>
                )}
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setSelected(p)}
                  icon={p.professionals.length ? <ArrowRightLeft className="size-4" aria-hidden /> : <UserPlus className="size-4" aria-hidden />}
                >
                  {p.professionals.length ? 'Transferir' : 'Atribuir profissional'}
                  <span className="sr-only"> {p.fullName}</span>
                </Button>
                </div>
              </li>
            ))}
          </ul>

          {data.totalPages > 1 && (
            <nav className="flex items-center justify-between gap-3" aria-label="Páginas de pacientes">
              <Button variant="ghost" size="sm" disabled={page === 0} onClick={() => setPage((n) => n - 1)}>
                <ChevronLeft className="size-4" aria-hidden /> Anterior
              </Button>
              <span className="text-sm text-muted">
                Página {data.page + 1} de {data.totalPages}
              </span>
              <Button variant="ghost" size="sm" disabled={page + 1 >= data.totalPages} onClick={() => setPage((n) => n + 1)}>
                Próxima <ChevronRight className="size-4" aria-hidden />
              </Button>
            </nav>
          )}
        </>
      )}

      {editing && <RegistrationDialog patient={editing} onClose={() => setEditing(null)} />}

      {selected && (
        <TransferDialog
          patient={selected}
          professionals={pros.data}
          professionalsError={pros.error}
          onClose={() => setSelected(null)}
          onDone={() => {
            setSelected(null);
            void list.reload();
            void pros.reload();
          }}
        />
      )}
    </>
  );
}

function TransferDialog({
  patient,
  professionals,
  professionalsError,
  onClose,
  onDone,
}: {
  patient: CareTeamPatient;
  professionals: ProfessionalOption[] | null;
  professionalsError: string | null;
  onClose: () => void;
  onDone: () => void;
}) {
  const toast = useToast();
  const current = patient.professionals;
  const [from, setFrom] = useState(current[0]?.professionalId ?? '');
  const [to, setTo] = useState('');
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState<{ to?: string; reason?: string }>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const assigned = new Set(current.map((a) => a.professionalId));
  const options = (professionals ?? []).filter((p) => !assigned.has(p.id));
  const fromName = current.find((a) => a.professionalId === from)?.fullName;
  const isAssign = current.length === 0;

  async function submit(e: FormEvent) {
    e.preventDefault();
    const next: typeof errors = {};
    if (!to) next.to = 'Escolha quem vai assumir o atendimento.';
    if (!reason.trim()) next.reason = 'Informe o motivo.';
    else if (reason.trim().length > 200) next.reason = 'Use no máximo 200 caracteres.';
    setErrors(next);
    if (Object.keys(next).length) return;

    setSaving(true);
    setApiError(null);
    try {
      const res = await careTeamService.transfer({
        patientId: patient.patientId,
        fromProfessionalId: from || undefined,
        toProfessionalId: to,
        reason: reason.trim(),
      });
      toast.success(
        isAssign ? 'Profissional atribuído.' : 'Paciente transferido.',
        `${patient.fullName} agora é atendido(a) por ${res.granted.professionalName ?? 'novo profissional'}.`,
      );
      onDone();
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Não foi possível transferir. Tente novamente.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog
      open
      onOpenChange={(o) => !o && onClose()}
      title={isAssign ? 'Atribuir profissional' : 'Transferir paciente'}
      description={patient.fullName}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form="transfer-form" loading={saving} disabled={!options.length}>
            {isAssign ? 'Atribuir' : 'Transferir'}
          </Button>
        </>
      }
    >
      <form id="transfer-form" onSubmit={submit} noValidate className="flex flex-col gap-5">
        {apiError && <Notice tone="danger">{apiError}</Notice>}

        {current.length > 1 ? (
          <Field id="from-pro" label="Profissional que deixa o atendimento">
            <Select id="from-pro" value={from} onChange={(e) => setFrom(e.target.value)}>
              {current.map((a) => (
                <option key={a.professionalId} value={a.professionalId}>
                  {a.fullName ?? 'Profissional'}
                </option>
              ))}
            </Select>
          </Field>
        ) : current.length === 1 ? (
          <p className="text-[15px]">
            Atendido(a) hoje por <strong>{current[0].fullName ?? 'Profissional'}</strong>, que deixa de ter acesso aos dados
            do paciente.
          </p>
        ) : (
          <p className="text-[15px] text-muted">Este paciente ainda não tem profissional.</p>
        )}

        {professionalsError ? (
          <Notice tone="danger">Não foi possível carregar os profissionais: {professionalsError}</Notice>
        ) : !professionals ? (
          <LoadingBlock rows={1} label="Carregando profissionais" />
        ) : !options.length ? (
          <Notice tone="warning">Não há outro profissional de saúde ativo para receber este paciente.</Notice>
        ) : (
          <Field id="to-pro" label="Novo profissional" error={errors.to} hint="Entre parênteses, quantos pacientes cada um já atende.">
            <Select value={to} onChange={(e) => setTo(e.target.value)} {...fieldA11y('to-pro', errors.to, true)}>
              <option value="">Selecione</option>
              {options.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.fullName} ({p.activePatients} {p.activePatients === 1 ? 'paciente' : 'pacientes'})
                </option>
              ))}
            </Select>
          </Field>
        )}

        <Field id="transfer-reason" label="Motivo" error={errors.reason} hint="Fica no registro de acessos que o paciente vê.">
          <Textarea
            rows={3}
            maxLength={200}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={isAssign ? 'Ex.: Acompanhamento na UBS Vila Nova' : 'Ex.: Remanejamento de equipe'}
            {...fieldA11y('transfer-reason', errors.reason, true)}
          />
        </Field>

        {!isAssign && fromName && to && (
          <p className="text-sm text-muted">
            {fromName} perde o acesso assim que você confirmar.
          </p>
        )}
      </form>
    </Dialog>
  );
}

type RegistrationForm = {
  phone: string;
  referenceUnitId: string;
  street: string;
  number: string;
  complement: string;
  district: string;
  city: string;
  state: string;
  zipCode: string;
  contactName: string;
  contactRelationship: string;
  contactPhone: string;
  reason: string;
};

function toForm(r: PatientRegistration): RegistrationForm {
  return {
    phone: r.phone ?? '',
    referenceUnitId: r.referenceUnit?.id ?? '',
    street: r.address?.street ?? '',
    number: r.address?.number ?? '',
    complement: r.address?.complement ?? '',
    district: r.address?.district ?? '',
    city: r.address?.city ?? '',
    state: r.address?.state ?? '',
    zipCode: r.address?.zipCode ?? '',
    contactName: r.emergencyContact?.name ?? '',
    contactRelationship: r.emergencyContact?.relationship ?? '',
    contactPhone: r.emergencyContact?.phone ?? '',
    reason: '',
  };
}

/** Dados de contato e unidade de referência: só o perfil gestor. Identificação e dados de saúde ficam de fora. */
function RegistrationDialog({ patient, onClose }: { patient: CareTeamPatient; onClose: () => void }) {
  const toast = useToast();
  const loaded = useAsync(() => careTeamService.registration(patient.patientId), [patient.patientId]);
  const [v, setV] = useState<RegistrationForm | null>(null);
  const [errors, setErrors] = useState<Partial<Record<keyof RegistrationForm, string>>>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (loaded.data) setV(toForm(loaded.data));
  }, [loaded.data]);

  const set = (k: keyof RegistrationForm) => (e: { target: { value: string } }) => setV((f) => (f ? { ...f, [k]: e.target.value } : f));

  async function submit(ev: FormEvent) {
    ev.preventDefault();
    if (!v || !loaded.data) return;
    const e: typeof errors = {};
    const hasAddress = [v.street, v.number, v.complement, v.district, v.city, v.state, v.zipCode].some((x) => x.trim());
    const hasContact = [v.contactName, v.contactRelationship, v.contactPhone].some((x) => x.trim());
    if (v.phone.trim() && v.phone.replace(/\D/g, '').length < 10) e.phone = 'Informe o telefone com DDD.';
    if (hasAddress) {
      if (!v.street.trim()) e.street = 'Informe o logradouro.';
      if (!v.city.trim()) e.city = 'Informe o município.';
      if (!/^[A-Za-z]{2}$/.test(v.state.trim())) e.state = 'Use a sigla da UF.';
      if (v.zipCode.trim() && !/^\d{5}-?\d{3}$/.test(v.zipCode.trim())) e.zipCode = 'CEP inválido.';
    }
    if (hasContact) {
      if (!v.contactName.trim()) e.contactName = 'Informe o nome do contato.';
      if (!v.contactPhone.trim()) e.contactPhone = 'Informe o telefone do contato.';
    }
    if (v.reason.trim().length < 5) e.reason = 'Conte em poucas palavras por que o cadastro mudou.';
    setErrors(e);
    setApiError(null);
    if (Object.keys(e).length) return;

    setSaving(true);
    try {
      await careTeamService.updateRegistration(
        patient.patientId,
        compact({
          phone: v.phone,
          referenceUnitId: v.referenceUnitId,
          address: hasAddress
            ? compact({ street: v.street, number: v.number, complement: v.complement, district: v.district, city: v.city, state: v.state.toUpperCase(), zipCode: v.zipCode })
            : undefined,
          emergencyContact: hasContact ? compact({ name: v.contactName, relationship: v.contactRelationship, phone: v.contactPhone }) : undefined,
          expectedUpdatedAt: loaded.data.updatedAt,
          reason: v.reason,
        }),
      );
      toast.success('Cadastro atualizado.', `Os dados de contato de ${patient.fullName} foram salvos.`);
      onClose();
    } catch (err) {
      setApiError(errorText(err));
    } finally {
      setSaving(false);
    }
  }

  const text = (k: keyof RegistrationForm, label: string, opts: { hint?: string; className?: string; maxLength?: number } = {}) => (
    <Field id={`reg-${k}`} label={label} optional hint={opts.hint} error={errors[k]} className={opts.className}>
      <Input {...fieldA11y(`reg-${k}`, errors[k], !!opts.hint)} maxLength={opts.maxLength} value={v?.[k] ?? ''} onChange={set(k)} />
    </Field>
  );

  return (
    <Dialog
      open
      size="lg"
      onOpenChange={(o) => !o && onClose()}
      title="Dados de contato"
      description={patient.fullName}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form="registration-form" loading={saving} disabled={!v}>
            Salvar alterações
          </Button>
        </>
      }
    >
      {loaded.loading || (!v && !loaded.error) ? (
        <LoadingBlock rows={3} label="Carregando cadastro" />
      ) : loaded.error ? (
        <ErrorState message={loaded.error} onRetry={loaded.retry} />
      ) : (
        <form id="registration-form" onSubmit={submit} noValidate className="flex flex-col gap-6">
          {apiError && (
            <Notice tone="danger" title="Não foi possível salvar" live>
              {apiError}
            </Notice>
          )}
          <p className="text-sm text-muted">
            Nome, CPF, Cartão SUS, nascimento e e-mail não aparecem aqui e só podem ser alterados pelo próprio paciente.
            {loaded.data?.updatedAt && ` Última atualização em ${formatDate(loaded.data.updatedAt)}.`}
          </p>

          <fieldset className="flex flex-col gap-4">
            <legend className="mb-3 text-base font-bold">Unidade de referência</legend>
            <Field id="reg-unit" label="Unidade de saúde" optional>
              <UnitPicker
                id="reg-unit"
                value={v?.referenceUnitId ?? ''}
                valueName={loaded.data?.referenceUnit?.name}
                onChange={(id) => setV((f) => (f ? { ...f, referenceUnitId: id } : f))}
              />
            </Field>
          </fieldset>

          <fieldset className="flex flex-col gap-4">
            <legend className="mb-3 text-base font-bold">Contato e endereço</legend>
            <div className="grid gap-4 sm:grid-cols-2">
              {text('phone', 'Telefone', { hint: 'Com DDD' })}
              {text('zipCode', 'CEP', { maxLength: 9 })}
              {text('street', 'Logradouro', { className: 'sm:col-span-2', maxLength: 160 })}
              {text('number', 'Número', { maxLength: 20 })}
              {text('complement', 'Complemento', { maxLength: 80 })}
              {text('district', 'Bairro', { maxLength: 120 })}
              {text('city', 'Município', { maxLength: 120 })}
              {text('state', 'UF', { hint: 'Exemplo: PE', maxLength: 2 })}
            </div>
          </fieldset>

          <fieldset className="flex flex-col gap-4">
            <legend className="mb-3 text-base font-bold">Contato de emergência</legend>
            <div className="grid gap-4 sm:grid-cols-3">
              {text('contactName', 'Nome', { maxLength: 160 })}
              {text('contactRelationship', 'Parentesco', { maxLength: 60 })}
              {text('contactPhone', 'Telefone')}
            </div>
          </fieldset>

          <Field
            id="reg-reason"
            label="Motivo da alteração"
            error={errors.reason}
            hint="Fica no registro de acessos, que o paciente pode ver. Não escreva informação de saúde."
          >
            <Textarea
              rows={2}
              maxLength={300}
              value={v?.reason ?? ''}
              onChange={set('reason')}
              placeholder="Ex.: Paciente mudou de bairro e passou a ser atendido na USF Santo Amaro"
              {...fieldA11y('reg-reason', errors.reason, true)}
            />
          </Field>
        </form>
      )}
    </Dialog>
  );
}
