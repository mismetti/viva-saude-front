import { http } from './http';
import {
  CATEGORY_PATH,
  prontuarioService,
  type ApiCategory,
  type ApiSource,
  type HistoryPage,
  type RecordResponse,
  type TimelineItem,
} from './prontuario-service';

/**
 * Registros do próprio paciente no prontuário da API (/patients/me/...), usados pelas telas
 * de Vacinação, Medicamentos, Exames, Visão geral, busca e Privacidade.
 */

export interface VaccinationDetails {
  dose?: string;
  lot?: string;
  manufacturer?: string;
}

export type MedicationKind = 'PRESCRITO' | 'DISPENSADO' | 'ADMINISTRADO' | 'DECLARADO_PACIENTE';
export type MedicationUseStatus = 'EM_USO' | 'FINALIZADO' | 'INTERROMPIDO' | 'NAO_INFORMADO';

export interface MedicationDetails {
  kind?: MedicationKind;
  dosage?: string;
  frequency?: string;
  route?: string;
  startDate?: string;
  endDate?: string;
  useStatus?: MedicationUseStatus;
  prescriberName?: string;
  quantityDispensed?: string;
  prescriptionId?: string;
}

export type ExamStatus = 'SOLICITADO' | 'EM_ANALISE' | 'DISPONIVEL';

export interface ExamParameter {
  name: string;
  value: string;
  unit?: string;
  referenceRange?: string;
}

export interface ExamDetails {
  status: ExamStatus;
  laboratory?: string;
  /** Só na consulta individual. */
  report?: string;
  /** Só na consulta individual. */
  parameters?: ExamParameter[];
}

export type DocumentType = 'LAUDO' | 'RECEITA' | 'ATESTADO' | 'RELATORIO' | 'EXAME' | 'ENCAMINHAMENTO' | 'OUTRO';

export interface DocumentDetails {
  type: DocumentType;
  fileName: string;
  contentType: string;
  sizeBytes: number;
}

/**
 * Medicamento atual: prescrito ou informado pelo paciente, não finalizado nem interrompido e sem término no passado.
 * Não afirma que está "em uso": quando a situação não foi informada, a tela mostra isso.
 */
export function isCurrentMedication(d: MedicationDetails, today = new Date().toISOString().slice(0, 10)): boolean {
  if (d.kind !== 'PRESCRITO' && d.kind !== 'DECLARADO_PACIENTE') return false;
  if (d.useStatus === 'FINALIZADO' || d.useStatus === 'INTERROMPIDO') return false;
  return !d.endDate || d.endDate >= today;
}

export type VaccineDose = RecordResponse<VaccinationDetails>;
export type MedicationRecord = RecordResponse<MedicationDetails>;
export type ExamRecord = RecordResponse<ExamDetails>;
export type DocumentRecord = RecordResponse<DocumentDetails>;

export interface RecordList<D> {
  items: RecordResponse<D>[];
  notice?: string;
}

type Query = Record<string, string | number | undefined>;

const PAGE_SIZE = 100;
const ME = '/patients/me';

const page = <T>(path: string, query: Query) => http.get<HistoryPage<T>>(`${ME}/${path}`, query);

/** Todas as páginas de uma lista (a API devolve no máximo 100 por vez). */
async function allPages<T>(path: string, query: Query = {}): Promise<{ items: T[]; notice?: string }> {
  const first = await page<T>(path, { ...query, page: 0, size: PAGE_SIZE });
  const rest = await Promise.all(
    Array.from({ length: Math.max(0, first.totalPages - 1) }, (_, i) => page<T>(path, { ...query, page: i + 1, size: PAGE_SIZE })),
  );
  return { items: [first, ...rest].flatMap((p) => p.items), notice: first.notice };
}

const list = <D>(category: ApiCategory, query: Query = {}) => allPages<RecordResponse<D>>(CATEGORY_PATH[category], query) as Promise<RecordList<D>>;

export const myRecords = {
  /** Da mais recente para a mais antiga. A API manda junto o aviso de que falta de registro não é falta de vacina. */
  vaccinations: () => list<VaccinationDetails>('VACINA'),
  medications: () => list<MedicationDetails>('MEDICAMENTO'),
  exams: () => list<ExamDetails>('EXAME'),
  documents: () => list<DocumentDetails>('DOCUMENTO'),

  /** Consulta individual: traz laudo e parâmetros do exame. */
  exam: (id: string) => prontuarioService.find('me', 'EXAME', id) as unknown as Promise<ExamRecord>,

  /** Busca pelo título nas categorias que o paciente procura no topo da tela. */
  async search(q: string): Promise<{ category: ApiCategory; record: RecordResponse }[]> {
    const categories: ApiCategory[] = ['VACINA', 'MEDICAMENTO', 'EXAME'];
    const pages = await Promise.all(categories.map((c) => page<RecordResponse>(CATEGORY_PATH[c], { q, page: 0, size: 10 })));
    return pages.flatMap((p, i) => p.items.map((record) => ({ category: categories[i]!, record })));
  },

  /** Registros que a própria pessoa fez (só esses ela pode apagar), de todas as categorias. */
  async selfReported(userId: string): Promise<TimelineItem[]> {
    const { items } = await allPages<TimelineItem>('health-records', { source: 'PACIENTE' satisfies ApiSource });
    return items.filter((i) => i.record.provenance.recordedById === userId);
  },

  /** Exclusão a pedido do titular: a API tira o registro das consultas e guarda autor, data e motivo. */
  async deleteSelfReported(userId: string, reason: string): Promise<number> {
    const items = await myRecords.selfReported(userId);
    for (const { record } of items) await prontuarioService.remove('me', record.id, record.version, reason);
    return items.length;
  },
};
