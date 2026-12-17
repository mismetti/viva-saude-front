import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Logo } from '@/components/brand/Logo';
import { Button } from '@/components/ui/button';
import { useUser } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { authService } from '@/services/auth-service';
import { privacyService } from '@/services/privacy-service';
import { APP_CONFIG } from '@/config/app';
import { cn } from '@/utils/format';

const POINTS = [
  ['Para cuidar de você.', 'Profissionais e unidades do SUS que atendem você podem registrar e consultar seu histórico. Isso não depende de consentimento, porque é necessário para o atendimento.'],
  ['Para melhorar a rede de saúde.', 'Usamos números sem nome, CPF ou Cartão SUS. Esses dados anonimizados não identificam você.'],
  ['Você no controle.', 'Pode ver quem acessou seus dados, pedir uma cópia, corrigir e retirar consentimentos quando quiser.'],
] as const;

/**
 * Aviso de privacidade no primeiro acesso (LGPD art. 9º).
 * Autorizações opcionais ficam separadas, desmarcadas e não condicionam o uso (art. 8º, §1º e art. 9º, §3º).
 */
export function PrivacyNoticePage() {
  useDocumentTitle('Seus dados');
  const user = useUser();
  const navigate = useNavigate();
  const toast = useToast();
  const [reminders, setReminders] = useState(false);
  const [content, setContent] = useState(false);
  const [saving, setSaving] = useState(false);

  const proceed = async () => {
    setSaving(true);
    try {
      await Promise.all([
        privacyService.setConsent(user.mockId, 'lembretes_whatsapp', reminders),
        privacyService.setConsent(user.mockId, 'lembretes_email', reminders),
        privacyService.setConsent(user.mockId, 'conteudo_personalizado', content),
      ]);
      authService.markPrivacyNoticeSeen(user.id);
      navigate('/', { replace: true });
    } catch {
      toast.error('Não foi possível salvar suas escolhas.', 'Tente novamente.');
      setSaving(false);
    }
  };

  const options = [
    { id: 'opt-lembretes', on: reminders, set: setReminders, label: 'Receber lembretes por WhatsApp ou e-mail', desc: 'Avisos de consultas e de resultados disponíveis.' },
    { id: 'opt-conteudo', on: content, set: setContent, label: 'Receber sugestões de conteúdos de saúde mental', desc: 'Com base nos temas que você ler na biblioteca.' },
  ];

  return (
    <main className="flex min-h-dvh justify-center bg-canvas px-5 py-10 sm:py-16">
      <div className="flex w-full max-w-[720px] flex-col gap-6">
        <Logo size={44} />
        <div className="flex flex-col gap-6 rounded-2xl border border-line bg-surface p-6 sm:p-10">
          <div className="flex flex-col gap-2">
            <p className="text-sm font-bold text-info">Antes de começar · Seus dados</p>
            <h1 className="text-[clamp(1.625rem,3vw,2rem)] font-bold leading-tight">
              Olá, {user.firstName}. Veja como cuidamos dos seus dados
            </h1>
            <p className="text-[17px] leading-relaxed text-muted">
              Informações de saúde são dados sensíveis pela Lei Geral de Proteção de Dados (LGPD). Explicamos tudo em linguagem simples.
            </p>
          </div>

          <ol className="flex flex-col gap-4">
            {POINTS.map(([t, d], i) => (
              <li key={t} className="flex items-start gap-3.5">
                <span aria-hidden className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft font-bold text-brand-strong">
                  {i + 1}
                </span>
                <p className="leading-relaxed">
                  <strong>{t}</strong> {d}
                </p>
              </li>
            ))}
          </ol>

          <fieldset className="flex flex-col gap-3 rounded-xl bg-canvas p-5">
            <legend className="float-left mb-1 w-full text-[17px] font-bold">Autorizações opcionais</legend>
            <p className="text-[15px] text-muted">Marque só o que quiser. Você usa o {APP_CONFIG.name} normalmente sem nenhuma delas.</p>
            {options.map((o) => (
              <label
                key={o.id}
                htmlFor={o.id}
                className={cn('flex items-start gap-3.5 rounded-lg border-[1.5px] bg-surface p-4', o.on ? 'border-brand' : 'border-line')}
              >
                <input id={o.id} type="checkbox" checked={o.on} onChange={(e) => o.set(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-[#168447]" />
                <span className="flex flex-col gap-0.5">
                  <strong className="text-[15px]">{o.label}</strong>
                  <span className="text-sm text-muted">{o.desc}</span>
                </span>
              </label>
            ))}
          </fieldset>

          <p className="text-sm leading-relaxed text-muted">
            Para crianças, o cadastro e as autorizações são feitos por um dos pais ou responsável legal. Responsável pelos dados:{' '}
            {APP_CONFIG.privacy.controller}. Encarregado: {APP_CONFIG.privacy.dpoEmail}.
          </p>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <Link to="/privacidade" className="font-bold text-brand-strong underline-offset-4 hover:underline" onClick={() => authService.markPrivacyNoticeSeen(user.id)}>
              Ler o aviso de privacidade completo
            </Link>
            <Button size="lg" onClick={proceed} loading={saving}>
              Entendi, continuar
            </Button>
          </div>
        </div>
      </div>
    </main>
  );
}
