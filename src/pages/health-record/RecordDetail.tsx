import { useState } from 'react';
import { Download, History, Pencil, Trash2 } from 'lucide-react';
import { SourceBadge, VerificationBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { ErrorState, LoadingBlock, Notice } from '@/components/ui/feedback';
import { Field, Select, Textarea, fieldA11y } from '@/components/ui/form';
import { useToast } from '@/contexts/ToastContext';
import { useAsync } from '@/hooks/useAsync';
import {
  errorText,
  prontuarioService,
  type ApiCategory,
  type ApiVerification,
  type RecordHeader,
  type Revision,
} from '@/services/prontuario-service';
import { formatDate, formatTime } from '@/utils/format';
import { RecordForm } from './RecordForm';
import {
  DETAIL_FIELDS,
  REVISION_LABEL,
  VERIFICATION_LABEL,
  categoryLabel,
  detailText,
  eventDateText,
  toSource,
  toVerification,
} from './record-config';

const when = (iso: string) => `${formatDate(iso)} às ${formatTime(iso)}`;

/** Detalhe de um registro: carrega os textos completos só quando a pessoa abre. */
export function RecordDetail({
  target,
  onClose,
  patient,
  userId,
  professional,
  onChanged,
}: {
  target: { id: string; category: ApiCategory } | null;
  onClose: () => void;
  patient: string;
  userId: string;
  professional: boolean;
  /** Algo mudou (correção, exclusão, verificação): a lista recarrega. */
  onChanged: () => void;
}) {
  return (
    <Dialog open={!!target} onOpenChange={(o) => !o && onClose()} size="lg" title={target ? categoryLabel(target.category) : ''}>
      {target && (
        <DetailBody
          key={target.id}
          target={target}
          patient={patient}
          userId={userId}
          professional={professional}
          onClose={onClose}
          onChanged={onChanged}
        />
      )}
    </Dialog>
  );
}

function DetailBody({
  target,
  patient,
  userId,
  professional,
  onClose,
  onChanged,
}: {
  target: { id: string; category: ApiCategory };
  patient: string;
  userId: string;
  professional: boolean;
  onClose: () => void;
  onChanged: () => void;
}) {
  const toast = useToast();
  const { data, loading, error, retry, setData } = useAsync(() => prontuarioService.find(patient, target.category, target.id), [target.id]);
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showRevisions, setShowRevisions] = useState(false);
  const [revKey, setRevKey] = useState(0);
  const [busy, setBusy] = useState(false);

  if (loading) return <LoadingBlock label="Carregando registro" rows={3} />;
  if (error || !data) return <ErrorState message={error ?? 'Registro não encontrado.'} onRetry={retry} />;

  const r = data.record;
  const p = r.provenance;
  const owner = !!p.recordedById && p.recordedById === userId;
  const fields = DETAIL_FIELDS[r.category];

  const verify = async (status: ApiVerification) => {
    setBusy(true);
    try {
      const header = await prontuarioService.verify(patient, r.id, status);
      setData({ ...data, record: header });
      setRevKey((k) => k + 1);
      onChanged();
      toast.success('Verificação atualizada.');
    } catch (e) {
      toast.error('Não foi possível atualizar a verificação.', errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const openFile = async () => {
    setBusy(true);
    try {
      await prontuarioService.openDocument(patient, r.id, String(data.details.fileName ?? 'documento'));
    } catch (e) {
      toast.error('Não foi possível abrir o arquivo.', errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <h3 className="text-xl font-bold">{r.title}</h3>
        <span className="flex flex-wrap gap-2">
          <SourceBadge source={toSource(p.source)} label={professional && p.source === 'PACIENTE' ? 'Informado pelo paciente' : undefined} />
          <VerificationBadge value={toVerification(p.verificationStatus)} />
          {r.correctedAt && <span className="text-[13px] font-bold text-muted">Corrigido em {formatDate(r.correctedAt)}</span>}
        </span>
      </div>

      {p.source === 'PACIENTE' && (
        <Notice tone="warning">Registro informado pelo paciente. Não substitui um registro oficial.</Notice>
      )}

      <dl className="grid grid-cols-[minmax(130px,auto)_1fr] gap-x-4 gap-y-2.5 text-[15px]">
        <dt className="text-muted">Quando aconteceu</dt>
        <dd>{eventDateText(r.eventDate, r.eventDatePrecision)}</dd>
        {r.healthUnitName && (
          <>
            <dt className="text-muted">Unidade</dt>
            <dd>{r.healthUnitName}</dd>
          </>
        )}
        {fields.map((f) => {
          const text = detailText(f, data.details[f.key]);
          return text ? (
            <Row key={f.key} label={f.label}>
              <span className="whitespace-pre-line">{text}</span>
            </Row>
          ) : null;
        })}
        {data.notes && (
          <Row label="Observações">
            <span className="whitespace-pre-line">{data.notes}</span>
          </Row>
        )}
      </dl>

      <section aria-labelledby="prov-title" className="rounded-lg border border-line bg-canvas px-4 py-3.5">
        <h4 id="prov-title" className="mb-2 text-[15px] font-bold">
          Rastreabilidade
        </h4>
        <dl className="grid grid-cols-[minmax(130px,auto)_1fr] gap-x-4 gap-y-1.5 text-sm">
          <dt className="text-muted">Origem</dt>
          <dd>{p.sourceLabel ?? p.source}</dd>
          {p.informationSource && <Row label="Fonte da informação">{p.informationSource}</Row>}
          {p.recordedBy && <Row label="Responsável">{p.recordedBy}</Row>}
          <dt className="text-muted">Registrado em</dt>
          <dd>{when(p.recordedAt)}</dd>
          <dt className="text-muted">Verificação</dt>
          <dd>
            {VERIFICATION_LABEL[p.verificationStatus]}
            {p.verifiedBy && ` por ${p.verifiedBy}`}
            {p.verifiedAt && ` em ${formatDate(p.verifiedAt)}`}
          </dd>
          {p.externalId && <Row label="Id na origem">{p.externalId}</Row>}
        </dl>
      </section>

      {professional && (
        <Field id="verify" label="Verificação do registro" hint="Confirme a informação com o paciente ou com um documento.">
          <Select
            {...fieldA11y('verify', undefined, true)}
            value={p.verificationStatus}
            disabled={busy}
            onChange={(e) => void verify(e.target.value as ApiVerification)}
          >
            {(Object.keys(VERIFICATION_LABEL) as ApiVerification[]).map((v) => (
              <option key={v} value={v}>
                {VERIFICATION_LABEL[v]}
              </option>
            ))}
          </Select>
        </Field>
      )}

      {!owner && (
        <p className="text-sm text-muted">
          {p.recordedById ? 'Só quem fez este registro pode corrigir ou excluir.' : 'Registro importado: não pode ser corrigido nem excluído por aqui.'}
        </p>
      )}

      <div className="flex flex-wrap gap-2.5 border-t border-line pt-4">
        {r.category === 'DOCUMENTO' && (
          <Button variant="secondary" icon={<Download className="size-4" aria-hidden />} loading={busy} onClick={() => void openFile()}>
            Abrir arquivo
          </Button>
        )}
        {owner && (
          <>
            <Button variant="ghost" icon={<Pencil className="size-4" aria-hidden />} onClick={() => setEditing(true)}>
              Corrigir
            </Button>
            <Button variant="ghost" className="text-danger" icon={<Trash2 className="size-4" aria-hidden />} onClick={() => setDeleting(true)}>
              Excluir
            </Button>
          </>
        )}
        <Button variant="ghost" icon={<History className="size-4" aria-hidden />} onClick={() => setShowRevisions((s) => !s)} aria-expanded={showRevisions}>
          {showRevisions ? 'Esconder alterações' : 'Ver alterações'}
        </Button>
      </div>

      {showRevisions && <Revisions key={revKey} patient={patient} header={r} />}

      <RecordForm
        open={editing}
        onOpenChange={setEditing}
        patient={patient}
        professional={professional}
        existing={data}
        onSaved={(saved) => {
          setEditing(false);
          setData(saved);
          setRevKey((k) => k + 1);
          onChanged();
          toast.success('Correção salva.', 'A versão anterior ficou no histórico de alterações.');
        }}
      />
      <DeleteDialog
        open={deleting}
        onOpenChange={setDeleting}
        patient={patient}
        record={r}
        onDeleted={() => {
          setDeleting(false);
          onChanged();
          onClose();
          toast.success('Registro excluído.', 'Ele sai do histórico, mas fica guardado com o motivo.');
        }}
      />
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <>
      <dt className="text-muted">{label}</dt>
      <dd>{children}</dd>
    </>
  );
}

function DeleteDialog({
  open,
  onOpenChange,
  patient,
  record,
  onDeleted,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  patient: string;
  record: RecordHeader;
  onDeleted: () => void;
}) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const submit = async () => {
    if (!reason.trim()) return setError('Informe o motivo da exclusão.');
    setSaving(true);
    setError(null);
    try {
      await prontuarioService.remove(patient, record.id, record.version, reason.trim());
      setReason('');
      onDeleted();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setSaving(false);
    }
  };
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      size="sm"
      role="alertdialog"
      title="Excluir este registro?"
      description={`“${record.title}” sai do histórico e das buscas. Ele não é apagado: fica guardado com quem excluiu, quando e por quê.`}
      footer={
        <>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button variant="danger" loading={saving} onClick={() => void submit()}>
            Excluir registro
          </Button>
        </>
      }
    >
      <Field id="del-reason" label="Motivo" error={error ?? undefined} hint="Exemplo: registro duplicado.">
        <Textarea {...fieldA11y('del-reason', error ?? undefined, true)} rows={3} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} />
      </Field>
    </Dialog>
  );
}

/** Histórico de alterações: o que mudou, quem, quando, por quê e como era antes. */
function Revisions({ patient, header }: { patient: string; header: RecordHeader }) {
  const { data, loading, error, retry } = useAsync(() => prontuarioService.revisions(patient, header.id), [header.id]);
  if (loading) return <LoadingBlock label="Carregando alterações" rows={2} />;
  if (error) return <ErrorState message={error} onRetry={retry} />;
  if (!data?.items.length) return <p className="text-[15px] text-muted">Este registro nunca foi alterado.</p>;
  return (
    <section aria-label="Histórico de alterações">
      <ol className="flex flex-col gap-3">
        {data.items.map((rev) => (
          <RevisionItem key={rev.version} rev={rev} category={header.category} />
        ))}
      </ol>
    </section>
  );
}

function RevisionItem({ rev, category }: { rev: Revision; category: ApiCategory }) {
  const prev = rev.previous ?? {};
  const pr = prev.record;
  const details = prev.details ?? {};
  return (
    <li className="rounded-lg border border-line px-4 py-3 text-[15px]">
      <p className="font-bold">
        {REVISION_LABEL[rev.change]} · {when(rev.changedAt)}
      </p>
      <p className="text-sm text-muted">
        {rev.changedBy ?? 'Responsável não identificado'}
        {rev.reason && ` · Motivo: ${rev.reason}`}
      </p>
      {pr && (
        <details className="mt-2">
          <summary className="cursor-pointer text-sm font-bold text-brand-strong">Como era antes</summary>
          <dl className="mt-2 grid grid-cols-[minmax(130px,auto)_1fr] gap-x-4 gap-y-1 text-sm">
            {pr.title && <Row label="Título">{pr.title}</Row>}
            {pr.eventDate && <Row label="Quando aconteceu">{eventDateText(pr.eventDate, pr.eventDatePrecision)}</Row>}
            {pr.healthUnitName && <Row label="Unidade">{pr.healthUnitName}</Row>}
            {pr.provenance?.verificationStatus && <Row label="Verificação">{VERIFICATION_LABEL[pr.provenance.verificationStatus]}</Row>}
            {DETAIL_FIELDS[category].map((f) => {
              const t = detailText(f, details[f.key]);
              return t ? (
                <Row key={f.key} label={f.label}>
                  <span className="whitespace-pre-line">{t}</span>
                </Row>
              ) : null;
            })}
            {prev.notes && <Row label="Observações">{prev.notes}</Row>}
          </dl>
        </details>
      )}
    </li>
  );
}
