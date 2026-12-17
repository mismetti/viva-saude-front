import { APP_CONFIG } from '@/config/app';

/**
 * Persistência local da demonstração.
 * Guarda apenas dados fictícios e preferências (localStorage).
 * Em produção, esta camada é substituída por chamadas à API.
 */

const key = (name: string) => `${APP_CONFIG.storagePrefix}:${name}`;

function read<T>(name: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key(name));
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write<T>(name: string, value: T) {
  try {
    localStorage.setItem(key(name), JSON.stringify(value));
  } catch {
    /* armazenamento indisponível: a demonstração segue em memória */
  }
}

/** Coleção com semente: na primeira leitura usa os dados fictícios iniciais. */
export function collection<T>(name: string, seed: T[]) {
  let memory: T[] | null = null;
  return {
    all(): T[] {
      if (memory) return memory;
      memory = read<T[]>(name, seed);
      return memory;
    },
    save(items: T[]) {
      memory = items;
      write(name, items);
    },
  };
}

export const preferences = {
  get: <T,>(name: string, fallback: T) => read<T>(`pref:${name}`, fallback),
  set: <T,>(name: string, value: T) => write(`pref:${name}`, value),
};

/** Limpa todos os dados da demonstração (usado em "Restaurar dados de exemplo"). */
export function resetDemoData() {
  Object.keys(localStorage)
    .filter((k) => k.startsWith(`${APP_CONFIG.storagePrefix}:`) && !k.includes(':pref:'))
    .forEach((k) => localStorage.removeItem(k));
}
