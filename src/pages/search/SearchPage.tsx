import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { EmptyState, LoadingBlock } from '@/components/ui/feedback';
import { PageHeader } from '@/components/ui/page';
import { homeFor, useUser } from '@/contexts/AuthContext';
import { useAsync } from '@/hooks/useAsync';
import { searchService, type SearchResult } from '@/services/search-service';

export function SearchPage() {
  const user = useUser();
  const [params] = useSearchParams();
  const q = params.get('q') ?? '';
  const { data, loading } = useAsync(() => searchService.search(q, user.role, user.mockId), [q, user.role]);

  const groups = useMemo(() => {
    const map = new Map<SearchResult['group'], SearchResult[]>();
    (data ?? []).forEach((r) => map.set(r.group, [...(map.get(r.group) ?? []), r]));
    return [...map.entries()];
  }, [data]);

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Início', to: homeFor(user) }, { label: 'Busca' }]}
        title={q ? `Resultados para “${q}”` : 'Busca'}
        docTitle="Busca"
        description={loading ? 'Buscando…' : `${data?.length ?? 0} resultado(s)`}
      />
      {loading ? (
        <LoadingBlock rows={3} label="Buscando" />
      ) : !data?.length ? (
        <EmptyState title="Nada encontrado" description="Tente outra palavra, como “hemograma”, “CAPS” ou “ansiedade”." />
      ) : (
        groups.map(([group, items]) => (
          <section key={group} aria-labelledby={`g-${group}`} className="flex flex-col gap-2">
            <h2 id={`g-${group}`} className="text-lg font-bold">{group}</h2>
            <ul className="divide-y divide-[#EEF2EF] rounded-xl border border-line bg-surface">
              {items.map((r) => (
                <li key={`${r.group}-${r.id}`}>
                  <Link to={r.href} className="flex min-h-14 items-center justify-between gap-3 px-5 py-3 hover:bg-canvas">
                    <span className="flex flex-col">
                      <strong className="text-[15px]">{r.title}</strong>
                      <span className="text-sm text-muted">{r.subtitle}</span>
                    </span>
                    <ChevronRight className="size-5 text-muted" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </>
  );
}
