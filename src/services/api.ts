import { APP_CONFIG } from '@/config/app';

/** Erro de serviço com mensagem pronta para o usuário. */
export class ServiceError extends Error {}

/**
 * Simula uma chamada de rede. Troque o corpo desta função por `fetch`
 * quando a API real existir; as assinaturas dos serviços não mudam.
 */
export async function simulate<T>(fn: () => T): Promise<T> {
  const { min, max } = APP_CONFIG.latency;
  await new Promise((r) => setTimeout(r, min + Math.random() * (max - min)));
  return fn();
}
