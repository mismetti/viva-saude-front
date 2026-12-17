import { useMemo, useState, type FormEvent } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Notice } from '@/components/ui/feedback';
import { Field, Input, Select, Textarea, fieldA11y } from '@/components/ui/form';
import { UnitPicker } from '@/components/forms/UnitPicker';
import {
  errorText,
  prontuarioService,
  type ApiCategory,
  type ApiSource,
  type DatePrecision,
  type RecordInput,
  type RecordResponse,
} from '@/services/prontuario-service';
import { CATEGORIES, DETAIL_FIELDS, MEDICATION_KIND, PRECISION_LABEL, PROFESSIONAL_ONLY, TITLE_LABEL, categoryLabel, type FieldDef } from './record-config';

interface Param {
  name: string;
  value: string;
  unit: string;
  referenceRange: string;
}

const today = () => new Date().toISOString().slice(0, 10);

/**
 * Criar ou corrigir um registro de qualquer categoria.
 * Na correção, origem, fonte da informação e autor não aparecem: a API não deixa mudar.
 */
export function RecordForm({
  open,
  onOpenChange,
  patient,
  professional,
  existing,
  initialCategory,
  lockCategory,
  initialTitle,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  patient: string;
  professional: boolean;
  /** Presente = correção. */
  existing?: RecordResponse | null;
  initialCategory?: ApiCategory;
  /** Esconde a escolha de categoria (ex.: na carteira de vacinação, é sempre vacina). */
  lockCategory?: boolean;
  initialTitle?: string;
  onSaved: (r: RecordResponse) => void;
}) {
  const correcting = !!existing;
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      title={
        correcting
          ? `Corrigir ${categoryLabel(existing!.record.category).toLowerCase()}`
          : lockCategory && initialCategory
            ? `Registrar ${categoryLabel(initialCategory).toLowerCase()}`
            : 'Novo registro'
      }
      description={
        correcting
          ? 'A versão atual fica guardada no histórico de alterações, junto com o motivo.'
          : professional
            ? 'O registro fica com o seu nome como responsável.'
            : 'O registro aparece com o selo “Informado por você” e fica como não verificado.'
      }
    >
      {open && (
        <FormBody
          key={existing?.record.id ?? 'new'}
          patient={patient}
          professional={professional}
          existing={existing ?? null}
          initialCategory={initialCategory}
          lockCategory={lockCategory}
          initialTitle={initialTitle}
          onCancel={() => onOpenChange(false)}
          onSaved={onSaved}
        />
      )}
    </Dialog>
  );
}

function FormBody({
  patient,
  professional,
  existing,
  initialCategory,
  lockCategory,
  initialTitle,
  onCancel,
  onSaved,
}: {
  patient: string;
  professional: boolean;
  existing: RecordResponse | null;
  initialCategory?: ApiCategory;
  lockCategory?: boolean;
  initialTitle?: string;
  onCancel: () => void;
  onSaved: (r: RecordResponse) => void;
}) {
  const r = existing?.record;
  const allowed = CATEGORIES.filter((c) => professional || !PROFESSIONAL_ONLY.includes(c.value));
  const [category, setCategory] = useState<ApiCategory>(r?.category ?? (initialCategory && allowed.some((c) => c.value === initialCategory) ? initialCategory : allowed[0]!.value));
  const [title, setTitle] = useState(r?.title ?? initialTitle ?? '');
  const [eventDate, setEventDate] = useState(r?.eventDate ?? '');
  const [precision, setPrecision] = useState<DatePrecision>(r?.eventDatePrecision ?? 'DIA');
  const [healthUnitId, setHealthUnitId] = useState(r?.healthUnitId ?? '');
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [source, setSource] = useState<ApiSource>('PROFISSIONAL_SAUDE');
  const [informationSource, setInformationSource] = useState('');
  const [reason, setReason] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [details, setDetails] = useState<Record<string, string>>(() => initialDetails(existing));
  const [params, setParams] = useState<Param[]>(() =>
    ((existing?.details.parameters as Partial<Param>[] | undefined) ?? []).map((p) => ({
      name: p.name ?? '',
      value: p.value ?? '',
      unit: p.unit ?? '',
      referenceRange: p.referenceRange ?? '',
    })),
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const fields = useMemo(
    () =>
      DETAIL_FIELDS[category].filter(
        (f) => !f.readOnly && (professional || !f.professionalOnly) && !(category === 'DOCUMENTO' && f.key !== 'type'),
      ),
    [category, professional],
  );

  const setDetail = (k: string, v: string) => setDetails((d) => ({ ...d, [k]: v }));

  const validate = () => {
    const e: Record<string, string> = {};
    if (!title.trim()) e.title = 'Informe o título.';
    if (!eventDate) e.eventDate = 'Informe a data do evento.';
    else if (eventDate > today()) e.eventDate = 'A data do evento não pode ser futura.';
    for (const f of fields) if (f.required && f.type !== 'params' && !details[f.key]?.trim()) e[f.key] = `Preencha: ${f.label.toLowerCase()}.`;
    if (!professional && category === 'CONDICAO' && details.kind === 'DIAGNOSTICO') e.kind = 'Diagnóstico só pode ser registrado por profissional.';
    if (professional && !existing && source === 'UNIDADE_SAUDE' && !healthUnitId) e.healthUnitId = 'Informe a unidade de saúde.';
    if (category === 'DOCUMENTO' && !existing && !file) e.file = 'Escolha o arquivo (PDF, JPEG ou PNG, até 10 MB).';
    if (file && file.size > 10 * 1024 * 1024) e.file = 'O arquivo passa de 10 MB.';
    if (params.some((p) => !p.name.trim() || !p.value.trim())) e.parameters = 'Cada resultado precisa de nome e valor.';
    if (existing && !reason.trim()) e.reason = 'Informe o motivo da correção.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    setApiError(null);
    if (!validate()) return;
    const record: RecordInput = {
      title,
      eventDate,
      eventDatePrecision: precision,
      healthUnitId: healthUnitId || undefined,
      encounterId: r?.encounterId,
      notes,
      ...(existing ? {} : { source: professional ? source : 'PACIENTE', informationSource }),
    };
    const body: Record<string, unknown> = {};
    for (const f of fields) if (f.type !== 'params') body[f.key] = details[f.key];
    if (category === 'EXAME') body.parameters = params.map((p) => ({ ...p }));
    // A correção substitui todos os campos: o que a tela não mostra (tipo do medicamento, prescrição de origem…)
    // segue com o valor atual. Do documento, só o tipo muda.
    if (existing && category !== 'DOCUMENTO') {
      for (const [k, v] of Object.entries(existing.details ?? {})) if (k !== 'excerpt' && !(k in body)) body[k] = v;
    }
    if (professional && !existing && category === 'MEDICAMENTO' && source === 'PACIENTE') body.kind = 'DECLARADO_PACIENTE';
    setSaving(true);
    try {
      const saved = existing
        ? await prontuarioService.correct(patient, category, existing.record.id, existing.record.version, reason, record, body)
        : category === 'DOCUMENTO'
          ? await prontuarioService.uploadDocument(patient, record, details.type ?? 'OUTRO', file!)
          : await prontuarioService.create(patient, category, record, body);
      onSaved(saved);
    } catch (e) {
      setApiError(errorText(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      {apiError && (
        <Notice tone="danger" title="Não foi possível salvar" live>
          {apiError}
        </Notice>
      )}

      {!existing && !lockCategory && (
        <Field id="rf-category" label="Categoria">
          <Select id="rf-category" value={category} onChange={(e) => setCategory(e.target.value as ApiCategory)}>
            {allowed.map((c) => (
              <option key={c.value} value={c.value}>
                {c.singular}
              </option>
            ))}
          </Select>
        </Field>
      )}

      <Field id="rf-title" label={TITLE_LABEL[category]} error={errors.title}>
        <Input {...fieldA11y('rf-title', errors.title)} value={title} maxLength={200} onChange={(e) => setTitle(e.target.value)} />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="rf-date" label="Quando aconteceu" error={errors.eventDate}>
          <Input {...fieldA11y('rf-date', errors.eventDate)} type="date" max={today()} value={eventDate} onChange={(e) => setEventDate(e.target.value)} />
        </Field>
        <Field id="rf-precision" label="Precisão da data" hint="Use “só o mês” ou “só o ano” se não souber o dia.">
          <Select {...fieldA11y('rf-precision', undefined, true)} value={precision} onChange={(e) => setPrecision(e.target.value as DatePrecision)}>
            {(Object.keys(PRECISION_LABEL) as DatePrecision[]).map((p) => (
              <option key={p} value={p}>
                {PRECISION_LABEL[p]}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      {professional && !existing && (
        <Field id="rf-source" label="Origem" hint="Relato do paciente entra como não verificado.">
          <Select {...fieldA11y('rf-source', undefined, true)} value={source} onChange={(e) => setSource(e.target.value as ApiSource)}>
            <option value="PROFISSIONAL_SAUDE">Registrado por mim</option>
            <option value="UNIDADE_SAUDE">Registro da unidade de saúde</option>
            <option value="PACIENTE">Relato do paciente na consulta</option>
          </Select>
        </Field>
      )}

      {!existing && (
        <Field id="rf-info" label="De onde veio a informação" optional hint="Exemplo: caderneta de vacinação em papel, receita, memória.">
          <Input {...fieldA11y('rf-info', undefined, true)} value={informationSource} maxLength={160} onChange={(e) => setInformationSource(e.target.value)} />
        </Field>
      )}

      <Field id="rf-unit" label="Unidade de saúde" optional={!(professional && source === 'UNIDADE_SAUDE' && !existing)} error={errors.healthUnitId}>
        <UnitPicker
          id="rf-unit"
          value={healthUnitId}
          valueName={r?.healthUnitName}
          onChange={(id) => setHealthUnitId(id)}
          invalid={!!errors.healthUnitId}
          describedBy={errors.healthUnitId ? 'rf-unit-error' : undefined}
        />
      </Field>

      {category === 'DOCUMENTO' && !existing && (
        <Field id="rf-file" label="Arquivo" hint="PDF, JPEG ou PNG, até 10 MB." error={errors.file}>
          <Input
            {...fieldA11y('rf-file', errors.file, true)}
            type="file"
            accept="application/pdf,image/jpeg,image/png"
            className="py-2.5"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
        </Field>
      )}
      {category === 'DOCUMENTO' && existing && (
        <Notice>O arquivo não muda na correção. Para trocar o arquivo, exclua este registro e envie outro.</Notice>
      )}
      {category === 'MEDICAMENTO' && existing && (
        <Notice>O tipo do registro ({(MEDICATION_KIND.find(([v]) => v === existing.details.kind)?.[1] ?? 'não informado').toLowerCase()}) não pode ser corrigido. Se estiver errado, exclua e registre de novo.</Notice>
      )}

      {fields.filter((f) => !(existing && f.fixed)).map((f) => (
        <DetailInput key={f.key} f={f} professional={professional} value={details[f.key] ?? ''} error={errors[f.key]} onChange={(v) => setDetail(f.key, v)} />
      ))}

      {category === 'EXAME' && <ParamsEditor params={params} setParams={setParams} error={errors.parameters} />}

      <Field id="rf-notes" label="Observações" optional>
        <Textarea {...fieldA11y('rf-notes')} rows={3} maxLength={2000} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </Field>

      {existing && (
        <Field id="rf-reason" label="Motivo da correção" error={errors.reason} hint="Fica registrado no histórico de alterações.">
          <Textarea {...fieldA11y('rf-reason', errors.reason, true)} rows={2} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} />
        </Field>
      )}

      <div className="flex flex-wrap justify-end gap-3 border-t border-line pt-4">
        <Button variant="ghost" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" loading={saving}>
          {existing ? 'Salvar correção' : 'Salvar registro'}
        </Button>
      </div>
    </form>
  );
}

function initialDetails(existing: RecordResponse | null): Record<string, string> {
  if (!existing) return {};
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(existing.details ?? {})) if (typeof v === 'string') out[k] = v;
  return out;
}

function DetailInput({ f, professional, value, error, onChange }: { f: FieldDef; professional: boolean; value: string; error?: string; onChange: (v: string) => void }) {
  const id = `rf-d-${f.key}`;
  const a11y = fieldA11y(id, error, !!f.hint);
  const options = !professional && f.patientOptions ? f.patientOptions : f.options;
  return (
    <Field id={id} label={f.label} hint={f.hint} error={error} optional={!f.required}>
      {f.type === 'select' ? (
        <Select {...a11y} value={value} onChange={(e) => onChange(e.target.value)}>
          {/* Quando a lista já tem um "não informado", ele é a opção vazia. */}
          {(f.required || !options?.some(([v]) => v.startsWith('NAO_'))) && <option value="">{f.required ? 'Escolha' : 'Não informado'}</option>}
          {options?.map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </Select>
      ) : f.type === 'textarea' ? (
        <Textarea {...a11y} rows={3} value={value} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <Input {...a11y} type={f.type === 'date' ? 'date' : 'text'} value={value} onChange={(e) => onChange(e.target.value)} />
      )}
    </Field>
  );
}

function ParamsEditor({ params, setParams, error }: { params: Param[]; setParams: (p: Param[]) => void; error?: string }) {
  const update = (i: number, k: keyof Param, v: string) => setParams(params.map((p, j) => (j === i ? { ...p, [k]: v } : p)));
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 text-[15px] font-bold">
        Resultados <span className="font-normal text-muted">(opcional)</span>
      </legend>
      {params.map((p, i) => (
        <div key={i} className="grid grid-cols-2 gap-2 sm:grid-cols-[2fr_1fr_1fr_1.5fr_auto]">
          <Input aria-label={`Parâmetro ${i + 1}`} placeholder="Parâmetro" value={p.name} onChange={(e) => update(i, 'name', e.target.value)} />
          <Input aria-label={`Valor ${i + 1}`} placeholder="Valor" value={p.value} onChange={(e) => update(i, 'value', e.target.value)} />
          <Input aria-label={`Unidade ${i + 1}`} placeholder="Unidade" value={p.unit} onChange={(e) => update(i, 'unit', e.target.value)} />
          <Input aria-label={`Referência ${i + 1}`} placeholder="Referência" value={p.referenceRange} onChange={(e) => update(i, 'referenceRange', e.target.value)} />
          <Button variant="ghost" size="icon" aria-label={`Remover resultado ${i + 1}`} onClick={() => setParams(params.filter((_, j) => j !== i))}>
            <Trash2 className="size-4" aria-hidden />
          </Button>
        </div>
      ))}
      {error && <p className="text-sm text-danger">{error}</p>}
      <Button
        variant="ghost"
        size="sm"
        className="self-start"
        icon={<Plus className="size-4" aria-hidden />}
        onClick={() => setParams([...params, { name: '', value: '', unit: '', referenceRange: '' }])}
      >
        Adicionar resultado
      </Button>
    </fieldset>
  );
}
