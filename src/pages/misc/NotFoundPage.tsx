import { ButtonLink } from '@/components/ui/button';
import { homeFor, useUser } from '@/contexts/AuthContext';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function NotFoundPage() {
  const user = useUser();
  useDocumentTitle('Página não encontrada');
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center gap-4 py-16 text-center">
      <p className="font-display text-5xl font-extrabold text-brand">404</p>
      <h1 className="text-2xl font-bold">Página não encontrada</h1>
      <p className="text-muted">O endereço pode ter mudado. Use o menu ou volte ao início.</p>
      <ButtonLink to={homeFor(user)}>Voltar ao início</ButtonLink>
    </div>
  );
}
