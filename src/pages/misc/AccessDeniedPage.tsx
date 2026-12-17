import { LockKeyhole } from 'lucide-react';
import { ButtonLink } from '@/components/ui/button';
import { homeFor, useAuth } from '@/contexts/AuthContext';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function AccessDeniedPage() {
  const { user } = useAuth();
  useDocumentTitle('Acesso restrito');
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center gap-4 py-16 text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-info-soft text-info" aria-hidden>
        <LockKeyhole className="size-7" />
      </span>
      <h1 className="text-2xl font-bold">Esta área não está disponível no seu perfil</h1>
      <p className="text-muted">
        Algumas áreas, como as estatísticas da rede e a área do profissional, são exclusivas para profissionais e gestores.
      </p>
      {user && <ButtonLink to={homeFor(user)}>Voltar ao início</ButtonLink>}
    </div>
  );
}
