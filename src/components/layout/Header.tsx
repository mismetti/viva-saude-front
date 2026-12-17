import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import * as DM from '@radix-ui/react-dropdown-menu';
import { Bell, Check, LifeBuoy, LockKeyhole, LogOut, Menu, RotateCcw, Search, SlidersHorizontal, Type } from 'lucide-react';
import { Logo } from '@/components/brand/Logo';
import { Button, buttonClasses } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/dialog';
import { Tooltip } from '@/components/ui/tooltip';
import { homeFor, useAuth, useUser } from '@/contexts/AuthContext';
import { usePreferences } from '@/contexts/PreferencesContext';
import { useToast } from '@/contexts/ToastContext';
import { notificationService } from '@/services/notification-service';
import { resetDemoData } from '@/services/storage';
import type { AppNotification } from '@/types';
import { cn, fromNow, initials } from '@/utils/format';

const menuContent =
  'animate-fade-in z-50 min-w-64 rounded-lg border border-line bg-surface p-1.5 text-[15px] text-ink shadow-pop';
const menuItem =
  'flex min-h-11 cursor-pointer select-none items-center gap-2.5 rounded-md px-3 outline-none data-[highlighted]:bg-canvas';

export function Header({ onOpenMenu }: { onOpenMenu: () => void }) {
  const user = useUser();
  const { logout } = useAuth();
  const { textSize, setTextSize } = usePreferences();
  const toast = useToast();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [q, setQ] = useState(params.get('q') ?? '');
  const [notifs, setNotifs] = useState<AppNotification[]>([]);
  const [confirmReset, setConfirmReset] = useState(false);
  const isPatient = user.role === 'paciente';
  const unread = notifs.filter((n) => !n.read).length;

  useEffect(() => {
    void notificationService.forUser(user.mockId).then(setNotifs);
  }, [user.mockId]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (q.trim()) navigate(`/busca?q=${encodeURIComponent(q.trim())}`);
  };

  const markAll = async () => {
    await notificationService.markAllRead(user.mockId);
    setNotifs((n) => n.map((x) => ({ ...x, read: true })));
  };

  return (
    <header className="sticky top-0 z-40 flex min-h-[72px] flex-wrap items-center gap-x-4 gap-y-3 border-b border-line bg-surface/95 px-4 py-3 backdrop-blur sm:px-6">
      <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Abrir menu" onClick={onOpenMenu}>
        <Menu className="size-5" aria-hidden />
      </Button>
      <Link to={homeFor(user)} aria-label="Ir para o início" className="shrink-0 rounded-md lg:w-[228px]">
        <Logo />
      </Link>

      <form role="search" onSubmit={submit} className="order-last w-full md:order-none md:w-auto md:max-w-[520px] md:flex-1">
        <label htmlFor="global-search" className="sr-only">
          Pesquisar
        </label>
        <div className="flex min-h-11 items-center gap-2.5 rounded-md border border-line bg-canvas px-3.5 text-muted focus-within:border-brand">
          <Search className="size-[18px] shrink-0" aria-hidden />
          <input
            id="global-search"
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={isPatient ? 'Pesquisar exames, vacinas, unidades, conteúdos' : 'Pesquisar páginas, unidades, conteúdos'}
            className="min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-[#7A847E] focus-visible:outline-none"
          />
        </div>
      </form>

      <div className="ml-auto flex items-center gap-2">
        {isPatient ? (
          <Link to="/ajuda" className={buttonClasses('danger', 'md', 'hidden sm:inline-flex')}>
            <LifeBuoy className="size-[18px]" aria-hidden />
            Preciso de ajuda
          </Link>
        ) : (
          <span className="hidden items-center gap-2 rounded-full bg-info-soft px-3 py-1.5 text-sm font-bold text-info sm:inline-flex">
            <LockKeyhole className="size-4" aria-hidden /> {user.role === 'gestor' ? 'Área de gestão' : user.role === 'admin' ? 'Administração' : 'Área do profissional'}
          </span>
        )}

        {/* Notificações */}
        <DM.Root>
          <Tooltip content="Notificações">
            <DM.Trigger asChild>
              <button
                className={cn(buttonClasses('ghost', 'icon'), 'relative')}
                aria-label={unread ? `Notificações, ${unread} não lidas` : 'Notificações'}
              >
                <Bell className="size-5" aria-hidden />
                {unread > 0 && (
                  <span aria-hidden className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-highlight px-1 text-xs font-bold text-ink ring-2 ring-surface">
                    {unread}
                  </span>
                )}
              </button>
            </DM.Trigger>
          </Tooltip>
          <DM.Portal>
            <DM.Content align="end" sideOffset={8} className={cn(menuContent, 'w-[min(380px,calc(100vw-24px))]')}>
              <div className="flex items-center justify-between px-3 py-2">
                <DM.Label className="font-bold">Notificações</DM.Label>
                <button onClick={markAll} disabled={!unread} className="min-h-9 rounded-md px-2 text-sm font-bold text-brand-strong hover:bg-canvas disabled:text-muted">
                  Marcar como lidas
                </button>
              </div>
              {notifs.length === 0 && <p className="px-3 py-6 text-center text-muted">Nenhuma notificação.</p>}
              {notifs.map((n) => (
                <DM.Item
                  key={n.id}
                  className={cn(menuItem, 'items-start py-3')}
                  onSelect={() => {
                    void notificationService.markRead(n.id);
                    setNotifs((all) => all.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
                    navigate(n.href);
                  }}
                >
                  <span aria-hidden className={cn('mt-2 size-2 shrink-0 rounded-full', n.read ? 'bg-transparent' : 'bg-brand')} />
                  <span className="flex flex-col">
                    <span className={cn(!n.read && 'font-bold')}>{n.text}</span>
                    <span className="text-[13px] text-muted">
                      {fromNow(n.createdAt)}
                      {!n.read && <span className="sr-only"> · não lida</span>}
                    </span>
                  </span>
                </DM.Item>
              ))}
            </DM.Content>
          </DM.Portal>
        </DM.Root>

        {/* Configurações */}
        <DM.Root>
          <Tooltip content="Configurações">
            <DM.Trigger asChild>
              <button className={buttonClasses('ghost', 'icon')} aria-label="Configurações">
                <SlidersHorizontal className="size-5" aria-hidden />
              </button>
            </DM.Trigger>
          </Tooltip>
          <DM.Portal>
            <DM.Content align="end" sideOffset={8} className={menuContent}>
              <DM.Label className="flex items-center gap-2 px-3 py-2 text-sm font-bold text-muted">
                <Type className="size-4" aria-hidden /> Tamanho do texto
              </DM.Label>
              <DM.RadioGroup value={textSize} onValueChange={(v) => setTextSize(v as 'normal' | 'grande')}>
                {(['normal', 'grande'] as const).map((s) => (
                  <DM.RadioItem key={s} value={s} className={menuItem}>
                    <span className="flex size-4 items-center justify-center">
                      <DM.ItemIndicator>
                        <Check className="size-4 text-brand" aria-hidden />
                      </DM.ItemIndicator>
                    </span>
                    {s === 'normal' ? 'Normal' : 'Grande'}
                  </DM.RadioItem>
                ))}
              </DM.RadioGroup>
              <DM.Separator className="my-1.5 h-px bg-line" />
              {isPatient && (
                <DM.Item className={menuItem} onSelect={() => navigate('/privacidade')}>
                  <LockKeyhole className="size-4" aria-hidden /> Privacidade e dados
                </DM.Item>
              )}
              <DM.Item className={menuItem} onSelect={() => setConfirmReset(true)}>
                <RotateCcw className="size-4" aria-hidden /> Restaurar dados de exemplo
              </DM.Item>
            </DM.Content>
          </DM.Portal>
        </DM.Root>

        {/* Perfil */}
        <DM.Root>
          <DM.Trigger asChild>
            <button className="flex min-h-11 items-center gap-2.5 rounded-md px-1.5 text-left hover:bg-canvas" aria-label={`Perfil de ${user.name}`}>
              <span
                aria-hidden
                className={cn(
                  'flex size-10 items-center justify-center rounded-full font-bold',
                  isPatient ? 'bg-brand-soft text-brand-strong' : 'bg-info-soft text-info',
                )}
              >
                {initials(user.name)}
              </span>
              <span className="hidden flex-col leading-tight xl:flex">
                <strong className="text-[15px]">{user.name}</strong>
                <span className="text-[13px] text-muted">{user.roleLabel}</span>
              </span>
            </button>
          </DM.Trigger>
          <DM.Portal>
            <DM.Content align="end" sideOffset={8} className={menuContent}>
              <div className="px-3 py-2">
                <p className="font-bold">{user.name}</p>
                <p className="text-sm text-muted">{user.email}</p>
              </div>
              <DM.Separator className="my-1.5 h-px bg-line" />
              <DM.Item
                className={menuItem}
                onSelect={() => {
                  void logout().then(() => navigate('/login'));
                }}
              >
                <LogOut className="size-4" aria-hidden /> Sair
              </DM.Item>
            </DM.Content>
          </DM.Portal>
        </DM.Root>
      </div>

      <ConfirmDialog
        open={confirmReset}
        onOpenChange={setConfirmReset}
        title="Restaurar dados de exemplo?"
        description="Tudo o que foi cadastrado nesta demonstração (medicamentos, solicitações, avaliações e consentimentos) volta ao estado inicial."
        confirmLabel="Restaurar"
        onConfirm={() => {
          resetDemoData();
          setConfirmReset(false);
          toast.success('Dados de exemplo restaurados.');
          setTimeout(() => window.location.reload(), 600);
        }}
      />
    </header>
  );
}
