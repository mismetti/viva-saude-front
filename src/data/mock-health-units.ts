import type { HealthUnit } from '@/types';

/** Unidades fictícias, apenas para demonstração. Telefones não são reais. */
export const mockHealthUnits: HealthUnit[] = [
  {
    id: 'unit-ubs-vila-nova', name: 'UBS Vila Nova', type: 'UBS', municipality: 'Recife',
    address: 'Rua das Acácias, 120', phone: '(81) 0000-0101', hours: 'Seg a sex, 7h às 19h',
    services: ['Consultas', 'Vacinação', 'Curativos', 'Saúde mental na atenção básica'], map: { x: 30, y: 30 },
  },
  {
    id: 'unit-caps-esperanca', name: 'CAPS II Jardim Esperança', type: 'CAPS', municipality: 'Recife',
    address: 'Av. Esperança, 455', phone: '(81) 0000-0202', hours: 'Seg a sex, 8h às 18h',
    services: ['Acolhimento sem agendamento', 'Psicoterapia em grupo', 'Psiquiatria'], map: { x: 52, y: 22 },
  },
  {
    id: 'unit-caps-ad-travessia', name: 'CAPS AD Travessia', type: 'CAPS AD', municipality: 'Recife',
    address: 'Rua do Sol, 78', phone: '(81) 0000-0303', hours: 'Seg a sex, 8h às 18h',
    services: ['Cuidado em álcool e outras drogas', 'Redução de danos', 'Oficinas'], map: { x: 68, y: 44 },
  },
  {
    id: 'unit-caps-ij-ciranda', name: 'CAPS IJ Ciranda', type: 'CAPS IJ', municipality: 'Olinda',
    address: 'Rua dos Coqueiros, 30', phone: '(81) 0000-0404', hours: 'Seg a sex, 8h às 17h',
    services: ['Saúde mental de crianças e adolescentes', 'Apoio às famílias'], map: { x: 78, y: 16 },
  },
  {
    id: 'unit-upa-centro', name: 'UPA 24h Centro', type: 'UPA', municipality: 'Recife',
    address: 'Av. Principal, 1000', phone: '(81) 0000-0505', hours: 'Aberta 24 horas',
    services: ['Urgência e emergência', 'Observação', 'Exames de urgência'], map: { x: 40, y: 72 },
  },
  {
    id: 'unit-hosp-sao-lucas', name: 'Hospital Municipal São Lucas', type: 'Hospital', municipality: 'Jaboatão dos Guararapes',
    address: 'Rodovia Litorânea, 2200', phone: '(81) 0000-0606', hours: 'Aberto 24 horas',
    services: ['Emergência', 'Internação', 'Leitos de saúde mental', 'Maternidade'], map: { x: 18, y: 84 },
  },
  {
    id: 'unit-ubs-boa-vista', name: 'UBS Boa Vista', type: 'UBS', municipality: 'Olinda',
    address: 'Praça da Matriz, 15', phone: '(81) 0000-0707', hours: 'Seg a sex, 7h às 17h',
    services: ['Consultas', 'Odontologia', 'Vacinação', 'Grupos de cuidado'], map: { x: 86, y: 62 },
  },
  {
    id: 'unit-lab-central', name: 'Laboratório Municipal Central', type: 'UBS', municipality: 'Recife',
    address: 'Rua da Saúde, 300', phone: '(81) 0000-0808', hours: 'Seg a sex, 6h às 12h (coleta)',
    services: ['Coleta de exames laboratoriais'], map: { x: 58, y: 58 },
  },
];

export const MUNICIPALITIES = ['Recife', 'Olinda', 'Jaboatão dos Guararapes'] as const;
export const UNIT_TYPES = ['UBS', 'CAPS', 'CAPS AD', 'CAPS IJ', 'UPA', 'Hospital'] as const;
