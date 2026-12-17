import { mockAccessLog, mockConsents } from '@/data/mock-appointments';
import type { AccessLogEntry, Consent, ConsentKey, PrivacyRequest, PrivacyRequestType } from '@/types';
import { simulate } from './api';
import { http, type Page } from './http';

interface ApiAccessLogEntry {
  when: string;
  who: string;
  actorRole?: string;
  action: string;
  outcome?: string;
}

const ROLE_LABELS: Record<string, string> = {
  PACIENTE: 'Paciente',
  PROFISSIONAL_SAUDE: 'Profissional de saúde',
  GESTOR: 'Gestão',
  ADMIN: 'Administração',
};

const ACTION_LABELS: Record<string, string> = {
  REGISTER: 'Cadastro',
  LOGIN: 'Entrada na conta',
  LOGOUT: 'Saída da conta',
  LOGOUT_ALL: 'Saída de todos os dispositivos',
  REFRESH_TOKEN_REUSE: 'Sessão encerrada por segurança',
  PASSWORD_RESET_REQUESTED: 'Pedido de nova senha',
  PASSWORD_RESET: 'Senha redefinida',
  PASSWORD_CHANGED: 'Senha alterada',
  PROFILE_UPDATED: 'Dados pessoais atualizados',
  USER_CREATED: 'Conta criada pela administração',
  USER_ROLE_CHANGED: 'Perfil alterado',
  USER_STATUS_CHANGED: 'Conta ativada ou desativada',
  CARE_ACCESS_GRANTED: 'Autorização de atendimento concedida',
  CARE_ACCESS_REVOKED: 'Autorização de atendimento revogada',
  READ_PATIENT_SUMMARY: 'Consulta aos seus dados de identificação',
  READ_PATIENT_PROFILE: 'Consulta ao seu cadastro',
  PATIENT_PROFILE_UPDATED: 'Cadastro atualizado por você',
  READ_PATIENT_REGISTRATION: 'Consulta da gestão aos seus dados de contato',
  PATIENT_REGISTRATION_UPDATED: 'Dados de contato ou unidade de referência alterados pela gestão',
  READ_ACCESS_LOG: 'Consulta a este registro de acessos',
  READ_HEALTH_RECORD: 'Consulta ao histórico de saúde',
  EVALUATE_APPOINTMENT: 'Avaliação de consulta',
  EXPORT_PERSONAL_DATA: 'Exportação de dados',
  CONSENT_CHANGED: 'Consentimento alterado',
};
import { collection } from './storage';

/**
 * Privacidade (LGPD): consentimentos (art. 8º e 11, I), registro de acessos
 * e pedidos do titular (art. 18). Uma cópia por paciente fictício.
 */
const consentStore = collection<Consent & { patientId: string }>(
  'consents',
  mockConsents.map((c) => ({ ...c, patientId: 'u-pac-1' })),
);
const accessStore = collection<AccessLogEntry>('access_log', mockAccessLog);
const requestStore = collection<PrivacyRequest>('privacy_requests', []);

let protocolSeq = 411;

export const REQUEST_LABELS: Record<PrivacyRequestType, string> = {
  copia: 'Cópia dos dados',
  correcao: 'Correção de dados',
  compartilhamento: 'Informação sobre compartilhamento',
  anonimizacao: 'Anonimização ou bloqueio',
  eliminacao: 'Eliminação de dados informados',
  acesso_nao_reconhecido: 'Acesso não reconhecido',
};

export const privacyService = {
  consents: (patientId: string) =>
    simulate(() => consentStore.all().filter((c) => c.patientId === patientId)),

  /** Consentimento pode ser dado ou revogado a qualquer momento (art. 8º, § 5º). */
  setConsent: (patientId: string, key: ConsentKey, granted: boolean) =>
    simulate(() => {
      const now = new Date().toISOString();
      consentStore.save(
        consentStore.all().map((c) => (c.patientId === patientId && c.key === key ? { ...c, granted, updatedAt: now } : c)),
      );
    }),

  /**
   * Registro de acessos REAL: GET /privacy/me/access-log. O titular vem do token,
   * não de um id enviado pelo frontend.
   */
  accessLog: async (): Promise<AccessLogEntry[]> => {
    // Paginado no servidor: mostra os 100 acessos mais recentes.
    const { items } = await http.get<Page<ApiAccessLogEntry>>('/privacy/me/access-log', { page: 0, size: 100 });
    return items.map((e, i) => ({
      id: `${e.when}-${i}`,
      patientId: '',
      when: e.when,
      who: e.who,
      unit: (e.actorRole && ROLE_LABELS[e.actorRole]) ?? e.actorRole ?? '—',
      reason: `${ACTION_LABELS[e.action] ?? e.action}${e.outcome === 'DENIED' ? ' (negado)' : e.outcome && e.outcome !== 'SUCCESS' ? ' (sem sucesso)' : ''}`,
    }));
  },

  /**
   * Ainda simulado: registra localmente o acesso do profissional na avaliação de consulta.
   * Na API, cada leitura de dados do paciente já é auditada no servidor.
   */
  logAccess: (entry: Omit<AccessLogEntry, 'id' | 'when'>) => {
    accessStore.save([{ ...entry, id: `al-${Date.now()}`, when: new Date().toISOString() }, ...accessStore.all()]);
  },

  requests: (patientId: string) => simulate(() => requestStore.all().filter((r) => r.patientId === patientId)),
  createRequest: (patientId: string, type: PrivacyRequestType) =>
    simulate(() => {
      const req: PrivacyRequest = {
        id: `pr-${Date.now()}`,
        patientId,
        type,
        protocol: `LGPD-2026-${String(++protocolSeq + requestStore.all().length).padStart(4, '0')}`,
        createdAt: new Date().toISOString(),
        status: 'registrado',
      };
      requestStore.save([req, ...requestStore.all()]);
      return req;
    }),
};
