import type { ReactNode } from 'react';
import * as RT from '@radix-ui/react-tooltip';

/** Dica contextual (Radix): aparece no hover e no foco do teclado. */
export function Tooltip({ content, children, side = 'top' }: { content: ReactNode; children: ReactNode; side?: 'top' | 'bottom' | 'left' | 'right' }) {
  return (
    <RT.Root delayDuration={250}>
      <RT.Trigger asChild>{children}</RT.Trigger>
      <RT.Portal>
        <RT.Content
          side={side}
          sideOffset={6}
          className="animate-fade-in z-[70] max-w-xs rounded-md bg-ink px-3 py-2 text-sm leading-snug text-white shadow-pop"
        >
          {content}
          <RT.Arrow className="fill-ink" />
        </RT.Content>
      </RT.Portal>
    </RT.Root>
  );
}

export const TooltipProvider = RT.Provider;
