import type { Role } from '@/types';
import { normalize } from '@/utils/format';
import { simulate } from './api';
import { examStore, medicationStore, vaccinationStore } from './health-record-service';
import { mockHealthUnits } from '@/data/mock-health-units';
import { mockContents } from '@/data/mock-contents';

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

/** Busca local nos dados que o perfil pode ver. */
export const searchService = {
  search: (query: string, role: Role, patientId?: string) =>
    simulate((): SearchResult[] => {
      const q = normalize(query.trim());
      if (!q) return [];
      const hit = (...fields: string[]) => fields.some((f) => normalize(f).includes(q));
      const results: SearchResult[] = PAGES.filter((p) => p.roles.includes(role) && hit(p.title, p.subtitle));

      if (role === 'paciente' && patientId) {
        examStore.all().filter((e) => e.patientId === patientId && hit(e.name, e.lab)).forEach((e) =>
          results.push({ id: e.id, title: e.name, subtitle: e.lab, group: 'Exames', href: `/exames/${e.id}` }));
        medicationStore.all().filter((m) => m.patientId === patientId && hit(m.name)).forEach((m) =>
          results.push({ id: m.id, title: m.name, subtitle: m.frequency, group: 'Medicamentos', href: '/medicamentos' }));
        vaccinationStore.all().filter((v) => v.patientId === patientId && hit(v.vaccine)).forEach((v) =>
          results.push({ id: v.id, title: `${v.vaccine} — ${v.dose}`, subtitle: v.unitName, group: 'Vacinas', href: '/vacinacao' }));
      }
      mockHealthUnits.filter((u) => u.id !== 'unit-lab-central' && hit(u.name, u.type, u.municipality, ...u.services)).forEach((u) =>
        results.push({ id: u.id, title: u.name, subtitle: `${u.type} · ${u.municipality}`, group: 'Unidades de saúde', href: `/rede-sus?unidade=${u.id}` }));
      mockContents.filter((c) => hit(c.title, c.category, c.description)).forEach((c) =>
        results.push({ id: c.slug, title: c.title, subtitle: c.category, group: 'Saúde mental', href: `/saude-mental/${c.slug}` }));
      return results;
    }),
};
