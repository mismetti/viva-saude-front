/**
 * Cores de série dos gráficos, em ordem fixa (nunca cicladas).
 * Validadas com o validador de paleta (faixa de luminosidade, separação para daltonismo
 * e contraste sobre o branco). O azul de marca #1D4E89 é escuro demais para série,
 * por isso os gráficos usam o tom #2E6BB8 da mesma família.
 */
export const SERIES = {
  blue: '#2E6BB8',
  green: '#168447',
  amber: '#B07A1C',
} as const;

export const CHART_INK = {
  grid: '#EEF2EF',
  axis: '#5E6862',
  text: '#202A24',
} as const;
