import type { ReactNode } from 'react';
import { ShieldCheck, Stethoscope, UserRound } from 'lucide-react';
import type { AppointmentStatus, RecordSource, Verification } from '@/types';
import { cn } from '@/utils/format';

export type BadgeTone = 'brand' | 'brandSolid' | 'info' | 'warning' | 'danger' | 'neutral' | 'highlight' | 'outline';

const tones: Record<BadgeTone, string> = {
  brand: 'bg-brand-soft text-brand-strong',
  brandSolid: 'bg-brand text-white',
  info: 'bg-info-soft text-info',
  warning: 'bg-warning-soft text-warning',
  danger: 'bg-danger-soft text-danger-strong',
  neutral: 'bg-[#EEF2EF] text-ink',
  highlight: 'bg-highlight text-ink',
  outline: 'border border-line bg-surface text-muted',
};

export function Badge({ tone = 'neutral', className, children }: { tone?: BadgeTone; className?: string; children: ReactNode }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[13px] font-bold leading-5',
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

const SOURCE_META: Record<RecordSource, { label: string; short: string; className: string; Icon: typeof ShieldCheck }> = {
  oficial: { label: 'Fonte oficial', short: 'Fonte oficial', className: 'bg-brand-soft text-brand-strong', Icon: ShieldCheck },
  profissional: { label: 'Registrado por profissional', short: 'Profissional', className: 'bg-info-soft text-info', Icon: Stethoscope },
  paciente: {
    label: 'Informado por você',
    short: 'Informado por você',
    className: 'bg-warning-soft text-warning border-[1.5px] border-dashed border-[#C99A3B]',
    Icon: UserRound,
  },
};

/**
 * Indicador da origem do registro. Ícone, texto e estilo diferentes para cada origem —
 * nunca só a cor. Registros do paciente têm borda tracejada para não parecerem oficiais.
 */
export function SourceBadge({ source, short, label }: { source: RecordSource; short?: boolean; label?: string }) {
  const m = SOURCE_META[source];
  return (
    <span className={cn('inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[13px] font-bold leading-5', m.className)}>
      <m.Icon className="size-3.5" aria-hidden />
      {label ?? (short ? m.short : m.label)}
    </span>
  );
}

export const sourceLabel = (s: RecordSource) => SOURCE_META[s].label;

const VERIFICATION: Record<Verification, { label: string; className: string }> = {
  verificado: { label: 'Verificado', className: 'border-[#B9D9C6] text-brand-strong' },
  nao_verificado: { label: 'Não verificado', className: 'border-line text-muted' },
  aguardando: { label: 'Aguardando resultado', className: 'border-[#E8CF95] text-warning' },
};

export function VerificationBadge({ value }: { value: Verification }) {
  const v = VERIFICATION[value];
  return (
    <span className={cn('inline-flex whitespace-nowrap rounded-full border bg-surface px-2.5 py-0.5 text-[13px] font-bold leading-5', v.className)}>
      {v.label}
    </span>
  );
}

export const APPOINTMENT_STATUS: Record<AppointmentStatus, { label: string; tone: BadgeTone }> = {
  pendente: { label: 'Pendente', tone: 'warning' },
  em_analise: { label: 'Em análise', tone: 'info' },
  aceita: { label: 'Aceita', tone: 'brand' },
  agendada: { label: 'Agendada', tone: 'brandSolid' },
  concluida: { label: 'Concluída', tone: 'neutral' },
  cancelada: { label: 'Cancelada', tone: 'danger' },
  faltou: { label: 'Não compareceu', tone: 'neutral' },
};

export function StatusBadge({ status }: { status: AppointmentStatus }) {
  const s = APPOINTMENT_STATUS[status];
  return <Badge tone={s.tone}>{s.label}</Badge>;
}
