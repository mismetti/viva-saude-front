import { mockConditions, mockDocuments, mockExams } from '@/data/mock-exams';
import { mockMedications, mockPrescriptions } from '@/data/mock-medications';
import { mockVaccinations } from '@/data/mock-vaccinations';
import { mockHealthUnits } from '@/data/mock-health-units';
import type {
  Exam,
  HealthCondition,
  HealthDocument,
  Medication,
  Prescription,
  TimelineEntry,
  Vaccination,
} from '@/types';
import { uid } from '@/utils/format';
import { simulate } from './api';
import { collection } from './storage';
import { appointmentStore } from './appointment-service';

export const medicationStore = collection<Medication>('medications', mockMedications);
export const vaccinationStore = collection<Vaccination>('vaccinations', mockVaccinations);
export const examStore = collection<Exam>('exams', mockExams);
export const documentStore = collection<HealthDocument>('documents', mockDocuments);
const conditionStore = collection<HealthCondition>('conditions', mockConditions);

const byPatient = <T extends { patientId: string }>(items: T[], patientId: string) =>
  items.filter((i) => i.patientId === patientId);

export type NewMedication = Pick<Medication, 'name' | 'dosage' | 'frequency' | 'startDate' | 'endDate' | 'notes'>;
export type NewVaccination = Pick<Vaccination, 'vaccine' | 'dose' | 'date' | 'unitName'>;

export const healthRecordService = {
  medications: (patientId: string) => simulate(() => byPatient(medicationStore.all(), patientId)),
  prescriptions: (patientId: string): Promise<Prescription[]> => simulate(() => byPatient(mockPrescriptions, patientId)),

  /** Registro manual: sempre marcado como informado pelo paciente, nunca como oficial. */
  addMedication: (patientId: string, data: NewMedication) =>
    simulate(() => {
      const med: Medication = {
        ...data,
        id: uid('med'),
        patientId,
        status: data.endDate && data.endDate < new Date().toISOString().slice(0, 10) ? 'finalizado' : 'em_uso',
        source: 'paciente',
        origin: 'Cadastrado por você',
      };
      medicationStore.save([med, ...medicationStore.all()]);
      return med;
    }),

  vaccinations: (patientId: string) => simulate(() => byPatient(vaccinationStore.all(), patientId)),
  addVaccination: (patientId: string, data: NewVaccination) =>
    simulate(() => {
      const vac: Vaccination = { ...data, id: uid('vac'), patientId, source: 'paciente', verification: 'nao_verificado' };
      vaccinationStore.save([vac, ...vaccinationStore.all()]);
      return vac;
    }),

  exams: (patientId: string) => simulate(() => byPatient(examStore.all(), patientId)),
  exam: (id: string) => simulate(() => examStore.all().find((e) => e.id === id) ?? null),

  documents: (patientId: string) => simulate(() => byPatient(documentStore.all(), patientId)),
  uploadDocument: (patientId: string, file: { name: string; size: number }) =>
    simulate(() => {
      if (file.size > 10 * 1024 * 1024) throw new Error('O arquivo passa de 10 MB. Envie um arquivo menor.');
      const doc: HealthDocument = {
        id: uid('doc'), patientId, name: file.name, date: new Date().toISOString().slice(0, 10),
        origin: 'Enviado por você', sizeKb: Math.max(1, Math.round(file.size / 1024)), source: 'paciente', verification: 'nao_verificado',
      };
      documentStore.save([doc, ...documentStore.all()]);
      return doc;
    }),

  conditions: (patientId: string) => simulate(() => byPatient(conditionStore.all(), patientId)),

  /** Elimina os registros feitos com consentimento do titular (LGPD art. 18, VI). */
  deleteSelfReported: (patientId: string) =>
    simulate(() => {
      const keep = <T extends { patientId: string; source: string }>(items: T[]) =>
        items.filter((i) => i.patientId !== patientId || i.source !== 'paciente');
      const counts = {
        medications: medicationStore.all().length - keep(medicationStore.all()).length,
        vaccinations: vaccinationStore.all().length - keep(vaccinationStore.all()).length,
        documents: documentStore.all().length - keep(documentStore.all()).length,
        conditions: conditionStore.all().length - keep(conditionStore.all()).length,
      };
      medicationStore.save(keep(medicationStore.all()));
      vaccinationStore.save(keep(vaccinationStore.all()));
      documentStore.save(keep(documentStore.all()));
      conditionStore.save(keep(conditionStore.all()));
      return counts;
    }),

  selfReportedCounts: (patientId: string) => {
    const n = <T extends { patientId: string; source: string }>(items: T[]) =>
      items.filter((i) => i.patientId === patientId && i.source === 'paciente').length;
    return {
      medications: n(medicationStore.all()),
      vaccinations: n(vaccinationStore.all()),
      documents: n(documentStore.all()),
      conditions: n(conditionStore.all()),
    };
  },

  /** Linha do tempo unificada, em ordem cronológica decrescente. */
  timeline: (patientId: string) =>
    simulate((): TimelineEntry[] => {
      const unitName = (id: string) => mockHealthUnits.find((u) => u.id === id)?.name ?? '';
      const entries: TimelineEntry[] = [
        ...byPatient(medicationStore.all(), patientId).map((m) => ({
          id: m.id, date: m.startDate, title: `${m.name} — ${m.source === 'paciente' ? 'início de uso' : 'prescrição'}`,
          category: 'Medicamentos' as const, origin: m.origin, source: m.source,
          verification: m.source === 'paciente' ? ('nao_verificado' as const) : ('verificado' as const),
          detail: `${m.dosage}, ${m.frequency}.`, href: '/medicamentos',
        })),
        ...byPatient(vaccinationStore.all(), patientId).map((v) => ({
          id: v.id, date: v.date, title: `${v.vaccine} — ${v.dose}`, category: 'Vacinas' as const, origin: v.unitName,
          source: v.source, verification: v.verification, detail: v.lot ? `Lote ${v.lot}.` : 'Sem lote informado.', href: '/vacinacao',
        })),
        ...byPatient(examStore.all(), patientId).map((e) => ({
          id: e.id, date: e.date, title: e.name, category: 'Exames' as const, origin: e.lab, source: e.source,
          verification: e.status === 'em_analise' ? ('aguardando' as const) : ('verificado' as const),
          detail: e.status === 'em_analise' ? 'Coleta realizada. O resultado ainda não foi liberado.' : 'Resultado liberado pelo laboratório.',
          href: `/exames/${e.id}`,
        })),
        ...byPatient(appointmentStore.all(), patientId)
          .filter((a) => a.kind === 'consulta' && a.status === 'concluida')
          .map((a) => ({
            id: a.id, date: a.date.slice(0, 10), title: a.title, category: 'Atendimentos' as const,
            origin: [unitName(a.unitId), a.detail].filter(Boolean).join(' · '), source: 'profissional' as const,
            verification: 'verificado' as const, detail: `${a.modality ?? 'Presencial'}.`, href: '/atendimentos',
          })),
        ...byPatient(conditionStore.all(), patientId).map((c) => ({
          id: c.id, date: c.since, title: c.name, category: 'Condições de saúde' as const, origin: c.origin, source: c.source,
          verification: c.verification, detail: c.source === 'paciente' ? 'Condição autodeclarada. Não aparece em registros oficiais.' : 'Condição registrada pela equipe de saúde.',
        })),
        ...byPatient(documentStore.all(), patientId).map((d) => ({
          id: d.id, date: d.date, title: d.name, category: 'Documentos' as const, origin: d.origin, source: d.source,
          verification: d.verification, detail: `PDF · ${d.sizeKb} KB.`,
        })),
      ];
      return entries.sort((a, b) => b.date.localeCompare(a.date));
    }),
};

