import { useState, type FormEvent, type ReactNode } from 'react';
import { Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ErrorState, LoadingBlock, Notice } from '@/components/ui/feedback';
import { Field, Input, Select, fieldA11y } from '@/components/ui/form';
import { Card, CardTitle, PageHeader } from '@/components/ui/page';
import { useToast } from '@/contexts/ToastContext';
import { useAsync } from '@/hooks/useAsync';
import { networkService } from '@/services/network-service';
import { compact, errorText, prontuarioService, type PatientProfile, type UpdateProfileInput } from '@/services/prontuario-service';
import { formatDate } from '@/utils/format';

/** Cadastro do próprio paciente (GET/PUT /patients/me/profile). */
export function PatientProfilePage() {
  const toast = useToast();
  const { data, loading, error, retry, setData } = useAsync(() => prontuarioService.profile('me'), []);
  const [editing, setEditing] = useState(false);
  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Início', to: '/' }, { label: 'Meu histórico de saúde', to: '/historico' }, { label: 'Meu cadastro' }]}
        title="Meu cadastro"
        description="Seus dados de identificação, contato e unidade de referência. Profissionais autorizados veem o Cartão SUS mascarado."
        actions={
          data && !editing ? (
            <Button icon={<Pencil className="size-4" aria-hidden />} onClick={() => setEditing(true)}>
              Editar cadastro
            </Button>
          ) : undefined
        }
      />
      {loading ? (
        <LoadingBlock rows={3} />
      ) : error || !data ? (
        <ErrorState message={error ?? 'Cadastro não encontrado.'} onRetry={retry} />
      ) : editing ? (
        <ProfileForm
          profile={data}
          onCancel={() => setEditing(false)}
          onSaved={(p) => {
            setData(p);
            setEditing(false);
            toast.success('Cadastro atualizado.');
          }}
        />
      ) : (
        <ProfileView profile={data} />
      )}
    </>
  );
}

function Item({ label, children }: { label: string; children: ReactNode }) {
  return (
    <>
      <dt className="text-muted">{label}</dt>
      <dd>{children || <span className="text-muted">Não informado</span>}</dd>
    </>
  );
}

/** Leitura do cadastro. Usada também pelo profissional, com os dados que a API libera para ele. */
export function ProfileView({ profile: p }: { profile: PatientProfile }) {
  const a = p.address;
  const c = p.emergencyContact;
  const grid = 'grid grid-cols-[minmax(140px,auto)_1fr] gap-x-4 gap-y-2.5 text-[15px]';
  return (
    <div className="flex flex-wrap items-start gap-5">
      <Card className="min-w-0 flex-[1_1_360px]">
        <CardTitle>Identificação</CardTitle>
        <dl className={grid}>
          <Item label="Nome">{p.fullName}</Item>
          <Item label="Nascimento">{p.birthDate && formatDate(p.birthDate)}</Item>
          <Item label="CPF">{p.cpf}</Item>
          <Item label="Cartão SUS (CNS)">{p.cns}</Item>
          <Item label="Unidade de referência">{p.referenceUnit?.name}</Item>
        </dl>
      </Card>
      <Card className="min-w-0 flex-[1_1_360px]">
        <CardTitle>Contato</CardTitle>
        <dl className={grid}>
          <Item label="Telefone">{p.phone}</Item>
          <Item label="E-mail">{p.email}</Item>
          <Item label="Endereço">
            {a && [a.street, a.number, a.complement, a.district, `${a.city}/${a.state.toUpperCase()}`, a.zipCode].filter(Boolean).join(', ')}
          </Item>
          <Item label="Contato de emergência">{c && `${c.name}${c.relationship ? ` (${c.relationship})` : ''} · ${c.phone}`}</Item>
        </dl>
        {p.updatedAt && <p className="mt-3 text-[13px] text-muted">Atualizado em {formatDate(p.updatedAt)}</p>}
      </Card>
    </div>
  );
}

function ProfileForm({ profile, onCancel, onSaved }: { profile: PatientProfile; onCancel: () => void; onSaved: (p: PatientProfile) => void }) {
  const [v, setV] = useState({
    fullName: profile.fullName ?? '',
    birthDate: profile.birthDate ?? '',
    cpf: '',
    cns: profile.cns ?? '',
    phone: profile.phone ?? '',
    referenceUnitId: profile.referenceUnit?.id ?? '',
    street: profile.address?.street ?? '',
    number: profile.address?.number ?? '',
    complement: profile.address?.complement ?? '',
    district: profile.address?.district ?? '',
    city: profile.address?.city ?? '',
    state: profile.address?.state ?? '',
    zipCode: profile.address?.zipCode ?? '',
    contactName: profile.emergencyContact?.name ?? '',
    contactRelationship: profile.emergencyContact?.relationship ?? '',
    contactPhone: profile.emergencyContact?.phone ?? '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const units = useAsync(() => networkService.units(), []);
  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => setV({ ...v, [k]: e.target.value });

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    const e: Record<string, string> = {};
    const hasAddress = [v.street, v.number, v.complement, v.district, v.city, v.state, v.zipCode].some((x) => x.trim());
    const hasContact = [v.contactName, v.contactRelationship, v.contactPhone].some((x) => x.trim());
    if (v.fullName.trim().length < 3) e.fullName = 'Informe o nome completo.';
    if (!v.birthDate) e.birthDate = 'Informe a data de nascimento.';
    if (v.cns && !/^\d{15}$/.test(v.cns.replace(/\D/g, ''))) e.cns = 'O Cartão SUS tem 15 dígitos.';
    if (hasAddress) {
      if (!v.street.trim()) e.street = 'Informe o logradouro.';
      if (!v.city.trim()) e.city = 'Informe o município.';
      if (!/^[A-Za-z]{2}$/.test(v.state.trim())) e.state = 'Use a sigla da UF.';
    }
    if (hasContact) {
      if (!v.contactName.trim()) e.contactName = 'Informe o nome do contato.';
      if (!v.contactPhone.trim()) e.contactPhone = 'Informe o telefone do contato.';
    }
    setErrors(e);
    setApiError(null);
    if (Object.keys(e).length) return;
    const input: UpdateProfileInput = compact({
      fullName: v.fullName,
      birthDate: v.birthDate,
      cpf: v.cpf,
      cns: v.cns.replace(/\D/g, ''),
      phone: v.phone,
      referenceUnitId: v.referenceUnitId,
      address: hasAddress
        ? compact({ street: v.street, number: v.number, complement: v.complement, district: v.district, city: v.city, state: v.state.toUpperCase(), zipCode: v.zipCode })
        : undefined,
      emergencyContact: hasContact ? compact({ name: v.contactName, relationship: v.contactRelationship, phone: v.contactPhone }) : undefined,
    });
    setSaving(true);
    try {
      onSaved(await prontuarioService.updateProfile(input));
    } catch (err) {
      setApiError(errorText(err));
    } finally {
      setSaving(false);
    }
  };

  const text = (k: keyof typeof v, label: string, opts: { optional?: boolean; hint?: string; type?: string; className?: string; maxLength?: number } = {}) => (
    <Field id={`pf-${k}`} label={label} optional={opts.optional} hint={opts.hint} error={errors[k]} className={opts.className}>
      <Input {...fieldA11y(`pf-${k}`, errors[k], !!opts.hint)} type={opts.type ?? 'text'} maxLength={opts.maxLength} value={v[k]} onChange={set(k)} />
    </Field>
  );

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      {apiError && (
        <Notice tone="danger" title="Não foi possível salvar" live>
          {apiError}
        </Notice>
      )}
      <Card>
        <CardTitle>Identificação</CardTitle>
        <div className="grid gap-4 sm:grid-cols-2">
          {text('fullName', 'Nome completo', { maxLength: 160 })}
          {text('birthDate', 'Data de nascimento', { type: 'date' })}
          {!profile.cpf && text('cpf', 'CPF', { optional: true, hint: 'Depois de gravado, o CPF não muda por aqui.' })}
          {text('cns', 'Cartão SUS (CNS)', { optional: true, hint: '15 dígitos', maxLength: 18 })}
          <Field id="pf-unit" label="Unidade de referência" optional>
            <Select id="pf-unit" value={v.referenceUnitId} onChange={set('referenceUnitId')}>
              <option value="">{units.loading ? 'Carregando unidades…' : 'Não informada'}</option>
              {profile.referenceUnit && !units.data?.some((u) => u.id === profile.referenceUnit!.id) && (
                <option value={profile.referenceUnit.id}>{profile.referenceUnit.name}</option>
              )}
              {units.data?.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </Select>
          </Field>
        </div>
      </Card>
      <Card>
        <CardTitle>Contato e endereço</CardTitle>
        <p className="mb-3 text-sm text-muted">O e-mail é o da sua conta e não muda por aqui.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          {text('phone', 'Telefone', { optional: true, hint: 'Com DDD' })}
          {text('zipCode', 'CEP', { optional: true })}
          {text('street', 'Logradouro', { optional: true, className: 'sm:col-span-2', maxLength: 160 })}
          {text('number', 'Número', { optional: true, maxLength: 20 })}
          {text('complement', 'Complemento', { optional: true, maxLength: 80 })}
          {text('district', 'Bairro', { optional: true, maxLength: 120 })}
          {text('city', 'Município', { optional: true, maxLength: 120 })}
          {text('state', 'UF', { optional: true, hint: 'Exemplo: PE', maxLength: 2 })}
        </div>
      </Card>
      <Card>
        <CardTitle>Contato de emergência</CardTitle>
        <div className="grid gap-4 sm:grid-cols-3">
          {text('contactName', 'Nome', { optional: true, maxLength: 160 })}
          {text('contactRelationship', 'Parentesco', { optional: true, maxLength: 60 })}
          {text('contactPhone', 'Telefone', { optional: true })}
        </div>
      </Card>
      <div className="flex flex-wrap justify-end gap-3">
        <Button variant="ghost" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" loading={saving}>
          Salvar cadastro
        </Button>
      </div>
    </form>
  );
}
