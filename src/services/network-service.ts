import { mockHealthUnits } from '@/data/mock-health-units';
import { mockContents } from '@/data/mock-contents';
import type { HealthUnit, MentalHealthContent, UnitType } from '@/types';
import { simulate } from './api';
import { http, type Page } from './http';

/** Formato da API (GET /health-units). */
interface ApiHealthUnit {
  id: string;
  name: string;
  type: 'UBS' | 'CAPS' | 'CAPS_AD' | 'CAPS_IJ' | 'UPA' | 'HOSPITAL';
  typeLabel: string;
  municipality: string;
  state: string;
  address: string;
  phone: string;
  openingHours: string;
  services: string[];
  latitude: number;
  longitude: number;
}

const TYPE_FROM_API: Record<ApiHealthUnit['type'], UnitType> = {
  UBS: 'UBS',
  CAPS: 'CAPS',
  CAPS_AD: 'CAPS AD',
  CAPS_IJ: 'CAPS IJ',
  UPA: 'UPA',
  HOSPITAL: 'Hospital',
};

/** Converte latitude/longitude em posição (%) no mapa ilustrativo, com margem. */
function toMapPositions(units: ApiHealthUnit[]) {
  const lats = units.map((u) => u.latitude);
  const lngs = units.map((u) => u.longitude);
  const [minLat, maxLat, minLng, maxLng] = [Math.min(...lats), Math.max(...lats), Math.min(...lngs), Math.max(...lngs)];
  const scale = (v: number, min: number, max: number) => (max === min ? 50 : 10 + ((v - min) / (max - min)) * 80);
  return (u: ApiHealthUnit) => ({ x: scale(u.longitude, minLng, maxLng), y: 100 - scale(u.latitude, minLat, maxLat) });
}

/** Unidades reais já carregadas, para resolver nomes por id sem nova chamada. */
const cache = new Map<string, HealthUnit>();

export const networkService = {
  /** Rede pública vinda da API (todas as páginas, ordenadas por nome). */
  async units(): Promise<HealthUnit[]> {
    const all: ApiHealthUnit[] = [];
    for (let page = 0; ; page++) {
      const res = await http.get<Page<ApiHealthUnit>>('/health-units', { page, size: 100 }, false);
      all.push(...res.items);
      if (page + 1 >= res.totalPages) break;
    }
    const pos = toMapPositions(all);
    const units = all.map(
      (u): HealthUnit => ({
        id: u.id,
        name: u.name,
        type: TYPE_FROM_API[u.type] ?? 'UBS',
        municipality: u.municipality,
        address: u.address,
        phone: u.phone ?? '',
        hours: u.openingHours ?? '',
        services: u.services ?? [],
        map: pos(u),
      }),
    );
    units.forEach((u) => cache.set(u.id, u));
    return units;
  },
  /**
   * Nome de uma unidade. Os módulos ainda simulados (consultas, prescrições…) apontam
   * para os ids fictícios do frontend, por isso a busca cai no mock quando não acha na API.
   */
  unitName: (id: string) => cache.get(id)?.name ?? mockHealthUnits.find((u) => u.id === id)?.name ?? 'Unidade não informada',
  unit: (id: string) => cache.get(id) ?? mockHealthUnits.find((u) => u.id === id),
};

export const contentService = {
  list: (): Promise<MentalHealthContent[]> => simulate(() => mockContents),
  bySlug: (slug: string) => simulate(() => mockContents.find((c) => c.slug === slug) ?? null),
};
