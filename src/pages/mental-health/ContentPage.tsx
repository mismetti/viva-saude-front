import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ExternalLink, LifeBuoy } from 'lucide-react';
import { ButtonLink } from '@/components/ui/button';
import { EmptyState, ErrorState, LoadingBlock } from '@/components/ui/feedback';
import { Breadcrumbs } from '@/components/ui/page';
import { useAsync } from '@/hooks/useAsync';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { contentService } from '@/services/network-service';
import { formatDate } from '@/utils/format';
import { CategoryBadge } from './CategoryBadge';

export function ContentPage() {
  const { slug = '' } = useParams();
  const { data: c, loading, error, retry } = useAsync(() => contentService.bySlug(slug), [slug]);
  useDocumentTitle(c?.title ?? 'Saúde mental');

  if (error) return <ErrorState message={error} onRetry={retry} />;
  if (loading) return <LoadingBlock rows={4} label="Carregando conteúdo" />;
  if (!c) return <EmptyState title="Conteúdo não encontrado" action={<ButtonLink to="/saude-mental">Voltar à biblioteca</ButtonLink>} />;

  return (
    <>
      <Breadcrumbs items={[{ label: 'Início', to: '/' }, { label: 'Saúde mental', to: '/saude-mental' }, { label: c.category }]} />
      <div className="flex flex-wrap items-start gap-8">
        <article className="flex min-w-0 max-w-[720px] flex-[1_1_520px] flex-col gap-5 rounded-xl border border-line bg-surface p-6 sm:p-12">
          <CategoryBadge category={c.category} />
          <h1 className="text-[clamp(1.625rem,3vw,2.25rem)] font-bold leading-tight">{c.title}</h1>
          <p className="text-[19px] leading-relaxed text-muted">{c.description}</p>
          <p className="flex flex-wrap gap-x-5 gap-y-1 border-y border-[#EEF2EF] py-3.5 text-sm text-muted">
            <span>{c.readMinutes} min de leitura</span>
            <span>Fonte: {c.publisher}</span>
            {c.sourceUpdatedAt && <span>Página oficial atualizada em {formatDate(c.sourceUpdatedAt)}</span>}
          </p>
          {c.sections.map((s) => (
            <section key={s.heading} className="flex flex-col gap-2">
              <h2 className="text-xl font-bold">{s.heading}</h2>
              <p className="text-[17px] leading-[1.7]">{s.body}</p>
            </section>
          ))}
          <div className="flex flex-col gap-2 rounded-lg bg-[#F4F7F5] p-4 text-[15px]">
            <p>
              Este é um resumo, em linguagem simples, do conteúdo oficial <strong>{c.sourceTitle}</strong>, do {c.publisher}. Consultado em{' '}
              {formatDate(c.consultedAt)}.
            </p>
            <a href={c.sourceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 self-start font-bold text-brand-strong hover:underline">
              Ler o texto completo no site oficial <ExternalLink className="size-4" aria-hidden />
              <span className="sr-only">(abre em nova aba)</span>
            </a>
          </div>
          <ButtonLink to="/saude-mental" variant="ghost" className="self-start" icon={<ArrowLeft className="size-[18px]" aria-hidden />}>
            Voltar à biblioteca
          </ButtonLink>
        </article>
        <aside className="flex min-w-0 max-w-sm flex-[1_1_260px] flex-col gap-4">
          <div className="flex flex-col gap-2.5 rounded-xl bg-info-soft p-6">
            <h2 className="text-[17px] font-bold text-info">Precisa conversar agora?</h2>
            <p className="text-[15px] leading-relaxed">CVV — 188, ligação gratuita, 24 horas. Em emergência, SAMU — 192.</p>
            <ButtonLink to="/ajuda" variant="danger" icon={<LifeBuoy className="size-[18px]" aria-hidden />}>Preciso de ajuda</ButtonLink>
          </div>
          <div className="flex flex-col gap-2 rounded-xl border border-line bg-surface p-6">
            <h2 className="text-[17px] font-bold">Cuidado no SUS</h2>
            <p className="text-[15px] text-muted">Encontre UBS e CAPS perto de você.</p>
            <Link to="/rede-sus?tipo=CAPS" className="font-bold text-brand-strong hover:underline">Ver unidades</Link>
          </div>
        </aside>
      </div>
    </>
  );
}
