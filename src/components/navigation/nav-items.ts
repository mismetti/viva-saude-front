import {
  CalendarCheck,
  CalendarDays,
  ChartColumn,
  ClipboardCheck,
  FileHeart,
  FlaskConical,
  HeartHandshake,
  IdCard,
  LayoutDashboard,
  LifeBuoy,
  LockKeyhole,
  MapPin,
  Pill,
  Syringe,
  UsersRound,
  type LucideIcon,
} from 'lucide-react';
import type { Role } from '@/types';

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
  badgeKey?: 'pendingEvaluations';
}
export interface NavSection {
  title?: string;
  items: NavItem[];
}

/**
 * Menus por perfil. Estatísticas NÃO aparece para o paciente:
 * é exclusiva da área profissional e da gestão.
 */
export const NAV_BY_ROLE: Record<Role, NavSection[]> = {
  paciente: [
    {
      items: [
        { to: '/', label: 'Visão geral', icon: LayoutDashboard, end: true },
        { to: '/historico', label: 'Meu histórico de saúde', icon: FileHeart },
        { to: '/meu-cadastro', label: 'Meu cadastro', icon: IdCard },
        { to: '/medicamentos', label: 'Medicamentos', icon: Pill },
        { to: '/vacinacao', label: 'Vacinação', icon: Syringe },
        { to: '/exames', label: 'Exames', icon: FlaskConical },
        { to: '/atendimentos', label: 'Atendimentos', icon: CalendarDays },
        { to: '/rede-sus', label: 'Rede SUS', icon: MapPin },
        { to: '/saude-mental', label: 'Saúde mental', icon: HeartHandshake },
        { to: '/ajuda', label: 'Ajuda em crises', icon: LifeBuoy },
        { to: '/privacidade', label: 'Privacidade e dados', icon: LockKeyhole },
      ],
    },
  ],
  profissional: [
    {
      title: 'Área do profissional',
      items: [
        { to: '/profissional/agenda', label: 'Agenda', icon: CalendarCheck },
        { to: '/profissional/pacientes', label: 'Pacientes', icon: UsersRound },
        { to: '/profissional/avaliacoes', label: 'Avaliar consultas', icon: ClipboardCheck, badgeKey: 'pendingEvaluations' },
        { to: '/estatisticas', label: 'Estatísticas', icon: ChartColumn },
      ],
    },
    {
      title: 'Apoio',
      items: [
        { to: '/rede-sus', label: 'Rede SUS', icon: MapPin },
        { to: '/ajuda', label: 'Ajuda em crises', icon: LifeBuoy },
      ],
    },
  ],
  gestor: [
    {
      title: 'Gestão da rede',
      items: [
        { to: '/estatisticas', label: 'Estatísticas', icon: ChartColumn },
        { to: '/gestao/pacientes', label: 'Pacientes', icon: UsersRound },
        { to: '/rede-sus', label: 'Rede SUS', icon: MapPin },
      ],
    },
  ],
  admin: [
    {
      title: 'Administração',
      items: [
        // Administração vê só estatísticas agregadas: nenhuma lista de pacientes.
        { to: '/estatisticas', label: 'Indicadores', icon: ChartColumn },
        { to: '/rede-sus', label: 'Rede SUS', icon: MapPin },
        { to: '/ajuda', label: 'Ajuda em crises', icon: LifeBuoy },
      ],
    },
  ],
};
