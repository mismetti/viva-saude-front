import type { Exam, HealthCondition, HealthDocument } from '@/types';

/** 4 exames realizados. Valores fictícios; a plataforma não interpreta resultados. */
export const mockExams: Exam[] = [
  {
    id: 'ex-1', patientId: 'u-pac-1', name: 'Hemograma completo', date: '2026-12-14', lab: 'Laboratório Municipal Central',
    status: 'disponivel', source: 'oficial',
    parameters: [
      { name: 'Hemácias', value: '4,6', unit: 'milhões/µL', reference: '3,9 a 5,0' },
      { name: 'Hemoglobina', value: '13,2', unit: 'g/dL', reference: '12,0 a 15,5' },
      { name: 'Hematócrito', value: '40', unit: '%', reference: '35 a 45' },
      { name: 'Leucócitos', value: '6.800', unit: '/µL', reference: '4.000 a 11.000' },
      { name: 'Plaquetas', value: '245.000', unit: '/µL', reference: '150.000 a 450.000' },
    ],
  },
  { id: 'ex-2', patientId: 'u-pac-1', name: 'TSH e T4 livre', date: '2026-10-22', lab: 'Laboratório Municipal Central', status: 'em_analise', source: 'oficial', parameters: [] },
  {
    id: 'ex-3', patientId: 'u-pac-1', name: 'Glicemia em jejum', date: '2026-10-22', lab: 'Laboratório Municipal Central', status: 'disponivel', source: 'oficial',
    parameters: [{ name: 'Glicose', value: '88', unit: 'mg/dL', reference: '70 a 99' }],
  },
  {
    id: 'ex-4', patientId: 'u-pac-1', name: 'Ultrassom abdominal', date: '2026-06-20', lab: 'Hospital Municipal São Lucas', status: 'laudo', source: 'oficial',
    parameters: [], documentName: 'laudo-ultrassom-abdominal.pdf',
  },
];

export const mockConditions: HealthCondition[] = [
  { id: 'cond-1', patientId: 'u-pac-1', name: 'Ansiedade — em acompanhamento', since: '2026-09-15', origin: 'UBS Vila Nova · Dr. Paulo Mendes', source: 'profissional', verification: 'verificado' },
  { id: 'cond-2', patientId: 'u-pac-1', name: 'Rinite alérgica', since: '2025-03-10', origin: 'Informado por você', source: 'paciente', verification: 'nao_verificado' },
];

export const mockDocuments: HealthDocument[] = [
  { id: 'doc-1', patientId: 'u-pac-1', name: 'Laudo de ultrassom abdominal.pdf', date: '2026-06-20', origin: 'Hospital Municipal São Lucas', sizeKb: 284, source: 'oficial', verification: 'verificado' },
  { id: 'doc-2', patientId: 'u-pac-1', name: 'Atestado de comparecimento.pdf', date: '2026-07-03', origin: 'Enviado por você', sizeKb: 96, source: 'paciente', verification: 'nao_verificado' },
];
