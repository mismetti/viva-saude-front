import { useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, KeyRound } from 'lucide-react';
import { Logo } from '@/components/brand/Logo';
import { Button } from '@/components/ui/button';
import { Notice } from '@/components/ui/feedback';
import { ChoiceGroup, Field, Input, fieldA11y } from '@/components/ui/form';
import { homeFor, useAuth } from '@/contexts/AuthContext';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { authService } from '@/services/auth-service';
import { ApiError } from '@/services/http';
import { APP_CONFIG } from '@/config/app';

type Mode = 'Entrar' | 'Criar conta' | 'Esqueci a senha';
const MODES = ['Entrar', 'Criar conta', 'Esqueci a senha'] as const;
type Errors = Record<string, string>;

const SHOW_DEMO = import.meta.env.VITE_SHOW_DEMO_ACCOUNTS !== 'false';

function fieldErrors(e: unknown): Errors {
  if (!(e instanceof ApiError)) return {};
  return Object.fromEntries(e.fields.map((f) => [f.field, f.message]));
}
const message = (e: unknown) => (e instanceof Error ? e.message : 'Não foi possível concluir. Tente novamente.');

/** Login real na API: access token em memória e refresh token em cookie HttpOnly. */
export function LoginPage() {
  useDocumentTitle('Entrar');
  const { user, restoring, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mode, setMode] = useState<Mode>('Entrar');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [errors, setErrors] = useState<Errors>({});

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [cpf, setCpf] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [resetStep, setResetStep] = useState<'pedir' | 'codigo'>('pedir');
  const [resetCode, setResetCode] = useState('');

  if (user) {
    const from = (location.state as { from?: string } | null)?.from;
    return <Navigate to={from && from !== '/login' ? from : homeFor(user)} replace />;
  }

  const run = async (fn: () => Promise<void>) => {
    setLoading(true);
    setError(null);
    setInfo(null);
    setErrors({});
    try {
      await fn();
    } catch (e) {
      setErrors(fieldErrors(e));
      setError(message(e));
    } finally {
      setLoading(false);
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (mode === 'Entrar')
      void run(async () => {
        const u = await login(email.trim(), password);
        navigate(homeFor(u), { replace: true });
      });
    else if (mode === 'Criar conta')
      void run(async () => {
        const u = await register({ fullName: fullName.trim(), email: email.trim(), cpf, password, birthDate: birthDate || undefined, acceptTerms });
        navigate(homeFor(u), { replace: true });
      });
    else if (resetStep === 'pedir')
      void run(async () => {
        const r = await authService.forgotPassword(email.trim());
        setInfo(`${r.message} Nesta versão não há envio de e-mail: no ambiente local, o código aparece em /api/v1/dev/mailbox.`);
        setResetStep('codigo');
      });
    else
      void run(async () => {
        const r = await authService.resetPassword(resetCode.trim(), password);
        setInfo(r.message);
        setPassword('');
        setResetStep('pedir');
        setMode('Entrar');
      });
  };

  const changeMode = (m: Mode) => {
    setMode(m);
    setError(null);
    setInfo(null);
    setErrors({});
  };

  return (
    <div className="flex min-h-dvh flex-col bg-canvas lg:flex-row">
      <div className="on-dark flex flex-col justify-between gap-10 bg-brand-strong px-8 py-10 text-white lg:w-[44%] lg:px-14 lg:py-14">
        <Logo inverted size={40} />
        <div className="flex max-w-md flex-col gap-4">
          <h1 className="text-[clamp(2rem,4vw,2.75rem)] font-extrabold leading-tight text-white">Sua saúde em um só lugar.</h1>
          <p className="text-lg leading-relaxed text-brand-soft">Histórico, atendimentos e cuidado em saúde mental, conectados à rede pública.</p>
        </div>
        <p className="text-sm text-brand-soft">Protótipo demonstrativo · dados fictícios.</p>
      </div>

      <main className="flex flex-1 items-center justify-center px-5 py-10">
        <form onSubmit={submit} noValidate className="flex w-full max-w-lg flex-col gap-5">
          <div className="flex flex-col gap-1.5">
            <h2 className="text-2xl font-bold">Entrar no {APP_CONFIG.name}</h2>
            <p className="text-muted">Use seu e-mail e senha. O cadastro público cria uma conta de paciente.</p>
          </div>
          <ChoiceGroup label="O que você quer fazer" options={MODES} value={mode} onChange={changeMode} size="sm" />

          {error && <Notice tone="danger" live>{error}</Notice>}
          {info && <Notice tone="success" live>{info}</Notice>}

          {mode === 'Criar conta' && (
            <>
              <Field id="nome" label="Nome completo" error={errors.fullName}>
                <Input {...fieldA11y('nome', errors.fullName)} autoComplete="name" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
              </Field>
              <Field id="cpf" label="CPF" error={errors.cpf}>
                <Input {...fieldA11y('cpf', errors.cpf)} inputMode="numeric" value={cpf} onChange={(e) => setCpf(e.target.value)} placeholder="000.000.000-00" required />
              </Field>
              <Field id="nasc" label="Data de nascimento" optional error={errors.birthDate}>
                <Input {...fieldA11y('nasc', errors.birthDate)} type="date" value={birthDate} onChange={(e) => setBirthDate(e.target.value)} />
              </Field>
            </>
          )}

          {!(mode === 'Esqueci a senha' && resetStep === 'codigo') && (
            <Field id="email" label="E-mail" error={errors.email}>
              <Input {...fieldA11y('email', errors.email)} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </Field>
          )}

          {mode === 'Esqueci a senha' && resetStep === 'codigo' && (
            <Field id="codigo" label="Código de redefinição" error={errors.token}>
              <Input {...fieldA11y('codigo', errors.token)} value={resetCode} onChange={(e) => setResetCode(e.target.value)} autoComplete="one-time-code" required />
            </Field>
          )}

          {(mode !== 'Esqueci a senha' || resetStep === 'codigo') && (
            <Field
              id="senha"
              label={mode === 'Entrar' ? 'Senha' : 'Nova senha'}
              hint={mode === 'Entrar' ? undefined : 'De 8 a 72 caracteres, com letras e números.'}
              error={errors.password ?? errors.newPassword}
            >
              <Input
                {...fieldA11y('senha', errors.password ?? errors.newPassword, mode !== 'Entrar')}
                type="password"
                autoComplete={mode === 'Entrar' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </Field>
          )}

          {mode === 'Criar conta' && (
            <label className="flex items-start gap-3 text-[15px] leading-relaxed">
              <input type="checkbox" className="mt-1 size-5 accent-[var(--color-brand)]" checked={acceptTerms} onChange={(e) => setAcceptTerms(e.target.checked)} />
              <span>
                Li e aceito o aviso de privacidade (LGPD).
                {errors.acceptTerms && <span className="block text-sm text-danger">{errors.acceptTerms}</span>}
              </span>
            </label>
          )}

          <Button type="submit" size="lg" loading={loading} disabled={restoring} className="w-full">
            {mode === 'Entrar' ? 'Entrar' : mode === 'Criar conta' ? 'Criar conta e entrar' : resetStep === 'pedir' ? 'Enviar código' : 'Redefinir senha'}
            <ArrowRight className="size-5" aria-hidden />
          </Button>

          {SHOW_DEMO && mode === 'Entrar' && (
            <section aria-labelledby="demo-title" className="flex flex-col gap-2 rounded-xl border border-line bg-surface p-4">
              <h3 id="demo-title" className="flex items-center gap-2 text-[15px] font-bold">
                <KeyRound className="size-4" aria-hidden /> Contas de demonstração do backend
              </h3>
              <p className="text-[13px] text-muted">Perfil local da API. Senha: {authService.demoPassword}. Clique para preencher.</p>
              <div className="flex flex-wrap gap-2">
                {authService.demoAccounts.map((a) => (
                  <Button
                    key={a.email}
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setEmail(a.email);
                      setPassword(authService.demoPassword);
                    }}
                  >
                    {a.label}
                  </Button>
                ))}
              </div>
            </section>
          )}
        </form>
      </main>
    </div>
  );
}
