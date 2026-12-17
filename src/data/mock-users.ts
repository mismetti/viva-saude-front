import type { Patient, User } from '@/types';

/** Dados complementares do perfil que a API ainda não guarda (Cartão SUS, unidade, alergias…). */
export type DemoProfile = Omit<User, 'mockId' | 'permissions'>;

/**
 * Perfis fictícios. O login agora é real (API): estes dados só complementam os usuários de
 * demonstração do backend, ligados pelo e-mail, e dão a chave dos módulos ainda simulados.
 */
export const mockUsers: DemoProfile[] = [
  {
    id: 'u-pac-1',
    name: 'Marina Alves',
    firstName: 'Marina',
    role: 'paciente',
    roleLabel: 'Paciente',
    email: 'marina.alves@exemplo.com',
    unitId: 'unit-ubs-vila-nova',
    birthDate: '1992-05-14',
    cns: '898 0012 3456 7890',
    municipality: 'Recife',
    bloodType: 'O+',
    allergies: ['Dipirona'],
  },
  {
    id: 'u-pro-1',
    name: 'Dra. Ana Ribeiro',
    firstName: 'Ana',
    role: 'profissional',
    roleLabel: 'Psicóloga · CAPS II',
    email: 'ana.ribeiro@exemplo.gov.br',
    unitId: 'unit-caps-esperanca',
  },
  {
    id: 'u-ges-1',
    name: 'Roberto Campos',
    firstName: 'Roberto',
    role: 'gestor',
    roleLabel: 'Gestão da rede municipal',
    email: 'roberto.campos@exemplo.gov.br',
  },
];

/** Pessoas atendidas (fictícias). A paciente Marina também é uma delas. */
export const mockPatients: Patient[] = [
  { id: 'u-pac-1', name: 'Marina Alves', birthDate: '1992-05-14', municipality: 'Recife' },
  { id: 'p-2', name: 'Carlos Henrique Souza', birthDate: '1979-03-02', municipality: 'Recife' },
  { id: 'p-3', name: 'Juliana Martins', birthDate: '1998-11-21', municipality: 'Olinda' },
  { id: 'p-4', name: 'Roberto Lima', birthDate: '1965-07-09', municipality: 'Recife' },
  { id: 'p-5', name: 'Fernanda Rocha', birthDate: '2001-01-30', municipality: 'Recife' },
  { id: 'p-6', name: 'Pedro Alves', birthDate: '1988-09-12', municipality: 'Jaboatão dos Guararapes' },
  { id: 'p-7', name: 'Lúcia Fernandes', birthDate: '1957-04-18', municipality: 'Recife' },
  { id: 'p-8', name: 'Thiago Nunes', birthDate: '2007-06-05', municipality: 'Olinda' },
];
