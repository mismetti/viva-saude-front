import { APP_CONFIG } from '@/config/app';
import { http } from './http';

export interface EmergencyContact {
  code: string;
  name: string;
  phone: string;
  description: string;
  available24h: boolean;
  highlighted: boolean;
}
export interface CrisisGuidance {
  immediateSteps: string[];
  whereToSeekCare: { service: string; whenToUse: string }[];
  disclaimer: string;
}

const { samu, cvv } = APP_CONFIG.emergency;

/** Cópia local, usada se a API não responder: esta página nunca pode ficar vazia. */
const FALLBACK = {
  contacts: [
    { code: 'SAMU', name: 'SAMU', phone: samu, description: 'Urgências e emergências', available24h: true, highlighted: true },
    { code: 'CVV', name: 'CVV', phone: cvv, description: 'Apoio emocional e prevenção do suicídio', available24h: true, highlighted: true },
    { code: 'PM', name: 'Polícia Militar', phone: '190', description: '', available24h: true, highlighted: false },
    { code: 'BOMBEIROS', name: 'Corpo de Bombeiros', phone: '193', description: '', available24h: true, highlighted: false },
    { code: 'LIGUE180', name: 'Central de Atendimento à Mulher', phone: '180', description: '', available24h: true, highlighted: false },
    { code: 'DISQUE100', name: 'Disque Direitos Humanos', phone: '100', description: '', available24h: true, highlighted: false },
  ] as EmergencyContact[],
  guidance: {
    immediateSteps: [
      'Se puder, fique perto de alguém de confiança ou chame essa pessoa.',
      'Afaste-se de lugares ou objetos que possam colocar você em risco.',
      'Respire devagar. Você pode pedir ajuda mesmo sem saber explicar o que sente.',
      `Ligue ${cvv} para conversar ou ${samu} se houver perigo imediato.`,
    ],
    whereToSeekCare: [
      { service: 'UPA ou pronto-socorro', whenToUse: 'Situações urgentes, a qualquer hora.' },
      { service: 'CAPS', whenToUse: 'Acolhimento em saúde mental, muitas vezes sem agendamento.' },
      { service: 'UBS', whenToUse: 'Acompanhamento contínuo com a equipe de saúde.' },
    ],
    disclaimer: `O ${APP_CONFIG.name} é um apoio informativo e não substitui atendimento profissional. A plataforma não faz diagnósticos nem avaliações de risco.`,
  } as CrisisGuidance,
};

/** Ajuda em crises: GET /crisis/contacts e /crisis/guidance (públicos). */
export const crisisService = {
  async load(): Promise<{ contacts: EmergencyContact[]; guidance: CrisisGuidance; fromApi: boolean }> {
    try {
      const [contacts, guidance] = await Promise.all([
        http.get<EmergencyContact[]>('/crisis/contacts', undefined, false),
        http.get<CrisisGuidance>('/crisis/guidance', undefined, false),
      ]);
      return { contacts, guidance, fromApi: true };
    } catch {
      return { ...FALLBACK, fromApi: false };
    }
  },
  fallback: { ...FALLBACK, fromApi: false },
};
