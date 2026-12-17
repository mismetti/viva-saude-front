import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { authService, type RegisterInput } from '@/services/auth-service';
import { tokenStore } from '@/services/http';
import type { User } from '@/types';

interface AuthValue {
  user: User | null;
  /** true enquanto tenta recuperar a sessão pelo cookie de refresh, ao abrir o app. */
  restoring: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (input: RegisterInput) => Promise<User>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [restoring, setRestoring] = useState(true);

  useEffect(() => {
    let alive = true;
    authService
      .restore()
      .catch(() => null)
      .then((u) => {
        if (!alive) return;
        setUser(u);
        setRestoring(false);
      });
    // Se a renovação for recusada no meio do uso (sessão encerrada em outro lugar), volta ao login.
    const off = tokenStore.onExpired(() => setUser(null));
    return () => {
      alive = false;
      off();
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const u = await authService.login(email, password);
    setUser(u);
    return u;
  }, []);

  const register = useCallback(async (input: RegisterInput) => {
    const u = await authService.register(input);
    setUser(u);
    return u;
  }, []);

  const logout = useCallback(async () => {
    await authService.logout();
    setUser(null);
  }, []);

  const value = useMemo(() => ({ user, restoring, login, register, logout }), [user, restoring, login, register, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth deve ser usado dentro de AuthProvider');
  return ctx;
}

/** Para páginas que só existem com usuário logado. */
export function useUser(): User {
  const { user } = useAuth();
  if (!user) throw new Error('Usuário não autenticado');
  return user;
}

export const homeFor = (user: User) =>
  user.role === 'paciente' ? '/' : user.role === 'profissional' ? '/profissional/agenda' : '/estatisticas';
