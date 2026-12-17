import type { Medication, Prescription } from '@/types';

export const mockMedications: Medication[] = [
  {
    id: 'med-1', patientId: 'u-pac-1', name: 'Sertralina 50 mg', dosage: '1 comprimido', frequency: '1 vez ao dia, manhã',
    startDate: '2026-09-15', status: 'em_uso', source: 'profissional', origin: 'Dr. Paulo Mendes · UBS Vila Nova',
  },
  {
    id: 'med-2', patientId: 'u-pac-1', name: 'Vitamina D 2.000 UI', dosage: '1 cápsula', frequency: '1 vez ao dia',
    startDate: '2026-12-02', status: 'em_uso', source: 'paciente', origin: 'Cadastrado por você',
  },
  {
    id: 'med-3', patientId: 'u-pac-1', name: 'Amoxicilina 500 mg', dosage: '1 cápsula', frequency: 'A cada 8 horas',
    startDate: '2026-06-03', endDate: '2026-06-10', status: 'finalizado', source: 'oficial', origin: 'Receita eletrônica · UPA 24h Centro',
  },
  {
    id: 'med-4', patientId: 'u-pac-1', name: 'Propranolol 40 mg', dosage: '½ comprimido', frequency: '2 vezes ao dia',
    startDate: '2026-01-12', endDate: '2026-02-15', status: 'interrompido', source: 'profissional', origin: 'Suspenso por orientação médica',
  },
  {
    id: 'med-5', patientId: 'u-pac-1', name: 'Loratadina 10 mg', dosage: '1 comprimido', frequency: '1 vez ao dia',
    startDate: '2026-03-10', endDate: '2026-04-20', status: 'finalizado', source: 'paciente', origin: 'Cadastrado por você',
  },
];

export const mockPrescriptions: Prescription[] = [
  { id: 'rx-1', patientId: 'u-pac-1', title: 'Receita de controle especial — Sertralina 50 mg', prescriber: 'Dr. Paulo Mendes', unitId: 'unit-ubs-vila-nova', date: '2026-09-15' },
  { id: 'rx-2', patientId: 'u-pac-1', title: 'Receita simples — Amoxicilina 500 mg', prescriber: 'Dra. Lúcia Prado', unitId: 'unit-upa-centro', date: '2026-06-03' },
  { id: 'rx-3', patientId: 'u-pac-1', title: 'Receita simples — Propranolol 40 mg', prescriber: 'Dr. Paulo Mendes', unitId: 'unit-ubs-vila-nova', date: '2026-01-12' },
];
