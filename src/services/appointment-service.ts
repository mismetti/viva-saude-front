import { mockAppointments } from '@/data/mock-appointments';
import { mockHealthUnits } from '@/data/mock-health-units';
import type { Appointment } from '@/types';
import { uid } from '@/utils/format';
import { simulate } from './api';
import { collection } from './storage';

export const appointmentStore = collection<Appointment>('appointments', mockAppointments);

export interface AppointmentRequestInput {
  municipality: string;
  service: string;
  unitId: string;
  description?: string;
  contactPreference: 'Telefone' | 'WhatsApp' | 'E-mail';
}

export const appointmentService = {
  forPatient: (patientId: string) =>
    simulate(() => appointmentStore.all().filter((a) => a.patientId === patientId)),

  /** Solicitação demonstrativa — não representa agendamento oficial do SUS. */
  request: (patientId: string, input: AppointmentRequestInput) =>
    simulate(() => {
      const unit = mockHealthUnits.find((u) => u.id === input.unitId);
      const ap: Appointment = {
        id: uid('ap'),
        patientId,
        kind: 'solicitacao',
        service: input.service,
        title: `${input.service} — nova solicitação`,
        unitId: input.unitId || mockHealthUnits[0]!.id,
        date: new Date().toISOString(),
        status: 'pendente',
        detail: unit ? `Unidade preferencial: ${unit.name}` : 'Sem unidade preferencial',
        contactPreference: input.contactPreference,
      };
      appointmentStore.save([ap, ...appointmentStore.all()]);
      return ap;
    }),

  cancel: (id: string) =>
    simulate(() => {
      appointmentStore.save(appointmentStore.all().map((a) => (a.id === id ? { ...a, status: 'cancelada' as const } : a)));
    }),
};
