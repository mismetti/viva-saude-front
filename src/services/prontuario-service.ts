import { API_PREFIX, ApiError, http, refreshSession, tokenStore } from './http';

/**
 * Prontuário pessoal longitudinal (API real): histórico, categorias, cadastro do paciente,
 * correção, exclusão lógica e histórico de alterações.
 *
 * `patient` é "me" para o próprio paciente ou o id do paciente para o profissional autorizado.
 * Quem decide o acesso é sempre a API.
 */

export type ApiCategory =
  | 'CONDICAO'
  | 'ALERGIA'
  | 'MEDICAMENTO'
  | 'VACINA'
  | 'EXAME'
  | 'ATENDIMENTO'
  | 'PROCEDIMENTO'
  | 'ENCAMINHAMENTO'
  | 'DOCUMENTO'
  | 'OBSERVACAO';
export type ApiSource = 'PACIENTE' | 'PROFISSIONAL_SAUDE' | 'SISTEMA_EXTERNO' | 'UNIDADE_SAUDE';
export type ApiVerification = 'NAO_VERIFICADO' | 'AGUARDANDO' | 'VERIFICADO';
export type DatePrecision = 'DIA' | 'MES' | 'ANO';
export type RevisionType = 'CORRECAO' | 'VERIFICACAO' | 'EXCLUSAO';

export interface Provenance {
  source: ApiSource;
  sourceLabel?: string;
  informationSource?: string;
  externalId?: string;
  recordedBy?: string;
  recordedById?: string;
  recordedAt: string;
  verificationStatus: ApiVerification;
  verifiedBy?: string;
  verifiedAt?: string;
}

export interface RecordHeader {
  id: string;
  category: ApiCategory;
  title: string;
  eventDate: string;
  eventDatePrecision: DatePrecision;
  healthUnitId?: string;
  healthUnitName?: string;
  encounterId?: string;
  provenance: Provenance;
  version: number;
  correctedAt?: string;
}

export type Details = Record<string, unknown>;

export interface RecordResponse<D = Details> {
  record: RecordHeader;
  notes?: string;
  details: D;
}

export interface TimelineItem {
  record: RecordHeader;
  medicationKind?: string;
}

export interface HistoryPage<T> {
  items: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  notice?: string;
}

export interface Revision {
  version: number;
  change: RevisionType;
  changedAt: string;
  changedBy?: string;
  reason?: string;
  previous: { record?: Partial<RecordHeader>; notes?: string; details?: Details };
}

export interface DeletedRecord {
  record: RecordHeader;
  deletedAt: string;
  deletedBy?: string;
  reason: string;
}

export interface TimelineFilter {
  category?: ApiCategory;
  from?: string;
  to?: string;
  source?: ApiSource;
  verification?: ApiVerification;
  q?: string;
}

/** Campos comuns enviados ao criar ou corrigir. */
export interface RecordInput {
  title: string;
  eventDate: string;
  eventDatePrecision: DatePrecision;
  healthUnitId?: string;
  encounterId?: string;
  notes?: string;
  /** Só na criação. */
  source?: ApiSource;
  informationSource?: string;
}

export interface PatientProfile {
  id: string;
  fullName: string;
  birthDate?: string;
  cpf?: string;
  cns?: string;
  phone?: string;
  email?: string;
  address?: {
    street: string;
    number?: string;
    complement?: string;
    district?: string;
    city: string;
    state: string;
    zipCode?: string;
  };
  emergencyContact?: { name: string; relationship?: string; phone: string };
  referenceUnit?: { id: string; name: string };
  updatedAt?: string;
}

export interface UpdateProfileInput {
  fullName: string;
  birthDate: string;
  cpf?: string;
  cns?: string;
  phone?: string;
  address?: PatientProfile['address'];
  emergencyContact?: PatientProfile['emergencyContact'];
  referenceUnitId?: string;
}

export interface AuthorizedPatient {
  patientId: string;
  fullName: string;
  reason: string;
  grantedAt: string;
  expiresAt?: string;
}

/** Segmento da URL de cada categoria. */
export const CATEGORY_PATH: Record<ApiCategory, string> = {
  CONDICAO: 'conditions',
  ALERGIA: 'allergies',
  MEDICAMENTO: 'medications',
  VACINA: 'vaccinations',
  EXAME: 'exams',
  ATENDIMENTO: 'encounters',
  PROCEDIMENTO: 'procedures',
  ENCAMINHAMENTO: 'referrals',
  DOCUMENTO: 'documents',
  OBSERVACAO: 'clinical-notes',
};

const base = (patient: string) => `/patients/${encodeURIComponent(patient)}`;

/** Campos vazios viram ausentes: a API trata ausente como "não informado". */
export function compact<T extends Record<string, unknown>>(o: T): T {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(o)) {
    if (v === '' || v === undefined || v === null) continue;
    out[k] = typeof v === 'string' ? v.trim() : v;
  }
  return out as T;
}

const recordBody = (r: RecordInput) => compact({ ...r });
const correctedBody = (r: RecordInput) =>
  compact({
    title: r.title,
    eventDate: r.eventDate,
    eventDatePrecision: r.eventDatePrecision,
    healthUnitId: r.healthUnitId,
    encounterId: r.encounterId,
    notes: r.notes,
  });

/** Chamada autenticada que não é JSON (upload e download), com uma renovação de sessão em caso de 401. */
async function rawFetch(path: string, init: RequestInit): Promise<Response> {
  const go = () => {
    const headers = new Headers(init.headers);
    const token = tokenStore.get();
    if (token) headers.set('Authorization', `Bearer ${token}`);
    return fetch(`${API_PREFIX}${path}`, { ...init, headers, credentials: 'include' });
  };
  let res: Response;
  try {
    res = await go();
    if (res.status === 401 && (await refreshSession())) res = await go();
  } catch {
    throw new ApiError('Não foi possível conectar ao servidor. Verifique se a API está no ar.', 0, 'NETWORK');
  }
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: { message: string; code: string; fields?: { field: string; message: string }[] } } | null;
    throw new ApiError(body?.error?.message ?? `Erro ${res.status}.`, res.status, body?.error?.code, body?.error?.fields ?? []);
  }
  return res;
}

export const prontuarioService = {
  timeline: (patient: string, filter: TimelineFilter, page: number, size = 20) =>
    http.get<HistoryPage<TimelineItem>>(`${base(patient)}/health-records`, { ...filter, page, size }),

  find: (patient: string, category: ApiCategory, id: string) =>
    http.get<RecordResponse>(`${base(patient)}/${CATEGORY_PATH[category]}/${id}`),

  create: (patient: string, category: ApiCategory, record: RecordInput, details: Details) =>
    http.post<RecordResponse>(`${base(patient)}/${CATEGORY_PATH[category]}`, { record: recordBody(record), details: compact(details) }),

  correct: (patient: string, category: ApiCategory, id: string, version: number, reason: string, record: RecordInput, details: Details) =>
    http.put<RecordResponse>(`${base(patient)}/${CATEGORY_PATH[category]}/${id}`, {
      version,
      reason,
      record: correctedBody(record),
      details: compact(details),
    }),

  remove: (patient: string, id: string, version: number, reason: string) =>
    http.post<DeletedRecord>(`${base(patient)}/health-records/${id}/deletion`, { version, reason }),

  verify: (patient: string, id: string, status: ApiVerification) =>
    http.patch<RecordHeader>(`${base(patient)}/health-records/${id}/verification`, { status }),

  revisions: (patient: string, id: string, page = 0) =>
    http.get<HistoryPage<Revision>>(`${base(patient)}/health-records/${id}/revisions`, { page, size: 50 }),

  deleted: (page = 0) => http.get<HistoryPage<DeletedRecord>>('/patients/me/deleted-health-records', { page, size: 50 }),

  async uploadDocument(patient: string, record: RecordInput, type: string, file: File): Promise<RecordResponse> {
    const form = new FormData();
    form.append('metadata', new Blob([JSON.stringify({ record: recordBody(record), details: { type } })], { type: 'application/json' }));
    form.append('file', file);
    const res = await rawFetch(`${base(patient)}/documents`, { method: 'POST', body: form });
    return ((await res.json()) as { data: RecordResponse }).data;
  },

  /** Baixa o arquivo só quando a pessoa pede, e abre em nova aba. */
  async openDocument(patient: string, id: string, fileName: string) {
    const res = await rawFetch(`${base(patient)}/documents/${id}/content`, { method: 'GET' });
    const url = URL.createObjectURL(await res.blob());
    const a = document.createElement('a');
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener';
    a.download = fileName;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  },

  profile: (patient: string) => http.get<PatientProfile>(`${base(patient)}/profile`),
  updateProfile: (input: UpdateProfileInput) => http.put<PatientProfile>('/patients/me/profile', input),

  /** Profissional: pacientes que autorizaram o atendimento. */
  authorizedPatients: () => http.get<AuthorizedPatient[]>('/patients'),
};

/** Mensagem pronta para a tela, incluindo os campos recusados pela validação da API. */
export function errorText(e: unknown): string {
  if (e instanceof ApiError) {
    const fields = e.fields.map((f) => f.message).filter((m) => m && m !== e.message);
    return [e.message, ...fields].join(' ');
  }
  return e instanceof Error ? e.message : 'Algo deu errado. Tente novamente.';
}
