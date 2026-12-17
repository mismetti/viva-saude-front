import { forwardRef, useEffect, useRef, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { CircleAlert } from 'lucide-react';
import { cn } from '@/utils/format';

const control =
  'w-full rounded-md border-[1.5px] border-line-strong bg-surface px-3.5 text-base text-ink placeholder:text-[#7A847E] transition-colors duration-150 hover:border-[#97A49C] focus-visible:border-brand aria-[invalid=true]:border-danger';

interface FieldProps {
  id: string;
  label: ReactNode;
  hint?: ReactNode;
  error?: string;
  optional?: boolean;
  className?: string;
  children: ReactNode;
}

/** Rótulo visível, dica e erro junto do campo (WCAG 3.3.1 / 3.3.2). */
export function Field({ id, label, hint, error, optional, className, children }: FieldProps) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-[15px] font-bold">
        {label} {optional && <span className="font-normal text-muted">(opcional)</span>}
      </label>
      {children}
      {hint && !error && (
        <p id={`${id}-hint`} className="text-[13px] text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="flex items-center gap-1.5 text-sm text-danger">
          <CircleAlert className="size-4 shrink-0" aria-hidden />
          {error}
        </p>
      )}
    </div>
  );
}

/** Atributos de acessibilidade para ligar o controle ao Field. */
export const fieldA11y = (id: string, error?: string, hint?: boolean) => ({
  id,
  'aria-invalid': error ? true : undefined,
  'aria-describedby': error ? `${id}-error` : hint ? `${id}-hint` : undefined,
});

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Input({ className, ...p }, ref) {
  return <input ref={ref} className={cn(control, 'min-h-12', className)} {...p} />;
});

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(function Select({ className, children, ...p }, ref) {
  return (
    <select ref={ref} className={cn(control, 'min-h-12 pr-8', className)} {...p}>
      {children}
    </select>
  );
});

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(function Textarea({ className, ...p }, ref) {
  return <textarea ref={ref} className={cn(control, 'resize-y py-3 leading-relaxed', className)} {...p} />;
});

/**
 * Resumo de erros focável no topo do formulário: recebe o foco após envio inválido
 * e liga cada item ao campo com problema (UI UX Pro Max — Focusable Error Summary).
 */
export function ErrorSummary({ errors, focusKey }: { errors: { id: string; message: string }[]; focusKey: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (errors.length && focusKey) ref.current?.focus();
  }, [focusKey]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!errors.length) return null;
  return (
    <div ref={ref} tabIndex={-1} role="alert" aria-labelledby="error-summary-title" className="rounded-md bg-danger-soft p-4 text-danger-strong">
      <p id="error-summary-title" className="font-bold">
        Revise {errors.length === 1 ? 'o campo abaixo' : `os ${errors.length} campos abaixo`}:
      </p>
      <ul className="mt-1 list-disc pl-5 text-[15px]">
        {errors.map((e) => (
          <li key={e.id}>
            <a href={`#${e.id}`} className="underline" onClick={(ev) => { ev.preventDefault(); document.getElementById(e.id)?.focus(); }}>
              {e.message}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Opções em pílulas, com semântica de radiogroup e setas do teclado. */
export function ChoiceGroup<T extends string>({
  label,
  options,
  value,
  onChange,
  tone = 'brand',
  size = 'md',
  getLabel,
}: {
  label: string;
  options: readonly T[];
  value: T;
  onChange: (v: T) => void;
  tone?: 'brand' | 'info';
  size?: 'sm' | 'md';
  getLabel?: (v: T) => ReactNode;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKey = (e: React.KeyboardEvent, i: number) => {
    const dir = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    const next = (i + dir + options.length) % options.length;
    onChange(options[next]!);
    refs.current[next]?.focus();
  };
  const on = tone === 'brand' ? 'border-brand-strong bg-brand-strong text-white' : 'border-info bg-info text-white';
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o, i) => {
        const checked = o === value;
        return (
          <button
            key={o}
            ref={(el) => { refs.current[i] = el; }}
            type="button"
            role="radio"
            aria-checked={checked}
            tabIndex={checked ? 0 : -1}
            onClick={() => onChange(o)}
            onKeyDown={(e) => onKey(e, i)}
            className={cn(
              'rounded-full border-[1.5px] font-bold transition-colors duration-150',
              size === 'sm' ? 'min-h-10 px-3.5 text-sm' : 'min-h-11 px-4 text-[15px]',
              checked ? on : 'border-line bg-surface text-ink hover:border-line-strong hover:bg-canvas',
            )}
          >
            {getLabel ? getLabel(o) : o}
          </button>
        );
      })}
    </div>
  );
}
