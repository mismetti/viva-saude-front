import type {
  AgeBand,
  AnonymizedRecord,
  AttendanceType,
  Evolution,
  Modality,
  Outcome,
  Referral,
  RequestAggregate,
  ServiceCategory,
  UnitType,
} from '@/types';

/**
 * Base estatística fictícia.
 * - `seedAnonymizedRecords`: avaliações de consulta já anonimizadas (sem nenhum dado pessoal).
 * - `requestAggregates`: contagens agregadas de solicitações por mês, município e serviço.
 * Gerada com um gerador pseudoaleatório de semente fixa, para ser sempre igual.
 */

function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}
const rand = seeded(20261216);
const pick = <T,>(items: readonly (readonly [T, number])[]): T => {
  const total = items.reduce((a, [, w]) => a + w, 0);
  let r = rand() * total;
  for (const [v, w] of items) {
    if ((r -= w) <= 0) return v;
  }
  return items[items.length - 1]![0];
};

export const STAT_MONTHS = Array.from({ length: 12 }, (_, i) => `2026-${String(i + 1).padStart(2, '0')}`);
export const STAT_MUNICIPALITIES = ['Recife', 'Olinda', 'Jaboatão dos Guararapes'] as const;
export const STAT_CATEGORIES: ServiceCategory[] = ['Saúde mental', 'Atenção básica', 'Especialidades'];

const SERVICES: readonly (readonly [{ service: string; category: ServiceCategory; unitType: UnitType }, number])[] = [
  [{ service: 'Clínico geral', category: 'Atenção básica', unitType: 'UBS' }, 31],
  [{ service: 'Psicologia', category: 'Saúde mental', unitType: 'CAPS' }, 18],
  [{ service: 'Odontologia', category: 'Atenção básica', unitType: 'UBS' }, 14],
  [{ service: 'Psiquiatria', category: 'Saúde mental', unitType: 'CAPS' }, 11],
  [{ service: 'Enfermagem', category: 'Atenção básica', unitType: 'UBS' }, 10],
  [{ service: 'Acolhimento', category: 'Saúde mental', unitType: 'CAPS' }, 6],
  [{ service: 'Cardiologia', category: 'Especialidades', unitType: 'Hospital' }, 5],
  [{ service: 'Endocrinologia', category: 'Especialidades', unitType: 'Hospital' }, 5],
];
const MUNI_W = [['Recife', 52], ['Jaboatão dos Guararapes', 26], ['Olinda', 22]] as const;
const AGE_W: readonly (readonly [AgeBand, number])[] = [['0 a 11', 6], ['12 a 17', 8], ['18 a 29', 22], ['30 a 39', 24], ['40 a 59', 26], ['60 ou mais', 14]];
const OUTCOME_W: readonly (readonly [Outcome, number])[] = [['Realizado', 86], ['Paciente faltou', 9], ['Remarcado', 5]];
const EVOL_W: readonly (readonly [Evolution, number])[] = [['Melhora', 41], ['Estável', 47], ['Piora', 12]];
const REF_W: readonly (readonly [Referral, number])[] = [['Nenhum', 78], ['Psiquiatria', 8], ['Atenção básica', 8], ['CAPS AD', 4], ['Urgência', 2]];
const TYPE_W: readonly (readonly [AttendanceType, number])[] = [['Retorno', 55], ['Primeira consulta', 25], ['Acolhimento', 12], ['Grupo', 8]];
const MOD_W: readonly (readonly [Modality, number])[] = [['Presencial', 78], ['Teleconsulta', 22]];
const WAIT_BY_CAT: Record<ServiceCategory, number> = { 'Saúde mental': 9, 'Atenção básica': 6, 'Especialidades': 27 };

/** Volume mensal crescente ao longo do ano. */
const monthlyVolume = [272, 285, 301, 292, 315, 335, 358, 371, 351, 381, 401, 410];

export const seedAnonymizedRecords: AnonymizedRecord[] = STAT_MONTHS.flatMap((month, mi) =>
  Array.from({ length: monthlyVolume[mi]! }, (_, i) => {
    const svc = pick(SERVICES);
    const outcome = pick(OUTCOME_W);
    const realized = outcome === 'Realizado';
    const mental = svc.category === 'Saúde mental';
    return {
      anonId: `#S${mi.toString(16)}${i.toString(16).padStart(3, '0')}`.toUpperCase(),
      ageBand: pick(AGE_W),
      municipality: pick(MUNI_W),
      unitType: svc.unitType,
      service: svc.service,
      category: svc.category,
      month,
      outcome,
      type: pick(TYPE_W),
      modality: pick(MOD_W),
      evolution: realized && mental ? pick(EVOL_W) : undefined,
      referral: realized ? pick(REF_W) : undefined,
      waitDays: Math.max(1, Math.round(WAIT_BY_CAT[svc.category] * (0.5 + rand()))),
    } satisfies AnonymizedRecord;
  }),
);

/** Solicitações agregadas: um pouco acima das consultas avaliadas (parte segue pendente). */
export const requestAggregates: RequestAggregate[] = (() => {
  const map = new Map<string, RequestAggregate>();
  for (const r of seedAnonymizedRecords) {
    const key = `${r.month}|${r.municipality}|${r.service}`;
    const cur = map.get(key) ?? { month: r.month, municipality: r.municipality, category: r.category, service: r.service, requests: 0, completed: 0 };
    cur.completed += r.outcome === 'Realizado' ? 1 : 0;
    map.set(key, cur);
  }
  for (const a of map.values()) a.requests = Math.round(a.completed * (1.12 + rand() * 0.1)) + 1;
  return [...map.values()];
})();
