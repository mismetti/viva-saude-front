import { cn } from '@/utils/format';

/** Interruptor acessível (role="switch"). */
export function Switch({
  checked,
  onChange,
  labelledBy,
  disabled,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  labelledBy: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-labelledby={labelledBy}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative h-8 w-[52px] shrink-0 rounded-full transition-colors duration-200 disabled:opacity-50',
        checked ? 'bg-brand' : 'bg-line-strong',
      )}
    >
      <span
        aria-hidden
        className={cn(
          'absolute top-1 size-6 rounded-full bg-white shadow transition-[left] duration-200',
          checked ? 'left-6' : 'left-1',
        )}
      />
    </button>
  );
}
