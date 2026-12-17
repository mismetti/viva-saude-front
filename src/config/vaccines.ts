import { normalize } from '@/utils/format';

/**
 * Esquemas mostrados na carteira de vacinação (informação de referência, não dado do paciente).
 * Servem só para organizar as doses e mostrar "sem registro": nunca para concluir que alguém não foi vacinado.
 * `match` reconhece a vacina pelo nome registrado (sem acento e sem diferenciar maiúsculas).
 */
export interface VaccineScheme {
  vaccine: string;
  expectedDoses: number;
  description: string;
  match: RegExp;
}

export const VACCINE_SCHEMES: VaccineScheme[] = [
  { vaccine: 'Influenza (gripe)', expectedDoses: 1, description: 'anual', match: /\b(influenza|gripe)\b/ },
  { vaccine: 'Covid-19', expectedDoses: 1, description: 'reforço mais recente', match: /\bcovid/ },
  { vaccine: 'dT (difteria e tétano)', expectedDoses: 1, description: 'reforço a cada 10 anos', match: /\b(dt|difteria|tetano)\b/ },
  { vaccine: 'Hepatite B', expectedDoses: 3, description: 'esquema de 3 doses', match: /\bhepatite b\b/ },
  { vaccine: 'Febre amarela', expectedDoses: 1, description: 'dose única', match: /\bfebre amarela\b/ },
  { vaccine: 'Tríplice viral', expectedDoses: 2, description: 'esquema de 2 doses', match: /\btriplice viral\b/ },
  { vaccine: 'HPV', expectedDoses: 1, description: 'conforme faixa etária', match: /\bhpv\b/ },
];

/** Esquema da vacina pelo nome registrado, se houver. */
export const schemeFor = (name: string) => VACCINE_SCHEMES.find((s) => s.match.test(normalize(name)));
