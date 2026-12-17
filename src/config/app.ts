/**
 * Configuração central da plataforma.
 * Para renomear o produto, altere apenas `name` (e, se quiser, `shortName`).
 */
export const APP_CONFIG = {
  name: 'VIVA+ Saúde',
  shortName: 'VIVA+',
  tagline: 'Saúde pública digital, com acolhimento.',
  storagePrefix: 'viva:v1',
  /** Latência simulada das chamadas de serviço, em ms. */
  latency: { min: 250, max: 650 },
  privacy: {
    controller: 'Secretaria Municipal de Saúde (fictícia)',
    dpoName: 'Carla Duarte',
    dpoEmail: 'encarregado@vivamais.exemplo.gov.br',
    /** Grupos com menos registros que isso não são exibidos nas estatísticas. */
    minGroupSize: 10,
    fullResponseDays: 15,
  },
  emergency: {
    samu: '192',
    cvv: '188',
  },
} as const;

/** Divide o nome em partes para o logotipo destacar o "+". */
export function brandParts(name: string = APP_CONFIG.name) {
  const i = name.indexOf('+');
  if (i === -1) return { before: name, plus: '', after: '' };
  return { before: name.slice(0, i), plus: '+', after: name.slice(i + 1) };
}
