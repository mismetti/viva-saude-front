import { Link } from 'react-router-dom';
import { MessageCircle, Phone } from 'lucide-react';
import { buttonClasses } from '@/components/ui/button';
import { Notice } from '@/components/ui/feedback';
import { PageHeader } from '@/components/ui/page';
import { APP_CONFIG } from '@/config/app';
import { useAsync } from '@/hooks/useAsync';
import { crisisService } from '@/services/crisis-service';


/**
 * Página simples e direta para momentos de sofrimento.
 * Não diagnostica nem faz avaliação automática de risco.
 */
export function CrisisSupportPage() {
  // Começa com a cópia local (aparece na hora) e troca pelo conteúdo da API quando chegar.
  const { data } = useAsync(() => crisisService.load(), []);
  const { contacts, guidance } = data ?? crisisService.fallback;
  const samu = contacts.find((c) => c.code === 'SAMU')?.phone ?? APP_CONFIG.emergency.samu;
  const cvv = contacts.find((c) => c.code === 'CVV')?.phone ?? APP_CONFIG.emergency.cvv;
  const OTHER = contacts.filter((c) => !c.highlighted).map((c) => [c.phone, c.name] as const);
  return (
    <div className="flex max-w-[1080px] flex-col gap-7">
      <PageHeader
        crumbs={[{ label: 'Início', to: '/' }, { label: 'Ajuda em crises' }]}
        title="Você não está sozinho"
        docTitle="Ajuda em crises"
        description={
          <span className="text-[19px] text-ink">
            Se você está em perigo agora, ligue <strong>{samu}</strong>. Se precisa conversar, ligue <strong>{cvv}</strong>. As duas ligações são gratuitas.
          </span>
        }
      />

      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,300px),1fr))] gap-4">
        <a href={`tel:${samu}`} className="on-dark flex items-center gap-5 rounded-xl bg-danger p-6 text-white transition-colors hover:bg-danger-strong sm:p-7">
          <span className="flex size-16 shrink-0 items-center justify-center rounded-2xl bg-danger-strong" aria-hidden><Phone className="size-8" /></span>
          <span className="flex flex-col gap-1">
            <span className="font-bold">SAMU</span>
            <strong className="font-display text-5xl leading-none">{samu}</strong>
            <span>Urgências e emergências</span>
          </span>
        </a>
        <a href={`tel:${cvv}`} className="on-dark flex items-center gap-5 rounded-xl bg-info p-6 text-white transition-colors hover:bg-info-strong sm:p-7">
          <span className="flex size-16 shrink-0 items-center justify-center rounded-2xl bg-info-strong" aria-hidden><MessageCircle className="size-8" /></span>
          <span className="flex flex-col gap-1">
            <span className="font-bold">CVV</span>
            <strong className="font-display text-5xl leading-none">{cvv}</strong>
            <span>Apoio emocional e prevenção do suicídio, 24 horas</span>
          </span>
        </a>
      </div>

      <div className="flex flex-wrap gap-4">
        <section className="flex min-w-0 flex-[1_1_360px] flex-col gap-3 rounded-xl border border-line bg-surface p-6">
          <h2 className="text-xl font-bold">Neste momento</h2>
          <ul className="flex list-disc flex-col gap-2 pl-5 leading-relaxed">
            {guidance.immediateSteps.map((step) => <li key={step}>{step}</li>)}
          </ul>
        </section>
        <section className="flex min-w-0 flex-[1_1_360px] flex-col gap-3 rounded-xl border border-line bg-surface p-6">
          <h2 className="text-xl font-bold">Onde buscar atendimento</h2>
          <ul className="flex list-disc flex-col gap-2 pl-5 leading-relaxed">
            {guidance.whereToSeekCare.map((o) => <li key={o.service}><strong>{o.service}:</strong> {o.whenToUse}</li>)}
          </ul>
          <Link to="/rede-sus" className={buttonClasses('primary', 'md', 'self-start')}>Encontrar serviços perto de mim</Link>
        </section>
      </div>

      <section className="flex flex-col gap-3.5 rounded-xl border border-line bg-surface p-6">
        <h2 className="text-xl font-bold">Outros telefones úteis</h2>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3">
          {OTHER.map(([n, l]) => (
            <a key={n} href={`tel:${n}`} className="flex flex-col gap-0.5 rounded-lg bg-canvas p-4 transition-colors hover:bg-brand-soft">
              <strong className="font-display text-2xl">{n}</strong>
              <span className="text-[15px] text-muted">{l}</span>
            </a>
          ))}
        </div>
      </section>

      <Notice tone="info">
        {guidance.disclaimer}
      </Notice>
    </div>
  );
}
