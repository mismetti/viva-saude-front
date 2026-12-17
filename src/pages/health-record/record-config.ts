import type { ApiCategory, ApiSource, ApiVerification, DatePrecision, RevisionType } from '@/services/prontuario-service';
import type { RecordSource, Verification } from '@/types';
import { formatDate } from '@/utils/format';

export const CATEGORIES: { value: ApiCategory; label: string; singular: string }[] = [
  { value: 'CONDICAO', label: 'Condições de saúde', singular: 'Condição de saúde' },
  { value: 'ALERGIA', label: 'Alergias', singular: 'Alergia' },
  { value: 'MEDICAMENTO', label: 'Medicamentos', singular: 'Medicamento' },
  { value: 'VACINA', label: 'Vacinas', singular: 'Vacina' },
  { value: 'EXAME', label: 'Exames', singular: 'Exame' },
  { value: 'ATENDIMENTO', label: 'Atendimentos', singular: 'Atendimento' },
  { value: 'PROCEDIMENTO', label: 'Procedimentos', singular: 'Procedimento' },
  { value: 'ENCAMINHAMENTO', label: 'Encaminhamentos', singular: 'Encaminhamento' },
  { value: 'DOCUMENTO', label: 'Documentos', singular: 'Documento' },
  { value: 'OBSERVACAO', label: 'Observações clínicas', singular: 'Observação clínica' },
];
export const categoryLabel = (c: ApiCategory) => CATEGORIES.find((x) => x.value === c)!.singular;

/** O que o título representa em cada categoria. */
export const TITLE_LABEL: Record<ApiCategory, string> = {
  CONDICAO: 'Nome da condição',
  ALERGIA: 'A que tem alergia',
  MEDICAMENTO: 'Nome do medicamento',
  VACINA: 'Nome da vacina',
  EXAME: 'Nome do exame',
  ATENDIMENTO: 'Motivo do atendimento',
  PROCEDIMENTO: 'Nome do procedimento',
  ENCAMINHAMENTO: 'Encaminhamento para',
  DOCUMENTO: 'Nome do documento',
  OBSERVACAO: 'Assunto',
};

export const SOURCE_LABEL: Record<ApiSource, string> = {
  PACIENTE: 'Informado pelo paciente',
  PROFISSIONAL_SAUDE: 'Profissional de saúde',
  SISTEMA_EXTERNO: 'Sistema externo',
  UNIDADE_SAUDE: 'Unidade de saúde',
};

/** Selo visual: o que veio do paciente nunca aparece como oficial. */
export const toSource = (s: ApiSource): RecordSource =>
  s === 'PACIENTE' ? 'paciente' : s === 'SISTEMA_EXTERNO' ? 'oficial' : 'profissional';
export const toVerification = (v: ApiVerification): Verification =>
  v === 'VERIFICADO' ? 'verificado' : v === 'AGUARDANDO' ? 'aguardando' : 'nao_verificado';

export const VERIFICATION_LABEL: Record<ApiVerification, string> = {
  NAO_VERIFICADO: 'Não verificado',
  AGUARDANDO: 'Aguardando confirmação',
  VERIFICADO: 'Verificado',
};

export const REVISION_LABEL: Record<RevisionType, string> = {
  CORRECAO: 'Correção',
  VERIFICACAO: 'Mudança na verificação',
  EXCLUSAO: 'Exclusão',
};

export const PRECISION_LABEL: Record<DatePrecision, string> = { DIA: 'Dia exato', MES: 'Só o mês', ANO: 'Só o ano' };

/** Data do evento respeitando a precisão: "03/2019" quando só se sabe o mês. */
export function eventDateText(date: string, precision: DatePrecision = 'DIA') {
  const [y, m] = date.split('-');
  if (precision === 'ANO') return y!;
  if (precision === 'MES') return `${m}/${y}`;
  return formatDate(date);
}

export type Option = [value: string, label: string];

export interface FieldDef {
  key: string;
  label: string;
  type: 'text' | 'textarea' | 'date' | 'select' | 'params';
  options?: Option[];
  required?: boolean;
  hint?: string;
  /** Opções que o paciente não pode escolher. */
  patientOptions?: Option[];
  /** Escondido para o paciente (a API define o valor). */
  professionalOnly?: boolean;
  /** Não pode ser corrigido depois de criado. */
  fixed?: boolean;
  /** Só aparece na leitura. */
  readOnly?: boolean;
}

export const MEDICATION_KIND: Option[] = [
  ['PRESCRITO', 'Prescrito'],
  ['DISPENSADO', 'Dispensado (entregue na farmácia)'],
  ['ADMINISTRADO', 'Administrado (aplicado na unidade)'],
  ['DECLARADO_PACIENTE', 'Declarado pelo paciente'],
];

export const DETAIL_FIELDS: Record<ApiCategory, FieldDef[]> = {
  CONDICAO: [
    { key: 'kind', label: 'Tipo', type: 'select', required: true, options: [['CONDICAO', 'Condição'], ['DIAGNOSTICO', 'Diagnóstico']], patientOptions: [['CONDICAO', 'Condição']], hint: 'Diagnóstico só pode ser registrado por profissional.' },
    { key: 'cid10', label: 'CID-10', type: 'text', hint: 'Exemplo: I10' },
    { key: 'clinicalStatus', label: 'Situação', type: 'select', required: true, options: [['ATIVA', 'Ativa'], ['EM_INVESTIGACAO', 'Em investigação'], ['RESOLVIDA', 'Resolvida']] },
    { key: 'resolvedOn', label: 'Resolvida em', type: 'date', hint: 'Só para situação resolvida.' },
  ],
  ALERGIA: [
    { key: 'allergenType', label: 'Tipo de agente', type: 'select', required: true, options: [['MEDICAMENTO', 'Medicamento'], ['ALIMENTO', 'Alimento'], ['AMBIENTAL', 'Ambiental'], ['OUTRO', 'Outro']] },
    { key: 'severity', label: 'Gravidade', type: 'select', options: [['NAO_INFORMADA', 'Não informada'], ['LEVE', 'Leve'], ['MODERADA', 'Moderada'], ['GRAVE', 'Grave']] },
    { key: 'reaction', label: 'Reação', type: 'textarea' },
  ],
  MEDICAMENTO: [
    { key: 'kind', label: 'Tipo de registro', type: 'select', required: true, options: MEDICATION_KIND, professionalOnly: true, fixed: true, hint: 'Prescrito, dispensado, administrado e declarado são registros diferentes e não se convertem.' },
    { key: 'dosage', label: 'Dose', type: 'text', hint: 'Exemplo: 50 mg' },
    { key: 'frequency', label: 'Frequência', type: 'text', hint: 'Exemplo: 1 vez ao dia' },
    { key: 'route', label: 'Via', type: 'text', hint: 'Exemplo: oral' },
    { key: 'startDate', label: 'Início', type: 'date' },
    { key: 'endDate', label: 'Fim', type: 'date' },
    { key: 'useStatus', label: 'Situação de uso', type: 'select', options: [['NAO_INFORMADO', 'Não informada'], ['EM_USO', 'Em uso'], ['FINALIZADO', 'Finalizado'], ['INTERROMPIDO', 'Interrompido']], hint: 'Só para prescrito ou declarado.' },
    { key: 'prescriberName', label: 'Quem prescreveu', type: 'text' },
    { key: 'quantityDispensed', label: 'Quantidade dispensada', type: 'text', professionalOnly: true, hint: 'Só para dispensado.' },
  ],
  VACINA: [
    { key: 'dose', label: 'Dose', type: 'text', hint: 'Exemplo: 2ª dose' },
    { key: 'lot', label: 'Lote', type: 'text' },
    { key: 'manufacturer', label: 'Fabricante', type: 'text' },
  ],
  EXAME: [
    { key: 'status', label: 'Situação', type: 'select', required: true, options: [['SOLICITADO', 'Solicitado'], ['EM_ANALISE', 'Em análise'], ['DISPONIVEL', 'Resultado disponível']] },
    { key: 'laboratory', label: 'Laboratório', type: 'text' },
    { key: 'report', label: 'Laudo', type: 'textarea' },
    { key: 'parameters', label: 'Resultados', type: 'params' },
  ],
  ATENDIMENTO: [
    { key: 'type', label: 'Tipo', type: 'select', required: true, options: [['CONSULTA', 'Consulta'], ['TELECONSULTA', 'Teleconsulta'], ['URGENCIA', 'Urgência'], ['INTERNACAO', 'Internação'], ['VISITA_DOMICILIAR', 'Visita domiciliar'], ['OUTRO', 'Outro']] },
    { key: 'specialty', label: 'Especialidade', type: 'text' },
    { key: 'professionalName', label: 'Profissional', type: 'text' },
    { key: 'summary', label: 'Resumo', type: 'textarea' },
  ],
  PROCEDIMENTO: [
    { key: 'sigtapCode', label: 'Código SIGTAP', type: 'text', hint: '10 dígitos' },
    { key: 'professionalName', label: 'Profissional', type: 'text' },
    { key: 'outcome', label: 'Resultado', type: 'textarea' },
  ],
  ENCAMINHAMENTO: [
    { key: 'specialty', label: 'Especialidade', type: 'text', required: true },
    { key: 'priority', label: 'Prioridade', type: 'select', required: true, options: [['ROTINA', 'Rotina'], ['PRIORITARIO', 'Prioritário'], ['URGENTE', 'Urgente']] },
    { key: 'status', label: 'Situação', type: 'select', required: true, options: [['SOLICITADO', 'Solicitado'], ['AGENDADO', 'Agendado'], ['CONCLUIDO', 'Concluído'], ['CANCELADO', 'Cancelado']] },
    { key: 'reason', label: 'Motivo', type: 'textarea' },
  ],
  DOCUMENTO: [
    { key: 'type', label: 'Tipo de documento', type: 'select', required: true, options: [['LAUDO', 'Laudo'], ['RECEITA', 'Receita'], ['ATESTADO', 'Atestado'], ['RELATORIO', 'Relatório'], ['EXAME', 'Exame'], ['ENCAMINHAMENTO', 'Encaminhamento'], ['OUTRO', 'Outro']] },
    { key: 'fileName', label: 'Arquivo', type: 'text', readOnly: true },
  ],
  OBSERVACAO: [{ key: 'content', label: 'Texto', type: 'textarea', required: true }],
};

/** Categorias que o paciente não registra. */
export const PROFESSIONAL_ONLY: ApiCategory[] = ['OBSERVACAO'];

/** Texto de um valor de detalhe, usando os rótulos das opções. */
export function detailText(f: FieldDef, value: unknown): string | null {
  if (value === undefined || value === null || value === '') return null;
  if (f.type === 'select') return f.options?.find(([v]) => v === value)?.[1] ?? String(value);
  if (f.type === 'date' && typeof value === 'string') return formatDate(value);
  if (f.type === 'params') {
    const list = value as { name: string; value: string; unit?: string; referenceRange?: string }[];
    if (!list.length) return null;
    return list.map((p) => `${p.name}: ${p.value}${p.unit ? ` ${p.unit}` : ''}${p.referenceRange ? ` (ref. ${p.referenceRange})` : ''}`).join('\n');
  }
  return String(value);
}
