import { http, type Page } from './http';

/**
 * Gestão de quem atende quem (API real, perfis gestor e admin).
 * A API devolve só nome e idade do paciente: nenhum CPF e nenhum dado de saúde.
 */

export interface AssignedProfessional {
  grantId: string;
  professionalId: string;
  fullName: string | null;
  reason: string;
  grantedAt: string;
  expiresAt?: string;
}

export interface CareTeamPatient {
  patientId: string;
  fullName: string;
  age?: number;
  professionals: AssignedProfessional[];
}

export interface ProfessionalOption {
  id: string;
  fullName: string;
  activePatients: number;
}

export interface TransferInput {
  patientId: string;
  /** Vazio quando o paciente ainda não tem profissional: só atribui. */
  fromProfessionalId?: string;
  toProfessionalId: string;
  reason: string;
}

export interface CareGrant {
  id: string;
  patientId: string;
  patientName: string | null;
  professionalId: string;
  professionalName: string | null;
  reason: string;
  grantedAt: string;
  expiresAt?: string;
  active: boolean;
}

/** Dados de contato que a gestão mantém. Sem CPF, CNS, e-mail ou dado de saúde. */
export interface PatientRegistration {
  id: string;
  fullName: string;
  phone?: string;
  address?: { street: string; number?: string; complement?: string; district?: string; city: string; state: string; zipCode?: string };
  emergencyContact?: { name: string; relationship?: string; phone: string };
  referenceUnit?: { id: string; name: string };
  updatedAt?: string;
}

export interface UpdateRegistrationInput {
  phone?: string;
  address?: PatientRegistration['address'];
  emergencyContact?: PatientRegistration['emergencyContact'];
  referenceUnitId?: string;
  /** updatedAt lido ao abrir: se outra pessoa salvou depois, a API responde 409. */
  expectedUpdatedAt?: string;
  reason: string;
}

export const careTeamService = {
  patients: (search: string, page = 0, size = 20) =>
    http.get<Page<CareTeamPatient>>('/care-access/patients', { search: search.trim() || undefined, page, size }),
  professionals: () => http.get<ProfessionalOption[]>('/care-access/professionals'),
  transfer: (input: TransferInput) =>
    http.post<{ revoked?: CareGrant; granted: CareGrant }>('/care-access/transfers', input),
  /** Só o perfil gestor. A leitura e a alteração aparecem para o paciente no registro de acessos. */
  registration: (patientId: string) => http.get<PatientRegistration>(`/care-access/patients/${patientId}/registration`),
  updateRegistration: (patientId: string, input: UpdateRegistrationInput) =>
    http.put<PatientRegistration>(`/care-access/patients/${patientId}/registration`, input),
};
