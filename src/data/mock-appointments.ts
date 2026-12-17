import type { AccessLogEntry, Appointment, AppNotification, Consent, ConsultationEvaluation } from '@/types';

/**
 * Consultas, solicitações e encaminhamentos (todos fictícios).
 * Os da paciente Marina aparecem no app dela; os da Dra. Ana, na agenda profissional.
 */
export const mockAppointments: Appointment[] = [
  // Marina — próxima consulta
  { id: 'ap-1', patientId: 'u-pac-1', professionalId: 'u-pro-1', kind: 'consulta', service: 'Psicologia', title: 'Psicologia — retorno', unitId: 'unit-caps-esperanca', date: '2026-12-18T14:30:00', status: 'agendada', modality: 'Teleconsulta', detail: 'Psicóloga Ana Ribeiro', waitDays: 8 },
  // Marina — solicitações
  { id: 'ap-2', patientId: 'u-pac-1', kind: 'solicitacao', service: 'Psiquiatria', title: 'Psiquiatria — primeira consulta', unitId: 'unit-caps-esperanca', date: '2026-12-11T09:00:00', status: 'aceita', detail: 'Aguardando definição de data', contactPreference: 'WhatsApp' },
  { id: 'ap-3', patientId: 'u-pac-1', kind: 'solicitacao', service: 'Clínico geral', title: 'Clínico geral — check-up', unitId: 'unit-ubs-vila-nova', date: '2026-12-09T10:00:00', status: 'em_analise', contactPreference: 'Telefone' },
  { id: 'ap-4', patientId: 'u-pac-1', kind: 'solicitacao', service: 'Odontologia', title: 'Odontologia — avaliação', unitId: 'unit-ubs-boa-vista', date: '2026-12-05T10:00:00', status: 'pendente', contactPreference: 'Telefone' },
  // Marina — encaminhamentos
  { id: 'ap-5', patientId: 'u-pac-1', kind: 'encaminhamento', service: 'Saúde mental', title: 'Encaminhamento para CAPS II', unitId: 'unit-caps-esperanca', date: '2026-12-02T08:00:00', status: 'concluida', detail: 'De UBS Vila Nova · acolhimento realizado em 10/12/2026' },
  { id: 'ap-6', patientId: 'u-pac-1', kind: 'encaminhamento', service: 'Endocrinologia', title: 'Encaminhamento para Endocrinologia', unitId: 'unit-hosp-sao-lucas', date: '2026-10-22T08:00:00', status: 'pendente', detail: 'De UBS Vila Nova · aguardando regulação' },
  // Marina — histórico
  { id: 'ap-7', patientId: 'u-pac-1', professionalId: 'u-pro-1', kind: 'consulta', service: 'Acolhimento', title: 'Acolhimento em saúde mental', unitId: 'unit-caps-esperanca', date: '2026-12-10T10:00:00', status: 'concluida', modality: 'Presencial', detail: 'Psicóloga Ana Ribeiro', waitDays: 8 },
  { id: 'ap-8', patientId: 'u-pac-1', kind: 'consulta', service: 'Clínico geral', title: 'Clínico geral', unitId: 'unit-ubs-vila-nova', date: '2026-09-15T08:30:00', status: 'concluida', modality: 'Presencial', detail: 'Dr. Paulo Mendes', waitDays: 12 },
  { id: 'ap-9', patientId: 'u-pac-1', kind: 'consulta', service: 'Nutrição', title: 'Nutrição', unitId: 'unit-ubs-vila-nova', date: '2026-08-12T09:00:00', status: 'cancelada', modality: 'Presencial', detail: 'Cancelada por você' },

  // Dra. Ana — agenda de hoje (16/12)
  { id: 'pa-1', patientId: 'p-2', professionalId: 'u-pro-1', kind: 'consulta', service: 'Acolhimento', title: 'Acolhimento', unitId: 'unit-caps-esperanca', date: '2026-12-16T08:00:00', status: 'concluida', modality: 'Presencial', waitDays: 3 },
  { id: 'pa-2', patientId: 'p-3', professionalId: 'u-pro-1', kind: 'consulta', service: 'Psicologia', title: 'Psicologia — retorno', unitId: 'unit-caps-esperanca', date: '2026-12-16T09:00:00', status: 'concluida', modality: 'Presencial', waitDays: 14 },
  { id: 'pa-3', patientId: 'p-4', professionalId: 'u-pro-1', kind: 'consulta', service: 'Grupo terapêutico', title: 'Grupo terapêutico', unitId: 'unit-caps-esperanca', date: '2026-12-16T10:00:00', status: 'concluida', modality: 'Presencial', waitDays: 6 },
  { id: 'pa-4', patientId: 'p-5', professionalId: 'u-pro-1', kind: 'consulta', service: 'Psicologia', title: 'Psicologia — primeira consulta', unitId: 'unit-caps-esperanca', date: '2026-12-16T11:00:00', status: 'faltou', modality: 'Teleconsulta', waitDays: 21 },
  { id: 'pa-5', patientId: 'p-6', professionalId: 'u-pro-1', kind: 'consulta', service: 'Psicologia', title: 'Psicologia — retorno', unitId: 'unit-caps-esperanca', date: '2026-12-16T13:30:00', status: 'concluida', modality: 'Presencial', waitDays: 9 },
  { id: 'pa-6', patientId: 'p-7', professionalId: 'u-pro-1', kind: 'consulta', service: 'Acolhimento', title: 'Acolhimento', unitId: 'unit-caps-esperanca', date: '2026-12-16T15:30:00', status: 'concluida', modality: 'Presencial', waitDays: 2 },
  // Dra. Ana — próximos dias
  { id: 'pa-7', patientId: 'p-8', professionalId: 'u-pro-1', kind: 'consulta', service: 'Psicologia', title: 'Psicologia — retorno', unitId: 'unit-caps-esperanca', date: '2026-12-18T16:30:00', status: 'agendada', modality: 'Presencial', waitDays: 7 },
];

/** Avaliações já feitas pela Dra. Ana (as demais consultas de hoje estão pendentes). */
export const mockEvaluations: ConsultationEvaluation[] = [
  { id: 'ev-1', appointmentId: 'pa-1', professionalId: 'u-pro-1', outcome: 'Realizado', type: 'Acolhimento', modality: 'Presencial', duration: '50 min', evolution: 'Não se aplica', adherence: 'Boa', referral: 'Nenhum', clinicalNotes: '', createdAt: '2026-12-16T08:55:00' },
  { id: 'ev-2', appointmentId: 'pa-3', professionalId: 'u-pro-1', outcome: 'Realizado', type: 'Grupo', modality: 'Presencial', duration: '60 min ou mais', evolution: 'Melhora', adherence: 'Boa', referral: 'Nenhum', clinicalNotes: '', createdAt: '2026-12-16T11:10:00' },
  { id: 'ev-3', appointmentId: 'pa-4', professionalId: 'u-pro-1', outcome: 'Paciente faltou', type: 'Primeira consulta', modality: 'Teleconsulta', duration: '30 min', clinicalNotes: '', createdAt: '2026-12-16T11:20:00' },
  { id: 'ev-4', appointmentId: 'ap-7', professionalId: 'u-pro-1', outcome: 'Realizado', type: 'Acolhimento', modality: 'Presencial', duration: '50 min', evolution: 'Não se aplica', adherence: 'Boa', referral: 'Nenhum', clinicalNotes: '', createdAt: '2026-12-10T11:00:00' },
];

export const mockNotifications: AppNotification[] = [
  { id: 'n-1', userId: 'u-pac-1', text: 'Sua solicitação de psiquiatria foi aceita.', href: '/atendimentos', createdAt: '2026-12-16T17:40:00', read: false },
  { id: 'n-2', userId: 'u-pac-1', text: 'Resultado de hemograma disponível.', href: '/exames/ex-1', createdAt: '2026-12-15T10:00:00', read: false },
  { id: 'n-3', userId: 'u-pac-1', text: 'Campanha de vacinação contra a gripe na sua UBS.', href: '/vacinacao', createdAt: '2026-12-13T09:00:00', read: false },
  { id: 'n-4', userId: 'u-pro-1', text: 'Há consultas de hoje aguardando avaliação.', href: '/profissional/agenda', createdAt: '2026-12-16T18:00:00', read: false },
  { id: 'n-5', userId: 'u-pro-1', text: 'Novo encaminhamento recebido da UBS Vila Nova.', href: '/profissional/agenda', createdAt: '2026-12-16T15:00:00', read: false },
  { id: 'n-6', userId: 'u-pro-1', text: 'Relatório de novembro disponível nas estatísticas.', href: '/estatisticas', createdAt: '2026-12-15T08:00:00', read: true },
  { id: 'n-7', userId: 'u-ges-1', text: 'Novas avaliações anonimizadas foram incorporadas.', href: '/estatisticas', createdAt: '2026-12-16T18:00:00', read: false },
];

export const mockConsents: Consent[] = [
  { key: 'lembretes_whatsapp', label: 'Lembretes por WhatsApp', description: 'Avisos de consultas e resultados', granted: true, updatedAt: '2026-09-02T10:00:00' },
  { key: 'lembretes_email', label: 'Lembretes por e-mail', description: 'Avisos de consultas e resultados', granted: false },
  { key: 'conteudo_personalizado', label: 'Sugestões de conteúdos de saúde mental', description: 'Com base nos temas que você leu', granted: false },
];

export const mockAccessLog: AccessLogEntry[] = [
  { id: 'al-1', patientId: 'u-pac-1', when: '2026-12-16T09:12:00', who: 'Dra. Ana Ribeiro · Psicóloga', unit: 'CAPS II Jardim Esperança', reason: 'Preparação de consulta agendada' },
  { id: 'al-2', patientId: 'u-pac-1', when: '2026-12-14T09:10:00', who: 'Laboratório Municipal Central', unit: 'Laboratório', reason: 'Lançamento de resultado' },
  { id: 'al-3', patientId: 'u-pac-1', when: '2026-12-10T10:02:00', who: 'Dra. Ana Ribeiro · Psicóloga', unit: 'CAPS II Jardim Esperança', reason: 'Acolhimento' },
  { id: 'al-4', patientId: 'u-pac-1', when: '2026-09-15T08:35:00', who: 'Dr. Paulo Mendes · Médico', unit: 'UBS Vila Nova', reason: 'Consulta' },
];
