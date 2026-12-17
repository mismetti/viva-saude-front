import type {
  AgeBand,
  AnonymizedRecord,
  Appointment,
  ConsultationEvaluation,
  HealthUnit,
  Patient,
  ServiceCategory,
} from '@/types';
import { APP_CONFIG } from '@/config/app';
import { ageFrom } from './format';

/**
 * Anonimização de avaliações de consulta (LGPD art. 5º, XI e art. 12).
 *
 * - Remove identificadores diretos: nome, CPF, Cartão SUS, endereço, nascimento.
 * - Generaliza quase-identificadores: idade → faixa etária; data → mês.
 * - Descarta texto livre (anotações clínicas), que pode conter dados identificáveis.
 * - Gera um identificador aleatório sem vínculo com o paciente ou com a avaliação.
 *
 * A supressão de grupos pequenos (k-anonimato) é aplicada na leitura,
 * em `suppressSmallGroups`.
 */

export function ageBand(age: number): AgeBand {
  if (age < 12) return '0 a 11';
  if (age < 18) return '12 a 17';
  if (age < 30) return '18 a 29';
  if (age < 40) return '30 a 39';
  if (age < 60) return '40 a 59';
  return '60 ou mais';
}

export function serviceCategory(service: string): ServiceCategory {
  const s = service.toLowerCase();
  if (/(psico|psiqui|acolhimento|caps|grupo terap)/.test(s)) return 'Saúde mental';
  if (/(clínic|enfermagem|odonto|vacina|nutri)/.test(s)) return 'Atenção básica';
  return 'Especialidades';
}

/** Identificador aleatório, sem relação com qualquer dado de origem. */
export function randomAnonId() {
  const hex = () => Math.floor(Math.random() * 0xffff).toString(16).toUpperCase().padStart(4, '0');
  return `#${hex()}-${hex().slice(0, 2)}`;
}

export function anonymizeEvaluation(
  evaluation: ConsultationEvaluation,
  appointment: Appointment,
  patient: Patient,
  unit: HealthUnit,
): AnonymizedRecord {
  const realized = evaluation.outcome === 'Realizado';
  return {
    anonId: randomAnonId(),
    ageBand: ageBand(ageFrom(patient.birthDate)),
    municipality: unit.municipality,
    unitType: unit.type,
    service: appointment.service,
    category: serviceCategory(appointment.service),
    month: appointment.date.slice(0, 7),
    outcome: evaluation.outcome,
    type: evaluation.type,
    modality: evaluation.modality,
    evolution: realized ? evaluation.evolution : undefined,
    referral: realized ? evaluation.referral : undefined,
    waitDays: appointment.waitDays ?? 0,
  };
}

/**
 * k-anonimato na exibição: grupos com menos de `k` registros viram `null`
 * e devem ser mostrados como "dado ocultado".
 */
export function suppressSmallGroups<T extends { count: number }>(
  groups: T[],
  k: number = APP_CONFIG.privacy.minGroupSize,
): (T & { suppressed: boolean })[] {
  return groups.map((g) => ({ ...g, suppressed: g.count < k }));
}
