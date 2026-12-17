import { useMemo, useState } from 'react';
import { AppointmentRequestForm } from '@/components/forms/AppointmentRequestForm';
import { APPOINTMENT_STATUS, Badge, StatusBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/dialog';
import { EmptyState, ErrorState, LoadingBlock, Notice } from '@/components/ui/feedback';
import { PageHeader } from '@/components/ui/page';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useUser } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { useAsync } from '@/hooks/useAsync';
import { appointmentService } from '@/services/appointment-service';
import { networkService } from '@/services/network-service';
import type { Appointment, AppointmentStatus } from '@/types';
import { formatDate, formatDateShort, formatTime } from '@/utils/format';

type TabKey = 'proximas' | 'solicitacoes' | 'encaminhamentos' | 'historico';
const TAB_LABEL: Record<TabKey, string> = { proximas: 'Próximas consultas', solicitacoes: 'Solicitações', encaminhamentos: 'Encaminhamentos', historico: 'Histórico' };
const LEGEND: AppointmentStatus[] = ['pendente', 'em_analise', 'aceita', 'agendada', 'concluida', 'cancelada'];

export function AppointmentsPage() {
  const user = useUser();
  const toast = useToast();
  const [tab, setTab] = useState<TabKey>('proximas');
  const [toCancel, setToCancel] = useState<Appointment | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const { data, loading, error, retry, reload } = useAsync(() => appointmentService.forPatient(user.mockId), [user.mockId]);

  const groups = useMemo(() => {
    const all = data ?? [];
    const now = new Date();
    const desc = (a: Appointment, b: Appointment) => b.date.localeCompare(a.date);
    return {
      proximas: all.filter((a) => a.kind === 'consulta' && a.status === 'agendada' && new Date(a.date) > now).sort((a, b) => a.date.localeCompare(b.date)),
      solicitacoes: all.filter((a) => a.kind === 'solicitacao').sort(desc),
      encaminhamentos: all.filter((a) => a.kind === 'encaminhamento').sort(desc),
      historico: all.filter((a) => a.kind === 'consulta' && (a.status !== 'agendada' || new Date(a.date) <= now)).sort(desc),
    } satisfies Record<TabKey, Appointment[]>;
  }, [data]);

  const doCancel = async () => {
    if (!toCancel) return;
    setCancelling(true);
    try {
      await appointmentService.cancel(toCancel.id);
      await reload();
      toast.success('Solicitação cancelada.');
    } catch {
      toast.error('Não foi possível cancelar.', 'Tente novamente.');
    } finally {
      setCancelling(false);
      setToCancel(null);
    }
  };

  const renderItem = (a: Appointment) => {
    const [d, m] = formatDateShort(a.date).split(' ');
    const when =
      a.kind === 'consulta'
        ? `${formatDate(a.date)} às ${formatTime(a.date)}${a.modality ? ` · ${a.modality}` : ''}`
        : `Solicitado em ${formatDate(a.date)}`;
    const cancellable = a.kind === 'solicitacao' && (a.status === 'pendente' || a.status === 'em_analise');
    return (
      <li key={a.id} className="flex flex-wrap items-center gap-4 rounded-xl border border-line bg-surface p-4 sm:p-5">
        <time dateTime={a.date} className="flex size-16 shrink-0 flex-col items-center justify-center rounded-lg bg-canvas">
          <strong className="font-display text-[22px] leading-none">{d}</strong>
          <span className="text-[13px] text-muted">{m}</span>
        </time>
        <div className="flex min-w-0 flex-[1_1_240px] flex-col gap-1">
          <strong className="text-base">{a.title}</strong>
          <span className="text-sm text-muted">Unidade responsável: {networkService.unitName(a.unitId)}</span>
          <span className="text-sm text-muted">{when}</span>
          {a.detail && <span className="text-sm text-muted">{a.detail}</span>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={a.status} />
          {cancellable && (
            <Button variant="ghost" size="sm" onClick={() => setToCancel(a)}>
              Cancelar
            </Button>
          )}
        </div>
      </li>
    );
  };

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Início', to: '/' }, { label: 'Atendimentos' }]}
        title="Atendimentos"
        description="Acompanhe consultas, solicitações e encaminhamentos em um só lugar."
      />
      <Notice tone="warning" title="Ambiente de demonstração.">
        As solicitações abaixo são fictícias e não representam agendamentos oficiais do SUS. Para marcar consultas de verdade, procure sua UBS.
      </Notice>

      <div className="flex flex-wrap items-start gap-5">
        <div className="flex min-w-0 flex-[2_1_480px] flex-col gap-4">
          {error ? (
            <ErrorState message={error} onRetry={retry} />
          ) : (
            <Tabs value={tab} onValueChange={(v) => setTab(v as TabKey)} className="flex flex-col gap-4">
              <TabsList label="Tipo de atendimento">
                {(Object.keys(TAB_LABEL) as TabKey[]).map((k) => (
                  <TabsTrigger key={k} value={k} count={data ? groups[k].length : undefined}>
                    {TAB_LABEL[k]}
                  </TabsTrigger>
                ))}
              </TabsList>
              {(Object.keys(TAB_LABEL) as TabKey[]).map((k) => (
                <TabsContent key={k} value={k} className="outline-none">
                  {loading ? (
                    <LoadingBlock rows={2} label="Carregando atendimentos" />
                  ) : groups[k].length === 0 ? (
                    <EmptyState title={`Nada em ${TAB_LABEL[k].toLowerCase()}`} description="Use o formulário ao lado para solicitar um atendimento." />
                  ) : (
                    <ul className="flex flex-col gap-3">{groups[k].map(renderItem)}</ul>
                  )}
                </TabsContent>
              ))}
            </Tabs>
          )}
          <div className="flex flex-wrap items-center gap-2 pt-1 text-sm text-muted" aria-label="Legenda de status">
            Status possíveis:
            {LEGEND.map((s) => (
              <Badge key={s} tone={APPOINTMENT_STATUS[s].tone}>{APPOINTMENT_STATUS[s].label}</Badge>
            ))}
          </div>
        </div>

        <section aria-labelledby="req-title" className="flex min-w-0 flex-[1_1_340px] flex-col gap-4 rounded-xl border border-line bg-surface p-5 sm:p-6">
          <div className="flex flex-col gap-1">
            <h2 id="req-title" className="text-xl font-bold">Nova solicitação</h2>
            <p className="text-sm text-muted">Simulação — nenhum dado é enviado para fora do seu navegador.</p>
          </div>
          <AppointmentRequestForm
            onSubmit={async (v) => {
              try {
                await appointmentService.request(user.mockId, v);
                await reload();
                setTab('solicitacoes');
                toast.success('Solicitação registrada como Pendente.', 'Ela aparece na aba Solicitações.');
              } catch {
                toast.error('Não foi possível enviar.', 'Tente novamente.');
              }
            }}
          />
        </section>
      </div>

      <ConfirmDialog
        open={!!toCancel}
        onOpenChange={(o) => !o && setToCancel(null)}
        title="Cancelar esta solicitação?"
        description={<>A solicitação <strong>{toCancel?.title}</strong> será cancelada. Se precisar, você pode fazer um novo pedido depois.</>}
        confirmLabel="Cancelar solicitação"
        onConfirm={doCancel}
        loading={cancelling}
      />
    </>
  );
}
