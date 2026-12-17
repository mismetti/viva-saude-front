/**
 * Entidades do VIVA+ Saúde.
 * Os tipos espelham o modelo relacional previsto para o backend: cada entidade
 * tem um `id` próprio e referencia outras por `...Id`.
 */

/** Perfis no frontend. A API usa PACIENTE, PROFISSIONAL_SAUDE, GESTOR e ADMIN (veja auth-service). */
export type Role = 'paciente' | 'profissional' | 'gestor' | 'admin';

export interface User {
  /** Id real do usuário na API (UUID). */
  id: string;
  /**
   * Chave usada pelos módulos que ainda são simulados (histórico, medicamentos etc.).
   * Para os usuários de demonstração do backend, aponta para o perfil fictício
   * correspondente (ex.: Marina → 'u-pac-1'); para os demais, é o próprio id.
   */
  mockId: string;
  /** Permissões vindas da API (derivadas do perfil no servidor). */
  permissions: string[];
  name: string;
  firstName: string;
  role: Role;
  roleLabel: string;
  email: string;
  /** Unidade de referência (paciente) ou de lotação (profissional). */
  unitId?: string;
  birthDate?: string;
  cns?: string;
  municipality?: string;
  bloodType?: string;
  allergies?: string[];
}

/** Pessoa atendida que aparece na agenda do profissional. */
export interface Patient {
  id: string;
  name: string;
  birthDate: string;
  municipality: string;
}

/** Origem de um registro de saúde. Nunca apresentar 'paciente' como oficial. */
export type RecordSource = 'oficial' | 'profissional' | 'paciente';
export type Verification = 'verificado' | 'nao_verificado' | 'aguardando';

export type MedicationStatus = 'em_uso' | 'finalizado' | 'interrompido';
export interface Medication {
  id: string;
  patientId: string;
  name: string;
  dosage: string;
  frequency: string;
  startDate: string;
  endDate?: string;
  status: MedicationStatus;
  source: RecordSource;
  origin: string;
  notes?: string;
}

export interface Prescription {
  id: string;
  patientId: string;
  title: string;
  prescriber: string;
  unitId: string;
  date: string;
}

export interface Vaccination {
  id: string;
  patientId: string;
  vaccine: string;
  dose: string;
  date: string;
  unitName: string;
  lot?: string;
  source: RecordSource;
  verification: Verification;
}

export interface VaccineScheme {
  vaccine: string;
  expectedDoses: number;
  description: string;
}

export type ExamStatus = 'disponivel' | 'em_analise' | 'laudo';
export interface ExamParameter {
  name: string;
  value: string;
  unit: string;
  reference: string;
}
export interface Exam {
  id: string;
  patientId: string;
  name: string;
  date: string;
  lab: string;
  status: ExamStatus;
  source: RecordSource;
  parameters: ExamParameter[];
  documentName?: string;
}

export type UnitType = 'UBS' | 'CAPS' | 'CAPS AD' | 'CAPS IJ' | 'UPA' | 'Hospital';
export interface HealthUnit {
  id: string;
  name: string;
  type: UnitType;
  municipality: string;
  address: string;
  phone: string;
  hours: string;
  services: string[];
  /** Posição no mapa ilustrativo, em % (0–100). */
  map: { x: number; y: number };
}

export type AppointmentKind = 'consulta' | 'solicitacao' | 'encaminhamento';
export type AppointmentStatus =
  | 'pendente'
  | 'em_analise'
  | 'aceita'
  | 'agendada'
  | 'concluida'
  | 'cancelada'
  | 'faltou';
export type Modality = 'Presencial' | 'Teleconsulta';
export interface Appointment {
  id: string;
  patientId: string;
  professionalId?: string;
  kind: AppointmentKind;
  service: string;
  title: string;
  unitId: string;
  /** ISO date-time. Para solicitações, é a data do pedido. */
  date: string;
  status: AppointmentStatus;
  modality?: Modality;
  detail?: string;
  contactPreference?: 'Telefone' | 'WhatsApp' | 'E-mail';
  /** Dias entre a solicitação e o atendimento (para estatísticas). */
  waitDays?: number;
}

export interface HealthCondition {
  id: string;
  patientId: string;
  name: string;
  since: string;
  origin: string;
  source: RecordSource;
  verification: Verification;
}

export interface HealthDocument {
  id: string;
  patientId: string;
  name: string;
  date: string;
  origin: string;
  sizeKb: number;
  source: RecordSource;
  verification: Verification;
}

export type RecordCategory =
  | 'Medicamentos'
  | 'Vacinas'
  | 'Exames'
  | 'Atendimentos'
  | 'Condições de saúde'
  | 'Documentos';

/** Item da linha do tempo — derivado das demais entidades pela camada de serviço. */
export interface TimelineEntry {
  id: string;
  date: string;
  title: string;
  category: RecordCategory;
  origin: string;
  source: RecordSource;
  verification: Verification;
  detail: string;
  href?: string;
}

export type ContentCategory =
  | 'Ansiedade'
  | 'Depressão'
  | 'Transtorno bipolar'
  | 'Crises de pânico'
  | 'Prevenção ao suicídio'
  | 'Saúde mental na adolescência'
  | 'Álcool e outras drogas'
  | 'Como acessar o SUS';
export interface MentalHealthContent {
  slug: string;
  category: ContentCategory;
  title: string;
  description: string;
  readMinutes: number;
  source: string;
  updatedAt: string;
  sections: { heading: string; body: string }[];
}

export interface AppNotification {
  id: string;
  userId: string;
  text: string;
  href: string;
  createdAt: string;
  read: boolean;
}

export type ConsentKey = 'lembretes_whatsapp' | 'lembretes_email' | 'conteudo_personalizado';
export interface Consent {
  key: ConsentKey;
  label: string;
  description: string;
  granted: boolean;
  updatedAt?: string;
}

export interface AccessLogEntry {
  id: string;
  patientId: string;
  when: string;
  who: string;
  unit: string;
  reason: string;
}

export type PrivacyRequestType = 'copia' | 'correcao' | 'compartilhamento' | 'anonimizacao' | 'eliminacao' | 'acesso_nao_reconhecido';
export interface PrivacyRequest {
  id: string;
  patientId: string;
  type: PrivacyRequestType;
  protocol: string;
  createdAt: string;
  status: 'registrado' | 'em_analise' | 'concluido';
}

/* ---------- Área do profissional ---------- */

export type Outcome = 'Realizado' | 'Paciente faltou' | 'Remarcado';
export type Evolution = 'Melhora' | 'Estável' | 'Piora' | 'Não se aplica';
export type Adherence = 'Boa' | 'Parcial' | 'Baixa';
export type Referral = 'Nenhum' | 'Psiquiatria' | 'CAPS AD' | 'Atenção básica' | 'Urgência';
export type AttendanceType = 'Primeira consulta' | 'Retorno' | 'Acolhimento' | 'Grupo';
export type Duration = '30 min' | '50 min' | '60 min ou mais';

/** Avaliação feita pelo profissional. Contém dados pessoais: fica no prontuário. */
export interface ConsultationEvaluation {
  id: string;
  appointmentId: string;
  professionalId: string;
  outcome: Outcome;
  type: AttendanceType;
  modality: Modality;
  duration: Duration;
  evolution?: Evolution;
  adherence?: Adherence;
  referral?: Referral;
  clinicalNotes: string;
  createdAt: string;
}

export type AgeBand = '0 a 11' | '12 a 17' | '18 a 29' | '30 a 39' | '40 a 59' | '60 ou mais';
export type ServiceCategory = 'Saúde mental' | 'Atenção básica' | 'Especialidades';

/**
 * Registro anonimizado (LGPD art. 12): sem nome, CPF, Cartão SUS, nascimento,
 * endereço ou anotações clínicas. Idade vira faixa e data vira mês.
 */
export interface AnonymizedRecord {
  anonId: string;
  ageBand: AgeBand;
  municipality: string;
  unitType: UnitType;
  service: string;
  category: ServiceCategory;
  /** AAAA-MM */
  month: string;
  outcome: Outcome;
  type: AttendanceType;
  modality: Modality;
  evolution?: Evolution;
  referral?: Referral;
  waitDays: number;
}

/** Contagem agregada de solicitações (não contém dados individuais). */
export interface RequestAggregate {
  month: string;
  municipality: string;
  category: ServiceCategory;
  service: string;
  requests: number;
  completed: number;
}
