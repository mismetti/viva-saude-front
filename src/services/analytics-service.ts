import { APP_CONFIG } from '@/config/app';
import { requestAggregates, seedAnonymizedRecords, STAT_MONTHS } from '@/data/mock-statistics';
import type { AnonymizedRecord, Evolution, Outcome, ServiceCategory } from '@/types';
import { simulate } from './api';
import { http } from './http';
import { anonymizedStore } from './professional-service';

export interface AnalyticsFilters {
  months: number;
  municipality: string; // 'Todos' ou nome
  category: ServiceCategory | 'Todas';
}

export interface Bucket {
  label: string;
  count: number;
  /** true quando o grupo tem menos registros que o mínimo (k-anonimato). */
  suppressed: boolean;
}

const k = APP_CONFIG.privacy.minGroupSize;
const bucket = (label: string, count: number): Bucket => ({ label, count, suppressed: count > 0 && count < k });

/**
 * Agregações sobre dados anonimizados (LGPD art. 12) e contagens agregadas.
 * Nenhum dado individual sai desta camada: só totais, com supressão de grupos pequenos.
 */
export const analyticsService = {
  summary: (f: AnalyticsFilters) =>
    simulate(() => {
      const months = STAT_MONTHS.slice(-f.months);
      const inScope = <T extends { month: string; municipality: string; category: ServiceCategory }>(x: T) =>
        months.includes(x.month) &&
        (f.municipality === 'Todos' || x.municipality === f.municipality) &&
        (f.category === 'Todas' || x.category === f.category);

      const records: AnonymizedRecord[] = [...seedAnonymizedRecords, ...anonymizedStore.all()].filter(inScope);
      const reqs = requestAggregates.filter(inScope);

      const totalRequests = reqs.reduce((a, r) => a + r.requests, 0);
      const completed = records.filter((r) => r.outcome === 'Realizado').length;
      const waits = records.filter((r) => r.outcome === 'Realizado').map((r) => r.waitDays);
      const avgWait = waits.length ? waits.reduce((a, b) => a + b, 0) / waits.length : 0;

      const monthly = months.map((m) => ({
        month: m,
        requests: reqs.filter((r) => r.month === m).reduce((a, r) => a + r.requests, 0),
        completed: records.filter((r) => r.month === m && r.outcome === 'Realizado').length,
      }));

      const countBy = <K extends string>(items: AnonymizedRecord[], key: (r: AnonymizedRecord) => K | undefined) => {
        const map = new Map<K, number>();
        items.forEach((r) => {
          const kk = key(r);
          if (kk) map.set(kk, (map.get(kk) ?? 0) + 1);
        });
        return [...map.entries()].sort((a, b) => b[1] - a[1]).map(([label, count]) => bucket(label, count));
      };

      const byMunicipality = (() => {
        const map = new Map<string, number>();
        reqs.forEach((r) => map.set(r.municipality, (map.get(r.municipality) ?? 0) + r.requests));
        return [...map.entries()].sort((a, b) => b[1] - a[1]).map(([label, count]) => bucket(label, count));
      })();
      const byService = (() => {
        const map = new Map<string, number>();
        reqs.forEach((r) => map.set(r.service, (map.get(r.service) ?? 0) + r.requests));
        return [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([label, count]) => bucket(label, count));
      })();

      const outcomes = countBy<Outcome>(records, (r) => r.outcome);
      const evolution = countBy<Evolution>(records, (r) => (r.evolution && r.evolution !== 'Não se aplica' ? r.evolution : undefined));
      const ageBands = countBy(records, (r) => r.ageBand);

      return {
        evaluations: records.length,
        demoEvaluations: anonymizedStore.all().length,
        totalRequests,
        completed,
        pending: Math.max(0, totalRequests - completed),
        completionRate: totalRequests ? completed / totalRequests : 0,
        avgWait,
        monthly,
        byMunicipality,
        byService,
        outcomes,
        evolution,
        ageBands,
      };
    }),
};

export type AnalyticsSummary = Awaited<ReturnType<typeof analyticsService.summary>>;

/* ---------- Indicadores reais da API (GET /indicators/users) ---------- */

export interface CountItem {
  group: string;
  /** null quando o grupo foi suprimido por ser pequeno demais. */
  count: number | null;
  suppressed: boolean;
}
export interface UserIndicators {
  activeUsersByRole: CountItem[];
  newAccountsLast30Days: CountItem;
  minGroupSize: number;
  generatedAt: string;
}

/** Contagens de contas, já agregadas e com supressão de grupos pequenos no servidor. GESTOR e ADMIN. */
export const indicatorService = {
  users: () => http.get<UserIndicators>('/indicators/users'),
};
