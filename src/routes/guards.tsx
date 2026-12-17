import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { authService } from '@/services/auth-service';
import type { Role } from '@/types';
import { LoadingBlock } from '@/components/ui/feedback';
import { AccessDeniedPage } from '@/pages/misc/AccessDeniedPage';

/** Exige sessão válida na API (access token em memória, renovado pelo cookie). */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { user, restoring } = useAuth();
  const location = useLocation();
  if (restoring)
    return (
      <div className="mx-auto max-w-lg p-10">
        <LoadingBlock label="Verificando sua sessão" />
      </div>
    );
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  // Paciente vê o aviso de privacidade no primeiro acesso (LGPD art. 9º).
  if (user.role === 'paciente' && !authService.hasSeenPrivacyNotice(user.id) && location.pathname !== '/primeiro-acesso') {
    return <Navigate to="/primeiro-acesso" replace />;
  }
  return <>{children}</>;
}

/**
 * Restringe a rota a perfis. É só conforto de navegação: quem decide de verdade é a API,
 * que confere o perfil e as permissões em cada requisição.
 */
export function RequireRole({ roles, children }: { roles: Role[]; children: ReactNode }) {
  const { user } = useAuth();
  if (!user || !roles.includes(user.role)) return <AccessDeniedPage />;
  return <>{children}</>;
}
