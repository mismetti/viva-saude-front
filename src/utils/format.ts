import { differenceInYears, format, formatDistanceToNow, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const toDate = (d: string | Date) => (typeof d === 'string' ? parseISO(d) : d);

/** 18/12/2026 */
export const formatDate = (d: string | Date) => format(toDate(d), 'dd/MM/yyyy');
/** 18 dez 2026 */
export const formatDateShort = (d: string | Date) => format(toDate(d), "dd MMM yyyy", { locale: ptBR });
/** sexta-feira, 18 de dezembro de 2026 */
export const formatDateLong = (d: string | Date) => format(toDate(d), "EEEE, d 'de' MMMM 'de' yyyy", { locale: ptBR });
/** 14h30 */
export const formatTime = (d: string | Date) => format(toDate(d), "HH'h'mm");
/** dez/2026 */
export const formatMonth = (yyyyMm: string) => format(parseISO(`${yyyyMm}-01`), 'MMM/yyyy', { locale: ptBR });
export const formatMonthShort = (yyyyMm: string) => format(parseISO(`${yyyyMm}-01`), 'MMM', { locale: ptBR });
export const fromNow = (d: string | Date) => formatDistanceToNow(toDate(d), { locale: ptBR, addSuffix: true });
export const ageFrom = (birth: string) => differenceInYears(new Date(), parseISO(birth));

export const formatNumber = (n: number) => n.toLocaleString('pt-BR');
export const formatPercent = (n: number, digits = 0) =>
  `${(n * 100).toLocaleString('pt-BR', { maximumFractionDigits: digits })}%`;

/** Remove acentos e caixa para buscas. */
export const normalize = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export const initials = (name: string) =>
  name
    .replace(/^(Dra?\.)\s+/i, '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('');

export const uid = (prefix: string) => `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
