import { ServiceError } from './api';

/**
 * Cliente HTTP da API VIVA+ Saúde.
 *
 * - URL base em `VITE_API_URL`. Vazia (padrão em desenvolvimento) = mesma origem,
 *   e o proxy do Vite repassa `/api` para o backend (sem CORS).
 * - Access token (JWT, 15 min) guardado só em memória, nunca em localStorage.
 * - Refresh token fica no cookie HttpOnly `vs_refresh`: por isso toda chamada usa
 *   `credentials: 'include'`.
 * - Ao receber 401, chama `POST /auth/refresh` uma única vez e repete a requisição.
 *   Renovações simultâneas são agrupadas numa só, porque o refresh token é de uso
 *   único: reapresentá-lo encerraria a sessão inteira no servidor.
 */

const BASE_URL = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '');
export const API_PREFIX = `${BASE_URL}/api/v1`;

/** Erro vindo da API, com o código estável do backend. */
export class ApiError extends ServiceError {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string,
    readonly fields: { field: string; message: string }[] = [],
  ) {
    super(message);
  }
}

interface Envelope<T> {
  success: boolean;
  data?: T;
  error?: { code: string; message: string; status: number; fields?: { field: string; message: string }[] };
}

export interface ApiUser {
  id: string;
  email: string;
  fullName: string;
  role: 'PACIENTE' | 'PROFISSIONAL_SAUDE' | 'GESTOR' | 'ADMIN';
  permissions: string[];
}

export interface TokenResponse {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  user: ApiUser;
}

/** Página da API (PageResponse). */
export interface Page<T> {
  items: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

let accessToken: string | null = null;
let refreshing: Promise<TokenResponse | null> | null = null;
const expiredListeners = new Set<() => void>();

export const tokenStore = {
  set: (t: string | null) => {
    accessToken = t;
  },
  get: () => accessToken,
  /** Avisado quando a sessão acaba (refresh recusado). */
  onExpired(fn: () => void) {
    expiredListeners.add(fn);
    return () => expiredListeners.delete(fn);
  },
};

async function parse<T>(res: Response): Promise<T> {
  let body: Envelope<T> | null = null;
  try {
    body = (await res.json()) as Envelope<T>;
  } catch {
    /* resposta sem corpo JSON */
  }
  if (res.ok && body?.success !== false) return body?.data as T;
  const err = body?.error;
  throw new ApiError(
    err?.message ?? (res.status >= 500 ? 'O servidor não conseguiu responder. Tente novamente.' : `Erro ${res.status}.`),
    res.status,
    err?.code,
    err?.fields ?? [],
  );
}

async function send(path: string, init: RequestInit, withToken: boolean): Promise<Response> {
  const headers = new Headers(init.headers);
  if (init.body !== undefined && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  if (withToken && accessToken) headers.set('Authorization', `Bearer ${accessToken}`);
  try {
    return await fetch(`${API_PREFIX}${path}`, { ...init, headers, credentials: 'include' });
  } catch {
    throw new ApiError('Não foi possível conectar ao servidor. Verifique se a API está no ar.', 0, 'NETWORK');
  }
}

/** Renova o access token com o cookie. Chamadas simultâneas compartilham a mesma renovação. */
export function refreshSession(): Promise<TokenResponse | null> {
  if (!refreshing) {
    refreshing = (async () => {
      try {
        const res = await send('/auth/refresh', { method: 'POST' }, false);
        if (res.status === 401 || res.status === 403) return null;
        const data = await parse<TokenResponse>(res);
        accessToken = data.accessToken;
        return data;
      } catch (e) {
        if (e instanceof ApiError && e.status === 0) throw e;
        return null;
      } finally {
        // libera depois que todos os que aguardavam receberam o resultado
        setTimeout(() => (refreshing = null), 0);
      }
    })();
  }
  return refreshing;
}

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  query?: Record<string, string | number | undefined | null>;
  /** false = rota pública, não envia token nem tenta renovar. */
  auth?: boolean;
}

export async function request<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, query, auth = true } = opts;
  const qs = query
    ? Object.entries(query)
        .filter(([, v]) => v !== undefined && v !== null && v !== '')
        .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
        .join('&')
    : '';
  const url = qs ? `${path}?${qs}` : path;
  const init: RequestInit = { method, body: body === undefined ? undefined : JSON.stringify(body) };

  let res = await send(url, init, auth);
  if (res.status === 401 && auth) {
    const renewed = await refreshSession();
    if (!renewed) {
      accessToken = null;
      expiredListeners.forEach((fn) => fn());
      throw new ApiError('Sua sessão expirou. Entre novamente.', 401, 'SESSION_EXPIRED');
    }
    res = await send(url, init, auth);
  }
  return parse<T>(res);
}

export const http = {
  get: <T,>(path: string, query?: RequestOptions['query'], auth = true) => request<T>(path, { query, auth }),
  post: <T,>(path: string, body?: unknown, auth = true) => request<T>(path, { method: 'POST', body, auth }),
  put: <T,>(path: string, body?: unknown) => request<T>(path, { method: 'PUT', body }),
  patch: <T,>(path: string, body?: unknown) => request<T>(path, { method: 'PATCH', body }),
  del: <T,>(path: string) => request<T>(path, { method: 'DELETE' }),
};
