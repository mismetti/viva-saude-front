import type { ReactNode } from 'react';
import * as RTabs from '@radix-ui/react-tabs';
import { cn } from '@/utils/format';

export const Tabs = RTabs.Root;
export const TabsContent = RTabs.Content;

export function TabsList({ label, children }: { label: string; children: ReactNode }) {
  return (
    <RTabs.List aria-label={label} className="flex gap-1 overflow-x-auto border-b border-line [scrollbar-width:thin]">
      {children}
    </RTabs.List>
  );
}

export function TabsTrigger({ value, children, count }: { value: string; children: ReactNode; count?: number }) {
  return (
    <RTabs.Trigger
      value={value}
      className={cn(
        'min-h-12 shrink-0 whitespace-nowrap rounded-t-md px-4 text-[15px] text-ink transition-colors hover:bg-surface',
        'data-[state=active]:font-bold data-[state=active]:text-brand-strong data-[state=active]:shadow-[inset_0_-3px_0_var(--color-brand)]',
      )}
    >
      {children}
      {count !== undefined && <span className="ml-1.5 text-[13px] font-normal text-muted">{count}</span>}
    </RTabs.Trigger>
  );
}
