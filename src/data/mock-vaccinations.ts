import type { VaccineScheme, Vaccination } from '@/types';

/** 8 doses registradas (6 vacinas). */
export const mockVaccinations: Vaccination[] = [
  { id: 'vac-1', patientId: 'u-pac-1', vaccine: 'Influenza (gripe)', dose: 'Dose anual', date: '2026-11-18', unitName: 'UBS Vila Nova', lot: 'FLU-2026-118', source: 'oficial', verification: 'verificado' },
  { id: 'vac-2', patientId: 'u-pac-1', vaccine: 'Covid-19', dose: 'Reforço', date: '2026-05-05', unitName: 'UBS Vila Nova', source: 'oficial', verification: 'verificado' },
  { id: 'vac-3', patientId: 'u-pac-1', vaccine: 'dT — difteria e tétano', dose: 'Reforço', date: '2025-08-12', unitName: 'UBS Vila Nova', source: 'oficial', verification: 'verificado' },
  { id: 'vac-4', patientId: 'u-pac-1', vaccine: 'Hepatite B', dose: '1ª dose', date: '2008-02-10', unitName: 'UBS Centro', source: 'oficial', verification: 'verificado' },
  { id: 'vac-5', patientId: 'u-pac-1', vaccine: 'Hepatite B', dose: '2ª dose', date: '2008-03-12', unitName: 'UBS Centro', source: 'oficial', verification: 'verificado' },
  { id: 'vac-6', patientId: 'u-pac-1', vaccine: 'Hepatite B', dose: '3ª dose', date: '2008-08-15', unitName: 'UBS Centro', source: 'oficial', verification: 'verificado' },
  { id: 'vac-7', patientId: 'u-pac-1', vaccine: 'Febre amarela', dose: 'Dose única', date: '2018-03-14', unitName: 'UBS Vila Nova', source: 'oficial', verification: 'verificado' },
  { id: 'vac-8', patientId: 'u-pac-1', vaccine: 'Tríplice viral', dose: '2ª dose', date: '2010-06-20', unitName: 'Escola Estadual (campanha)', source: 'paciente', verification: 'nao_verificado' },
];

/** Esquemas exibidos na carteira, para mostrar doses registradas e sem registro. */
export const vaccineSchemes: VaccineScheme[] = [
  { vaccine: 'Influenza (gripe)', expectedDoses: 1, description: 'anual' },
  { vaccine: 'Covid-19', expectedDoses: 1, description: 'reforço mais recente' },
  { vaccine: 'dT — difteria e tétano', expectedDoses: 1, description: 'reforço a cada 10 anos' },
  { vaccine: 'Hepatite B', expectedDoses: 3, description: 'esquema de 3 doses' },
  { vaccine: 'Febre amarela', expectedDoses: 1, description: 'dose única' },
  { vaccine: 'Tríplice viral', expectedDoses: 2, description: 'esquema de 2 doses' },
  { vaccine: 'HPV', expectedDoses: 1, description: 'conforme faixa etária' },
];

export const VACCINE_OPTIONS = ['HPV', 'Hepatite A', 'Pneumocócica 23', 'Influenza (gripe)', 'Covid-19', 'Tríplice viral', 'Febre amarela'];
export const DOSE_OPTIONS = ['1ª dose', '2ª dose', '3ª dose', 'Reforço', 'Dose única', 'Dose anual'];
