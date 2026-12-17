import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EmptyState, ErrorState, LoadingBlock } from '@/components/ui/feedback';
import { ChoiceGroup } from '@/components/ui/form';
import { Breadcrumbs } from '@/components/ui/page';
import { CONTENT_CATEGORIES } from '@/data/official-contents';
import { useAsync } from '@/hooks/useAsync';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { contentService } from '@/services/network-service';
import type { ContentCategory } from '@/types';
import { normalize } from '@/utils/format';
import { CategoryBadge } from './CategoryBadge';

const CATS = ['Todos', ...CONTENT_CATEGORIES] as const;

export function MentalHealthPage() {
  useDocumentTitle('Saúde mental');
  const { data, loading, error, retry } = useAsync(() => contentService.list(), []);
  const [cat, setCat] = useState<'Todos' | ContentCategory>('Todos');
  const [q, setQ] = useState('');

  const items = useMemo(
    () => (data ?? []).filter((c) => (cat === 'Todos' || c.category === cat) && (!q || normalize(`${c.title} ${c.description} ${c.category}`).includes(normalize(q)))),
    [data, cat, q],
  );

  return (
    <>
      <Breadcrumbs items={[{ label: 'Início', to: '/' }, { label: 'Saúde mental' }]} />
      <section className="on-dark flex flex-wrap items-center justify-between gap-6 rounded-2xl bg-brand-strong p-6 text-white sm:p-10">
        <div className="flex flex-[1_1_380px] flex-col gap-2.5">
          <h1 className="text-[clamp(1.625rem,2.6vw,2.125rem)] font-bold leading-tight text-white">Cuidar da mente também é cuidar da saúde</h1>
          <p className="text-[17px] leading-relaxed text-brand-soft">Resumos em linguagem simples de conteúdos oficiais do Ministério da Saúde, para entender o que você sente e saber onde buscar cuidado no SUS.</p>
        </div>
        <div className="flex min-h-[52px] max-w-md flex-[1_1_300px] items-center gap-2.5 rounded-lg bg-white px-4 text-muted">
          <Search className="size-5 shrink-0" aria-hidden />
          <label htmlFor="content-q" className="sr-only">Buscar conteúdos</label>
          <input id="content-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar conteúdos" className="min-w-0 flex-1 bg-transparent text-base text-ink outline-none focus-visible:outline-none" />
        </div>
      </section>

      <ChoiceGroup label="Categorias" options={CATS} value={cat} onChange={setCat} size="sm" />

      {error ? (
        <ErrorState message={error} onRetry={retry} />
      ) : loading ? (
        <LoadingBlock rows={3} label="Carregando conteúdos" />
      ) : items.length === 0 ? (
        <EmptyState title="Nenhum conteúdo encontrado" action={<Button variant="secondary" onClick={() => { setCat('Todos'); setQ(''); }}>Ver todos os conteúdos</Button>} />
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,280px),1fr))] gap-4">
          {items.map((c) => (
            <article key={c.slug} className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-5 transition-colors hover:border-line-strong">
              <CategoryBadge category={c.category} />
              <h2 className="text-lg font-bold leading-snug">
                <Link to={`/saude-mental/${c.slug}`} className="hover:underline">{c.title}</Link>
              </h2>
              <p className="flex-1 text-[15px] leading-relaxed text-muted">{c.description}</p>
              <p className="text-[13px] text-muted">
                {c.readMinutes} min de leitura
                <br />Fonte: {c.publisher}
              </p>
            </article>
          ))}
        </div>
      )}
      <p className="text-sm text-muted">
        Cada conteúdo é um resumo de uma página oficial do Ministério da Saúde, com link para o texto completo. Eles informam, mas não substituem a avaliação de um profissional de saúde.
      </p>
    </>
  );
}
