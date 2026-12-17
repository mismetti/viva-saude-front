import { mockHealthUnits } from '@/data/mock-health-units';
import { officialContents } from '@/data/official-contents';
import type { MentalHealthContent, UnitType } from '@/types';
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
  phone?: string;
  openingHours?: string;
  services?: string[];
  latitude: number;
  longitude: number;
  cnes?: string;
  source: 'CNES' | 'DEMONSTRACAO';
  municipalityCode?: number;
  sourceUpdatedOn?: string;
  locationApproximate?: boolean;
}

export type ApiUnitType = ApiHealthUnit['type'];

const TYPE_FROM_API: Record<ApiUnitType, UnitType> = {
  UBS: 'UBS',
  CAPS: 'CAPS',
  CAPS_AD: 'CAPS AD',
  CAPS_IJ: 'CAPS IJ',
  UPA: 'UPA',
  HOSPITAL: 'Hospital',
};

/** Unidade da Rede SUS como as telas usam. */
export interface NetworkUnit {
  id: string;
  name: string;
  type: UnitType;
  typeLabel: string;
  municipality: string;
  state: string;
  address: string;
  phone?: string;
  hours?: string;
  services: string[];
  latitude: number;
  longitude: number;
  /** A coordenada do CNES é um ponto genérico: fora do mapa e sem distância. */
  approximate: boolean;
  cnes?: string;
  official: boolean;
  municipalityCode?: number;
  updatedOn?: string;
  /** Só na busca por proximidade. */
  distanceMeters?: number;
}

export interface Municipality {
  code: number;
  name: string;
  uf: string;
}

export interface BrState {
  uf: string;
  name: string;
  code: number;
}

export interface NearbyResult {
  origin?: Municipality;
  units: NetworkUnit[];
  attribution?: string;
}

const toUnit = (u: ApiHealthUnit, distanceMeters?: number): NetworkUnit => ({
  id: u.id,
  name: u.name,
  type: TYPE_FROM_API[u.type] ?? 'UBS',
  typeLabel: u.typeLabel,
  municipality: u.municipality,
  state: u.state,
  address: u.address,
  phone: u.phone,
  hours: u.openingHours,
  services: u.services ?? [],
  latitude: u.latitude,
  longitude: u.longitude,
  approximate: !!u.locationApproximate,
  cnes: u.cnes,
  official: u.source === 'CNES',
  municipalityCode: u.municipalityCode,
  updatedOn: u.sourceUpdatedOn,
  distanceMeters,
});

/** Nomes de unidades já vistas, para mostrar sem nova chamada. */
const names = new Map<string, string>();
const remember = (units: NetworkUnit[]) => {
  units.forEach((u) => names.set(u.id, u.name));
  return units;
};

export const networkService = {
  /**
   * Unidades perto de um ponto. A localização vai só para a API do VIVA+ Saúde, que não a grava;
   * ao CNES vai apenas o código do município.
   */
  async nearby(lat: number, lng: number, radiusKm: number): Promise<NearbyResult> {
    const r = await http.get<{ origin?: Municipality; items: { unit: ApiHealthUnit; distanceMeters: number }[]; attribution?: string }>(
      '/health-units/nearby',
      { lat: lat.toFixed(5), lng: lng.toFixed(5), radiusKm, limit: 200 },
      false,
    );
    return { origin: r.origin, units: remember(r.items.map((i) => toUnit(i.unit, i.distanceMeters))), attribution: r.attribution };
  },

  /** Todas as unidades de um município (a API traz do CNES se ainda não tiver). */
  async byMunicipality(code: number): Promise<NetworkUnit[]> {
    const all: ApiHealthUnit[] = [];
    for (let page = 0; page < 30; page++) {
      const res = await http.get<Page<ApiHealthUnit>>('/health-units', { municipalityCode: code, page, size: 100 }, false);
      all.push(...res.items);
      if (page + 1 >= res.totalPages) break;
    }
    return remember(all.map((u) => toUnit(u)));
  },

  /** Busca por nome (sem diferenciar acentos), opcionalmente num município. */
  async search(name: string, municipalityCode?: number, size = 20): Promise<NetworkUnit[]> {
    const res = await http.get<Page<ApiHealthUnit>>('/health-units', { name, municipalityCode, page: 0, size }, false);
    return remember(res.items.map((u) => toUnit(u)));
  },

  async unit(id: string): Promise<NetworkUnit> {
    const u = toUnit(await http.get<ApiHealthUnit>(`/health-units/${encodeURIComponent(id)}`, undefined, false));
    remember([u]);
    return u;
  },

  states: () => http.get<BrState[]>('/health-units/states', undefined, false),
  municipalities: (uf: string) => http.get<Municipality[]>(`/health-units/states/${encodeURIComponent(uf)}/municipalities`, undefined, false),

  /**
   * Nome de uma unidade. Os módulos ainda simulados (consultas, agenda…) apontam
   * para os ids fictícios do frontend, por isso a busca cai no mock quando não acha.
   */
  unitName: (id: string) => names.get(id) ?? mockHealthUnits.find((u) => u.id === id)?.name ?? 'Unidade não informada',
};

export const contentService = {
  list: (): Promise<MentalHealthContent[]> => simulate(() => officialContents),
  bySlug: (slug: string) => simulate(() => officialContents.find((c) => c.slug === slug) ?? null),
};
