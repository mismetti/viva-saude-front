import { useRef, useState, type DragEvent } from 'react';
import { CheckCircle2, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/contexts/ToastContext';
import { healthRecordService } from '@/services/health-record-service';
import { cn } from '@/utils/format';

const ACCEPT = ['application/pdf', 'image/jpeg', 'image/png'];

/** Envio simulado de documento: nada sai do navegador. */
export function DocumentUpload({ patientId, onUploaded, autoFocus }: { patientId: string; onUploaded: () => void; autoFocus?: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const toast = useToast();
  const [state, setState] = useState<{ status: 'idle' | 'loading' | 'done'; name?: string; error?: string }>({ status: 'idle' });
  const [drag, setDrag] = useState(false);

  const send = async (file?: File) => {
    if (!file) return;
    if (!ACCEPT.includes(file.type)) {
      setState({ status: 'idle', error: 'Envie um arquivo PDF, JPG ou PNG.' });
      return;
    }
    setState({ status: 'loading', name: file.name });
    try {
      await healthRecordService.uploadDocument(patientId, { name: file.name, size: file.size });
      setState({ status: 'done', name: file.name });
      toast.success('Documento enviado.', 'Ele aparece no seu histórico como “Informado por você”.');
      onUploaded();
    } catch (e) {
      setState({ status: 'idle', error: e instanceof Error ? e.message : 'Não foi possível enviar.' });
    }
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDrag(false);
    void send(e.dataTransfer.files[0]);
  };

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
      onDragLeave={() => setDrag(false)}
      onDrop={onDrop}
      className={cn('flex flex-col items-start gap-3 rounded-xl border-[1.5px] border-dashed bg-surface p-5 transition-colors', drag ? 'border-brand bg-brand-soft/40' : 'border-line-strong')}
    >
      <strong className="text-base">Enviar um documento</strong>
      <p className="text-sm leading-relaxed text-muted">
        PDF ou foto de um resultado que você recebeu em papel (até 10 MB). Ele ficará marcado como “Informado por você”. Você também pode arrastar o arquivo para cá.
      </p>
      <input ref={input} type="file" accept={ACCEPT.join(',')} className="sr-only" id="doc-upload" onChange={(e) => void send(e.target.files?.[0])} tabIndex={-1} />
      {state.status === 'loading' ? (
        <div role="status" aria-busy="true" className="flex w-full flex-col gap-2">
          <span className="text-sm">Enviando {state.name}…</span>
          <span className="h-2 overflow-hidden rounded-full bg-line">
            <span className="block h-full w-2/3 animate-pulse rounded-full bg-brand" />
          </span>
        </div>
      ) : (
        <Button variant="secondary" autoFocus={autoFocus} icon={<Upload className="size-[18px]" aria-hidden />} onClick={() => input.current?.click()}>
          Escolher arquivo
        </Button>
      )}
      {state.status === 'done' && (
        <p role="status" className="flex items-center gap-2 text-[15px] text-brand-strong">
          <CheckCircle2 className="size-5" aria-hidden /> <strong>{state.name}</strong> enviado (simulação).
        </p>
      )}
      {state.error && <p role="alert" className="text-sm text-danger">{state.error}</p>}
    </div>
  );
}
