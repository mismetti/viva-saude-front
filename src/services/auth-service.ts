import { mockUsers } from '@/data/mock-users';
import type { Role, User } from '@/types';
import { http, refreshSession, tokenStore, type ApiUser, type TokenResponse } from './http';
import { preferences } from './storage';

/** Perfil da API → perfil usado nas telas. */
export const ROLE_FROM_API: Record<ApiUser['role'], Role> = {
  PACIENTE: 'paciente',
  PROFISSIONAL_SAUDE: 'profissional',
  GESTOR: 'gestor',
  ADMIN: 'admin',
};

const ROLE_LABEL: Record<Role, string> = {
  paciente: 'Paciente',
  profissional: 'Profissional de saúde',
  gestor: 'Gestão da rede',
  admin: 'Administração',
};

interface ProfileResponse {
  id: string;
  fullName: string;
  email: string;
  cpf?: string;
  phone?: string;
  birthDate?: string;
  role: ApiUser['role'];
  permissions: string[];
}

/**
 * Monta o usuário das telas a partir da API.
 * Campos que a API ainda não tem (Cartão SUS, tipo sanguíneo, unidade…) vêm do perfil
 * fictício com o mesmo e-mail, quando houver — é o caso dos usuários de demonstração.
 */
function toUser(api: ApiUser, profile?: ProfileResponse | null): User {
  const role = ROLE_FROM_API[api.role];
  const demo = mockUsers.find((u) => u.email.toLowerCase() === api.email.toLowerCase());
  return {
    ...(demo ?? {}),
    id: api.id,
    mockId: demo?.id ?? api.id,
    permissions: api.permissions ?? [],
    name: api.fullName,
    firstName: api.fullName.replace(/^Dra?\.\s*/, '').split(' ')[0] ?? api.fullName,
    role,
    roleLabel: demo && demo.role === role ? demo.roleLabel : ROLE_LABEL[role],
    email: api.email,
    birthDate: profile?.birthDate ?? demo?.birthDate,
  };
}

async function withProfile(api: ApiUser): Promise<User> {
  const profile = await http.get<ProfileResponse>('/users/me').catch(() => null);
  return toUser(api, profile);
}

export interface RegisterInput {
  fullName: string;
  email: string;
  cpf: string;
  password: string;
  phone?: string;
  birthDate?: string;
  acceptTerms: boolean;
}

/** Autenticação real: POST /auth/login, /auth/refresh, /auth/logout. */
export const authService = {
  /** Contas de demonstração do backend (perfil local, senha Demo@12345). */
  demoAccounts: [
    { email: 'marina.alves@exemplo.com', label: 'Paciente · Marina Alves' },
    { email: 'ana.ribeiro@exemplo.gov.br', label: 'Profissional · Dra. Ana Ribeiro' },
    { email: 'roberto.campos@exemplo.gov.br', label: 'Gestão · Roberto Campos' },
    { email: 'camila.souza@exemplo.gov.br', label: 'Administração · Camila Souza' },
  ],
  demoPassword: 'Demo@12345',

  async login(email: string, password: string): Promise<User> {
    const res = await http.post<TokenResponse>('/auth/login', { email, password }, false);
    tokenStore.set(res.accessToken);
    return withProfile(res.user);
  },

  /** Cadastro público (sempre cria PACIENTE) seguido de login. */
  async register(input: RegisterInput): Promise<User> {
    await http.post('/auth/register', input, false);
    return authService.login(input.email, input.password);
  },

  /** Recupera a sessão ao abrir o app, usando o cookie HttpOnly de refresh. */
  async restore(): Promise<User | null> {
    const res = await refreshSession();
    if (!res) return null;
    return withProfile(res.user);
  },

  async logout() {
    try {
      await http.post('/auth/logout');
    } catch {
      /* mesmo sem resposta, a sessão local é encerrada */
    } finally {
      tokenStore.set(null);
    }
  },

  forgotPassword: (email: string) => http.post<{ message: string }>('/auth/password/forgot', { email }, false),
  resetPassword: (token: string, newPassword: string) =>
    http.post<{ message: string }>('/auth/password/reset', { token, newPassword }, false),

  hasSeenPrivacyNotice: (userId: string) => preferences.get<boolean>(`notice:${userId}`, false),
  markPrivacyNoticeSeen: (userId: string) => preferences.set(`notice:${userId}`, true),
};
