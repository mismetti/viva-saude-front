import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import * as RD from '@radix-ui/react-dialog';
import { LifeBuoy, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Header } from './Header';
import { Sidebar } from '@/components/navigation/Sidebar';
import { Logo } from '@/components/brand/Logo';
import { useUser } from '@/contexts/AuthContext';
import { professionalService } from '@/services/professional-service';

/** Estrutura das páginas logadas: cabeçalho, menu lateral (gaveta no celular) e conteúdo. */
export function AppLayout() {
  const user = useUser();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [pending, setPending] = useState(0);

  useEffect(() => {
    if (user.role !== 'profissional') return;
    void professionalService.agenda(user.mockId).then((items) => setPending(items.filter((i) => i.status === 'avaliacao_pendente').length));
  }, [user, location.pathname]);

  // Leva o foco ao conteúdo principal a cada troca de rota (leitores de tela).
  useEffect(() => {
    document.getElementById('conteudo')?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [location.pathname]);

  const badges = { pendingEvaluations: pending };

  return (
    <div className="min-h-dvh bg-canvas">
      <a
        href="#conteudo"
        className="sr-only-focusable fixed left-3 top-3 z-[80] rounded-md bg-ink px-4 py-3 font-bold text-white"
      >
        Pular para o conteúdo
      </a>
      <Header onOpenMenu={() => setMenuOpen(true)} />
      <div className="flex">
        <aside className="sticky top-[72px] hidden h-[calc(100dvh-72px)] w-[272px] shrink-0 overflow-y-auto lg:block">
          <Sidebar role={user.role} badges={badges} />
        </aside>
        <main id="conteudo" tabIndex={-1} className="min-w-0 flex-1 px-5 pb-16 pt-7 outline-none sm:px-8 xl:px-10">
          <div className="mx-auto flex max-w-[1200px] flex-col gap-7">
            <Outlet />
          </div>
        </main>
      </div>

      {/* Acesso à ajuda em crises sempre visível no celular (paciente) */}
      {user.role === 'paciente' && location.pathname !== '/ajuda' && (
        <Link
          to="/ajuda"
          className="fixed bottom-4 right-4 z-30 inline-flex min-h-12 items-center gap-2 rounded-full bg-danger px-5 font-bold text-white shadow-pop sm:hidden"
        >
          <LifeBuoy className="size-5" aria-hidden /> Preciso de ajuda
        </Link>
      )}

      {/* Menu móvel */}
      <RD.Root open={menuOpen} onOpenChange={setMenuOpen}>
        <RD.Portal>
          <RD.Overlay className="animate-overlay-in fixed inset-0 z-50 bg-[#101e16]/45 lg:hidden" />
          <RD.Content className="fixed inset-y-0 left-0 z-50 flex w-[300px] max-w-[85vw] flex-col bg-surface shadow-pop lg:hidden">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <RD.Title asChild>
                <span>
                  <Logo size={32} />
                </span>
              </RD.Title>
              <RD.Description className="sr-only">Navegação principal</RD.Description>
              <RD.Close className="flex size-11 items-center justify-center rounded-md hover:bg-canvas" aria-label="Fechar menu">
                <X className="size-5" aria-hidden />
              </RD.Close>
            </div>
            <div className="flex-1 overflow-y-auto">
              <Sidebar role={user.role} badges={badges} onNavigate={() => setMenuOpen(false)} />
            </div>
          </RD.Content>
        </RD.Portal>
      </RD.Root>
    </div>
  );
}
