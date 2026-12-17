import type { Role } from '@/types';
import { normalize } from '@/utils/format';
import { simulate } from './api';
import { myRecords } from './my-records-service';
import { networkService } from './network-service';
import { officialContents } from '@/data/official-contents';

export interface SearchResult {
  id: string;
  title: string;
  subtitle: string;
  group: 'Exames' | 'Medicamentos' | 'Vacinas' | 'Unidades de saúde' | 'Saúde mental' | 'Páginas';
  href: string;
}

const PAGES: (SearchResult & { roles: Role[] })[] = [
  { id: 'pg-hist', title: 'Meu histórico de saúde', subtitle: 'Linha do tempo e registros', group: 'Páginas', href: '/historico', roles: ['paciente'] },
  { id: 'pg-ajuda', title: 'Ajuda em crises', subtitle: 'SAMU 192 · CVV 188', group: 'Páginas', href: '/ajuda', roles: ['paciente', 'profissional', 'gestor', 'admin'] },
  { id: 'pg-priv', title: 'Privacidade e seus dados', subtitle: 'Consentimentos e direitos (LGPD)', group: 'Páginas', href: '/privacidade', roles: ['paciente'] },
  { id: 'pg-at', title: 'Atendimentos', subtitle: 'Consultas e solicitações', group: 'Páginas', href: '/atendimentos', roles: ['paciente'] },
  { id: 'pg-agenda', title: 'Agenda do dia', subtitle: 'Consultas e avaliações', group: 'Páginas', href: '/profissional/agenda', roles: ['profissional'] },
  { id: 'pg-stats', title: 'Estatísticas', subtitle: 'Dados anonimizados da rede', group: 'Páginas', href: '/estatisticas', roles: ['profissional', 'gestor', 'admin'] },
];

/** Registros do próprio paciente (vacinas, medicamentos e exames), na API. Se a API falhar, a busca segue com o resto. */
async function recordResults(query: string): Promise<SearchResult[]> {
  try {
    const found = await myRecords.search(query);
    return found.map(({ category, record: { record: r, details } }) => {
      const d = details as Record<string, string | undefined>;
      if (category === 'VACINA')
        return {
          id: r.id,
          title: d.dose ? `${r.title} — ${d.dose}` : r.title,
          subtitle: r.healthUnitName ?? r.provenance.informationSource ?? 'Local não informado',
          group: 'Vacinas' as const,
          href: '/vacinacao',
        };
      if (category === 'MEDICAMENTO')
        return { id: r.id, title: r.title, subtitle: [d.dosage, d.frequency].filter(Boolean).join(', ') || 'Medicamento', group: 'Medicamentos' as const, href: '/medicamentos' };
      return { id: r.id, title: r.title, subtitle: d.laboratory ?? r.healthUnitName ?? 'Exame', group: 'Exames' as const, href: `/exames/${r.id}` };
    });
  } catch {
    return [];
  }
}

/** Unidades da Rede SUS já trazidas do CNES, pelo nome. */
async function unitResults(query: string): Promise<SearchResult[]> {
  try {
    const units = await networkService.search(query, undefined, 8);
    return units.map((u) => ({
      id: u.id,
      title: u.name,
      subtitle: `${u.type} · ${u.municipality} - ${u.state}`,
      group: 'Unidades de saúde' as const,
      href: `/rede-sus?unidade=${u.id}`,
    }));
  } catch {
    return [];
  }
}

/** Busca nos dados que o perfil pode ver. */
export const searchService = {
  search: async (query: string, role: Role): Promise<SearchResult[]> => {
    const term = query.trim();
    const [local, records, units] = await Promise.all([
      localSearch(query, role),
      role === 'paciente' && term ? recordResults(term) : Promise.resolve([]),
      term.length >= 3 ? unitResults(term) : Promise.resolve([]),
    ]);
    return [...records, ...units, ...local];
  },
};

const localSearch = (query: string, role: Role) =>
    simulate((): SearchResult[] => {
      const q = normalize(query.trim());
      if (!q) return [];
      const hit = (...fields: string[]) => fields.some((f) => normalize(f).includes(q));
      const results: SearchResult[] = PAGES.filter((p) => p.roles.includes(role) && hit(p.title, p.subtitle));

      officialContents.filter((c) => hit(c.title, c.category, c.description, c.sourceTitle)).forEach((c) =>
        results.push({ id: c.slug, title: c.title, subtitle: c.category, group: 'Saúde mental', href: `/saude-mental/${c.slug}` }));
      return results;
    });
