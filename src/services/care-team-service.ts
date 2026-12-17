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

export const careTeamService = {
  patients: (search: string, page = 0, size = 20) =>
    http.get<Page<CareTeamPatient>>('/care-access/patients', { search: search.trim() || undefined, page, size }),
  professionals: () => http.get<ProfessionalOption[]>('/care-access/professionals'),
  transfer: (input: TransferInput) =>
    http.post<{ revoked?: CareGrant; granted: CareGrant }>('/care-access/transfers', input),
};
