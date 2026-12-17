import { mockEvaluations } from '@/data/mock-appointments';
import { mockPatients } from '@/data/mock-users';
import { mockHealthUnits } from '@/data/mock-health-units';
import type { AnonymizedRecord, Appointment, ConsultationEvaluation, Patient } from '@/types';
import { anonymizeEvaluation } from '@/utils/anonymize';
import { uid } from '@/utils/format';
import { ServiceError, simulate } from './api';
import { collection } from './storage';
import { appointmentStore } from './appointment-service';
import { privacyService } from './privacy-service';
import { ApiError, http } from './http';

/** Paciente que autorizou o atendimento (GET /patients). */
export interface AuthorizedPatient {
  patientId: string;
  fullName: string;
  reason: string;
  grantedAt: string;
  expiresAt?: string;
}
/** Resumo de identificação (GET /patients/{id}/summary), sem CPF e sem dados de saúde. */
export interface PatientSummary {
  id: string;
  fullName: string;
  birthDate?: string;
  age?: number;
  phone?: string;
}
/** Situação real na API do paciente de uma consulta da agenda (ainda simulada). */
export type CareAccessCheck =
  | { status: 'autorizado'; summary: PatientSummary }
  | { status: 'sem_autorizacao' }
  | { status: 'indisponivel'; message: string };

const normalizeName = (n: string) => n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();

const evaluationStore = collection<ConsultationEvaluation>('evaluations', mockEvaluations);
/** Registros anonimizados gerados nesta demonstração (ficam no navegador; as estatísticas vêm da API). */
export const anonymizedStore = collection<AnonymizedRecord>('anonymized_records', []);

export type AgendaStatus = 'avaliacao_pendente' | 'avaliada' | 'agendada' | 'faltou';
export interface AgendaItem {
  appointment: Appointment;
  patient: Patient;
  status: AgendaStatus;
}

const patientOf = (id: string) => mockPatients.find((p) => p.id === id)!;

function agendaStatus(a: Appointment, evaluated: boolean): AgendaStatus {
  if (a.status === 'agendada' && new Date(a.date) > new Date()) return 'agendada';
  if (evaluated) return a.status === 'faltou' ? 'faltou' : 'avaliada';
  return 'avaliacao_pendente';
}

export type EvaluationInput = Omit<ConsultationEvaluation, 'id' | 'appointmentId' | 'professionalId' | 'createdAt'>;

/** REAL: pacientes com autorização de atendimento ativa para o profissional logado. */
const authorizedPatients = () => http.get<AuthorizedPatient[]>('/patients');

/**
 * REAL: confere na API se o paciente (pelo nome, já que a agenda ainda é fictícia) autorizou
 * o atendimento e, se sim, lê o resumo de identificação. A leitura fica na auditoria do
 * servidor e aparece para o paciente em "Quem acessou seus dados".
 */
async function checkCareAccess(patientName: string): Promise<CareAccessCheck> {
  try {
    const list = await authorizedPatients();
    const match = list.find((p) => normalizeName(p.fullName) === normalizeName(patientName));
    if (!match) return { status: 'sem_autorizacao' };
    const summary = await http.get<PatientSummary>(`/patients/${match.patientId}/summary`);
    return { status: 'autorizado', summary };
  } catch (e) {
    if (e instanceof ApiError && e.status === 403) return { status: 'sem_autorizacao' };
    return { status: 'indisponivel', message: e instanceof Error ? e.message : 'API indisponível.' };
  }
}

export const professionalService = {
  authorizedPatients,
  checkCareAccess,

  /** Apenas pacientes sob os cuidados do profissional (LGPD art. 11, II, f — necessidade). */
  agenda: (professionalId: string) =>
    simulate((): AgendaItem[] => {
      const evaluated = new Set(evaluationStore.all().map((e) => e.appointmentId));
      return appointmentStore
        .all()
        .filter((a) => a.professionalId === professionalId && a.kind === 'consulta' && a.status !== 'cancelada')
        .map((a) => ({ appointment: a, patient: patientOf(a.patientId), status: agendaStatus(a, evaluated.has(a.id)) }))
        .sort((x, y) => x.appointment.date.localeCompare(y.appointment.date));
    }),

  async appointmentForEvaluation(professionalId: string, professionalLabel: string, appointmentId: string) {
    const local = await simulate(() => {
      const a = appointmentStore.all().find((x) => x.id === appointmentId && x.professionalId === professionalId);
      if (!a) throw new ServiceError('Consulta não encontrada na sua agenda.');
      const patient = patientOf(a.patientId);
      const unit = mockHealthUnits.find((u) => u.id === a.unitId)!;
      const existing = evaluationStore.all().find((e) => e.appointmentId === a.id) ?? null;
      privacyService.logAccess({ patientId: patient.id, who: professionalLabel, unit: unit.name, reason: 'Avaliação de consulta' });
      return { appointment: a, patient, unit, existing };
    });
    return { ...local, careAccess: await checkCareAccess(local.patient.name) };
  },

  /**
   * Salva a avaliação no prontuário e envia às estatísticas apenas o registro anonimizado.
   * As anotações clínicas nunca saem do prontuário.
   */
  saveEvaluation: (professionalId: string, appointmentId: string, input: EvaluationInput) =>
    simulate(() => {
      const a = appointmentStore.all().find((x) => x.id === appointmentId && x.professionalId === professionalId);
      if (!a) throw new ServiceError('Consulta não encontrada na sua agenda.');
      if (new Date(a.date) > new Date()) throw new ServiceError('Só é possível avaliar consultas que já aconteceram.');
      const evaluation: ConsultationEvaluation = {
        ...input,
        id: uid('ev'),
        appointmentId,
        professionalId,
        createdAt: new Date().toISOString(),
      };
      evaluationStore.save([evaluation, ...evaluationStore.all().filter((e) => e.appointmentId !== appointmentId)]);
      appointmentStore.save(
        appointmentStore.all().map((x) =>
          x.id === appointmentId ? { ...x, status: input.outcome === 'Paciente faltou' ? 'faltou' : 'concluida' } : x,
        ),
      );
      const unit = mockHealthUnits.find((u) => u.id === a.unitId)!;
      const record = anonymizeEvaluation(evaluation, a, patientOf(a.patientId), unit);
      anonymizedStore.save([record, ...anonymizedStore.all()]);
      return { evaluation, record };
    }),
};
