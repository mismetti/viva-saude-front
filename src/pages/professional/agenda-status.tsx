import { Badge, type BadgeTone } from '@/components/ui/badge';
import type { AgendaStatus } from '@/services/professional-service';

export const AGENDA_STATUS: Record<AgendaStatus, { label: string; tone: BadgeTone }> = {
  avaliacao_pendente: { label: 'Avaliação pendente', tone: 'highlight' },
  avaliada: { label: 'Avaliada', tone: 'brand' },
  agendada: { label: 'Agendada', tone: 'info' },
  faltou: { label: 'Faltou · avaliada', tone: 'neutral' },
};

export function AgendaStatusBadge({ status }: { status: AgendaStatus }) {
  return <Badge tone={AGENDA_STATUS[status].tone}>{AGENDA_STATUS[status].label}</Badge>;
}
