import { useEffect, useState, type FormEvent } from 'react';
import { ArrowRightLeft, ChevronLeft, ChevronRight, Search, UserPlus, UsersRound } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { EmptyState, ErrorState, LoadingBlock, Notice } from '@/components/ui/feedback';
import { Field, Input, Select, Textarea, fieldA11y } from '@/components/ui/form';
import { PageHeader } from '@/components/ui/page';
import { useToast } from '@/contexts/ToastContext';
import { useAsync } from '@/hooks/useAsync';
import { careTeamService, type CareTeamPatient, type ProfessionalOption } from '@/services/care-team-service';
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
        description="Veja quem atende cada paciente e transfira o atendimento para outro profissional. Aqui aparecem só nome e idade, nenhum dado de saúde. Cada transferência fica registrada e o paciente pode ver."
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
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setSelected(p)}
                  icon={p.professionals.length ? <ArrowRightLeft className="size-4" aria-hidden /> : <UserPlus className="size-4" aria-hidden />}
                >
                  {p.professionals.length ? 'Transferir' : 'Atribuir profissional'}
                  <span className="sr-only"> {p.fullName}</span>
                </Button>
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
