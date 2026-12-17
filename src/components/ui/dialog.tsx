import type { ReactNode } from 'react';
import * as RD from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { Button } from './button';
import { cn } from '@/utils/format';

/**
 * Modal acessível (Radix): move o foco para dentro, prende o Tab,
 * fecha com Esc e devolve o foco a quem o abriu.
 */
export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  size = 'md',
  role,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg';
  role?: 'dialog' | 'alertdialog';
}) {
  return (
    <RD.Root open={open} onOpenChange={onOpenChange}>
      <RD.Portal>
        <RD.Overlay className="animate-overlay-in fixed inset-0 z-50 bg-[#101e16]/45" />
        <RD.Content
          role={role}
          className={cn(
            'animate-dialog-in fixed left-1/2 top-1/2 z-50 flex max-h-[calc(100dvh-32px)] w-[calc(100vw-32px)] flex-col overflow-hidden rounded-xl bg-surface shadow-pop',
            size === 'sm' ? 'max-w-md' : size === 'lg' ? 'max-w-2xl' : 'max-w-xl',
          )}
        >
          <div className="flex items-start justify-between gap-4 px-6 pt-6 sm:px-7">
            <div className="flex flex-col gap-1">
              <RD.Title className="font-display text-[22px] font-bold leading-tight">{title}</RD.Title>
              {description ? (
                <RD.Description className="text-[15px] text-muted">{description}</RD.Description>
              ) : (
                <RD.Description className="sr-only">Janela de diálogo</RD.Description>
              )}
            </div>
            <RD.Close asChild>
              <Button variant="ghost" size="icon" aria-label="Fechar" className="size-10 shrink-0">
                <X className="size-5" aria-hidden />
              </Button>
            </RD.Close>
          </div>
          <div className="overflow-y-auto px-6 py-5 sm:px-7">{children}</div>
          {footer && <div className="flex flex-wrap justify-end gap-3 border-t border-line px-6 py-4 sm:px-7">{footer}</div>}
        </RD.Content>
      </RD.Portal>
    </RD.Root>
  );
}

/** Confirmação antes de ações destrutivas. */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  onConfirm,
  loading,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: string;
  description: ReactNode;
  confirmLabel: string;
  onConfirm: () => void;
  loading?: boolean;
}) {
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      size="sm"
      role="alertdialog"
      footer={
        <>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button variant="danger" onClick={onConfirm} loading={loading}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="text-[15px] leading-relaxed">{description}</div>
    </Dialog>
  );
}
