import { http } from './http';

/**
 * Estatísticas (API real). Tudo chega já agregado e anonimizado pelo servidor (LGPD art. 12):
 * nenhum registro individual passa por aqui, e grupos com poucas pessoas vêm ocultos.
 */

export interface CountItem {
  group: string;
  /** Ausente (ou null) quando o grupo foi ocultado por ter poucas pessoas. */
  count?: number | null;
  suppressed: boolean;
}

/** Item pronto para os gráficos. */
export interface Bucket {
  label: string;
  count: number;
  /** true quando o grupo tem menos pessoas que o mínimo (k-anonimato). */
  suppressed: boolean;
}

export type ServiceCategory = 'SAUDE_MENTAL' | 'ATENCAO_BASICA' | 'ESPECIALIDADES';

export interface HealthFilters {
  months: number;
  /** '' = todos */
  municipality: string;
  /** '' = todas */
  category: ServiceCategory | '';
}

export interface HealthIndicators {
  period: { fromMonth: string; toMonth: string; months: number };
  filters: { municipality?: string; category?: ServiceCategory };
  summary: {
    encounters: CountItem;
    patientsAttended: CountItem;
    referrals: CountItem;
    referralsConcluded: CountItem;
    referralsOpen: CountItem;
    referralConclusionRate?: number | null;
  };
  monthly: { month: string; encounters: CountItem; referrals: CountItem }[];
  encountersByCategory: CountItem[];
  encountersByType: CountItem[];
  encountersBySpecialty: CountItem[];
  encountersByMunicipality: CountItem[];
  referralsByStatus: CountItem[];
  referralsByPriority: CountItem[];
  patientsByAgeBand: CountItem[];
  municipalities: string[];
  minGroupSize: number;
  generatedAt: string;
}

export const CATEGORY_LABEL: Record<ServiceCategory, string> = {
  SAUDE_MENTAL: 'Saúde mental',
  ATENCAO_BASICA: 'Atenção básica',
  ESPECIALIDADES: 'Especialidades',
};

export const ENCOUNTER_TYPE_LABEL: Record<string, string> = {
  CONSULTA: 'Consulta',
  TELECONSULTA: 'Teleconsulta',
  URGENCIA: 'Urgência',
  INTERNACAO: 'Internação',
  VISITA_DOMICILIAR: 'Visita domiciliar',
  OUTRO: 'Outro',
};

export const REFERRAL_STATUS_LABEL: Record<string, string> = {
  SOLICITADO: 'Solicitado',
  AGENDADO: 'Agendado',
  CONCLUIDO: 'Concluído',
  CANCELADO: 'Cancelado',
};

export const PRIORITY_LABEL: Record<string, string> = {
  ROTINA: 'Rotina',
  PRIORITARIO: 'Prioritário',
  URGENTE: 'Urgente',
};

export const AGE_BAND_LABEL: Record<string, string> = {
  '0-11': '0 a 11 anos',
  '12-17': '12 a 17 anos',
  '18-29': '18 a 29 anos',
  '30-39': '30 a 39 anos',
  '40-59': '40 a 59 anos',
  '60+': '60 anos ou mais',
  NAO_INFORMADA: 'Não informada',
};

/** Número visível, ou null se oculto. */
export const valueOf = (i: CountItem) => (i.suppressed || i.count == null ? null : i.count);

/** Converte para o formato dos gráficos, com rótulos em português e na ordem pedida (se houver). */
export function toBuckets(items: CountItem[], labels?: Record<string, string>, order?: string[]): Bucket[] {
  const list = order ? order.map((k) => items.find((i) => i.group === k)).filter((i): i is CountItem => !!i) : items;
  return list.map((i) => ({ label: labels?.[i.group] ?? i.group, count: valueOf(i) ?? 0, suppressed: i.suppressed }));
}

export const analyticsService = {
  health: (f: HealthFilters) =>
    http.get<HealthIndicators>('/indicators/health', {
      months: f.months,
      municipality: f.municipality || undefined,
      category: f.category || undefined,
    }),
};

/* ---------- Indicadores de contas (GET /indicators/users) ---------- */

export interface UserIndicators {
  activeUsersByRole: CountItem[];
  newAccountsLast30Days: CountItem;
  minGroupSize: number;
  generatedAt: string;
}

/** Contagens de contas, já agregadas e com supressão de grupos pequenos no servidor. GESTOR e ADMIN. */
export const indicatorService = {
  users: () => http.get<UserIndicators>('/indicators/users'),
};
