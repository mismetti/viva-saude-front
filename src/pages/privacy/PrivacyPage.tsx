import { useState } from 'react';
import { ChevronRight, Mail } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog, Dialog } from '@/components/ui/dialog';
import { ErrorState, LoadingBlock } from '@/components/ui/feedback';
import { Card, CardTitle, PageHeader } from '@/components/ui/page';
import { Switch } from '@/components/ui/switch';
import { APP_CONFIG } from '@/config/app';
import { useUser } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { useAsync } from '@/hooks/useAsync';
import { myRecords } from '@/services/my-records-service';
import { CATEGORIES } from '@/pages/health-record/record-config';
import { privacyService, REQUEST_LABELS } from '@/services/privacy-service';
import type { PrivacyRequestType } from '@/types';
import { formatDate, formatTime } from '@/utils/format';

const PURPOSES = [
  ['Organizar seu histórico e seus atendimentos', 'Identificação, consultas, exames, vacinas, medicamentos', 'Tutela da saúde por profissionais e serviços de saúde (art. 11, II, f)', 'Não — é necessário para cuidar de você'],
  ['Lembretes e avisos', 'Telefone e e-mail', 'Seu consentimento (art. 11, I)', 'Sim, a qualquer momento'],
  ['Informações que você mesma cadastra', 'Medicamentos, vacinas, documentos e outros registros “Informado por você”', 'Seu consentimento (art. 11, I)', 'Sim — você pode apagar'],
  ['Estatísticas da rede de saúde', 'Dados anonimizados: sem nome, CPF, Cartão SUS, endereço ou anotações', 'Dados anonimizados não são dados pessoais (art. 12)', 'Os números não identificam você'],
  ['Estudos de saúde pública', 'Dados pseudonimizados, usados só dentro do órgão de pesquisa', 'Pesquisa por órgão de pesquisa (art. 11, II, c e art. 13)', 'É proibido repassar a terceiros'],
] as const;

const RIGHTS: { type: PrivacyRequestType; label: string; desc: string }[] = [
  { type: 'copia', label: 'Baixar uma cópia dos meus dados', desc: 'Acesso e portabilidade, em formato legível' },
  { type: 'correcao', label: 'Corrigir um dado', desc: 'Dados incompletos, inexatos ou desatualizados' },
  { type: 'compartilhamento', label: 'Ver com quem compartilhamos', desc: 'Órgãos e serviços que recebem seus dados' },
  { type: 'anonimizacao', label: 'Pedir anonimização ou bloqueio', desc: 'De dados desnecessários ou excessivos' },
  { type: 'eliminacao', label: 'Apagar dados informados por mim', desc: 'Registros feitos com o seu consentimento' },
];

/** Central de privacidade do titular (LGPD arts. 9º, 11, 18, 41, 46 e 48). */
export function PrivacyPage() {
  const user = useUser();
  const toast = useToast();
  const consents = useAsync(() => privacyService.consents(user.mockId), [user.mockId]);
  const log = useAsync(() => privacyService.accessLog(), [user.id]);
  const requests = useAsync(() => privacyService.requests(user.mockId), [user.mockId]);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [sharingOpen, setSharingOpen] = useState(false);
  const selfRecords = useAsync(() => myRecords.selfReported(user.id), [user.id]);
  const totalSelf = selfRecords.data?.length ?? 0;
  const selfSummary = CATEGORIES.map((c) => ({ label: c.label.toLowerCase(), n: selfRecords.data?.filter((i) => i.record.category === c.value).length ?? 0 }))
    .filter((c) => c.n > 0)
    .map((c) => `${c.n} em ${c.label}`)
    .join(', ');

  const request = async (type: PrivacyRequestType, message: string) => {
    try {
      const r = await privacyService.createRequest(user.mockId, type);
      await requests.reload();
      toast.success(`Pedido ${r.protocol} registrado.`, message);
    } catch {
      toast.error('Não foi possível registrar o pedido.', 'Tente novamente.');
    }
  };

  const onRight = (type: PrivacyRequestType) => {
    if (type === 'eliminacao') return setConfirmDelete(true);
    if (type === 'compartilhamento') return setSharingOpen(true);
    if (type === 'copia') {
      const blob = new Blob(
        [JSON.stringify({ titular: user.name, geradoEm: new Date().toISOString(), aviso: 'Cópia simplificada — demonstração', consentimentos: consents.data, acessos: log.data }, null, 2)],
        { type: 'application/json' },
      );
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'meus-dados-viva-saude.json';
      a.click();
      URL.revokeObjectURL(a.href);
      return request('copia', `A cópia simplificada foi baixada. A declaração completa chega em até ${APP_CONFIG.privacy.fullResponseDays} dias.`);
    }
    return request(type, `A resposta chega em até ${APP_CONFIG.privacy.fullResponseDays} dias.`);
  };

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Início', to: '/' }, { label: 'Privacidade e seus dados' }]}
        title="Privacidade e seus dados"
        description="Dados de saúde são dados sensíveis. Aqui você vê para que eles são usados, quem acessou e como exercer seus direitos."
        actions={<Badge tone="info">LGPD · Lei nº 13.709/2018</Badge>}
      />

      <Card>
        <CardTitle>Para que usamos seus dados</CardTitle>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left text-[15px]">
            <thead>
              <tr className="text-[13px] text-muted">
                {['Finalidade', 'Quais dados', 'Base legal', 'Você pode recusar?'].map((h) => <th key={h} scope="col" className="px-3 py-2.5 font-bold">{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {PURPOSES.map(([f, d, b, r]) => (
                <tr key={f} className="border-t border-[#EEF2EF] align-top">
                  <th scope="row" className="px-3 py-3.5 font-bold">{f}</th>
                  <td className="px-3 py-3.5">{d}</td>
                  <td className="px-3 py-3.5">{b}</td>
                  <td className="px-3 py-3.5">{r.startsWith('Sim') ? <strong className="text-brand-strong">{r}</strong> : r}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="flex flex-wrap items-start gap-5">
        <Card className="min-w-0 flex-[1_1_380px]">
          <CardTitle>Seus consentimentos</CardTitle>
          <p className="mb-2 text-sm text-muted">Cada um vale só para a finalidade descrita. Recusar não impede o seu atendimento.</p>
          {consents.error && <ErrorState message={consents.error} onRetry={consents.retry} />}
          {consents.loading && <LoadingBlock rows={3} />}
          {consents.data?.map((c) => (
            <div key={c.key} className="flex items-center justify-between gap-4 border-t border-[#EEF2EF] py-3.5">
              <span className="flex flex-col gap-0.5">
                <strong id={`cs-${c.key}`} className="text-[15px]">{c.label}</strong>
                <span className="text-sm text-muted">{c.description}</span>
                <span className="text-[13px] text-muted">{c.granted && c.updatedAt ? `Autorizado em ${formatDate(c.updatedAt)}` : 'Não autorizado'}</span>
              </span>
              <Switch
                checked={c.granted}
                labelledBy={`cs-${c.key}`}
                onChange={async (v) => {
                  await privacyService.setConsent(user.mockId, c.key, v);
                  await consents.reload();
                  toast.success(v ? `Consentimento registrado: ${c.label}.` : `Consentimento retirado: ${c.label}.`, v ? undefined : 'Nada muda no seu atendimento.');
                }}
              />
            </div>
          ))}
        </Card>

        <Card className="min-w-0 flex-[1_1_380px]">
          <CardTitle>Seus direitos</CardTitle>
          <p className="mb-3 text-sm text-muted">
            Garantidos pelo art. 18 da LGPD. A cópia simplificada sai na hora; a declaração completa, em até {APP_CONFIG.privacy.fullResponseDays} dias.
          </p>
          <div className="flex flex-col gap-2.5">
            {RIGHTS.map((r) => (
              <button key={r.type} onClick={() => void onRight(r.type)} className="flex min-h-14 items-center justify-between gap-3 rounded-lg border border-line px-4 py-2.5 text-left transition-colors hover:border-line-strong hover:bg-canvas">
                <span className="flex flex-col">
                  <strong className="text-[15px]">{r.label}</strong>
                  <span className="text-[13px] text-muted">{r.desc}</span>
                </span>
                <ChevronRight className="size-5 shrink-0 text-muted" aria-hidden />
              </button>
            ))}
          </div>
          {!!requests.data?.length && (
            <div className="mt-4 border-t border-line pt-3">
              <p className="mb-2 text-sm font-bold">Seus pedidos</p>
              <ul className="flex flex-col gap-1.5 text-sm">
                {requests.data.map((r) => (
                  <li key={r.id} className="flex flex-wrap justify-between gap-2">
                    <span>{r.protocol} · {REQUEST_LABELS[r.type]}</span>
                    <Badge tone="info">Registrado</Badge>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Card>
      </div>

      <Card>
        <CardTitle action={<span className="text-sm text-muted">Profissionais só acessam quando estão cuidando de você</span>}>Quem acessou seus dados</CardTitle>
        {log.loading ? (
          <LoadingBlock rows={2} />
        ) : log.error ? (
          <ErrorState message={log.error} onRetry={log.retry} />
        ) : !log.data?.length ? (
          <p className="text-[15px] text-muted">Nenhum acesso registrado ainda.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-[15px]">
              <thead>
                <tr className="text-[13px] text-muted">
                  {['Data e hora', 'Quem', 'Perfil', 'O que foi feito'].map((h) => <th key={h} scope="col" className="px-3 py-2.5 font-bold">{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {log.data?.map((a) => (
                  <tr key={a.id} className="border-t border-[#EEF2EF]">
                    <td className="tabular whitespace-nowrap px-3 py-3">{formatDate(a.when)} {formatTime(a.when)}</td>
                    <td className="px-3 py-3">{a.who}</td>
                    <td className="px-3 py-3">{a.unit}</td>
                    <td className="px-3 py-3">{a.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Button variant="ghost" className="mt-3" onClick={() => void request('acesso_nao_reconhecido', 'O encarregado de dados vai analisar esse acesso.')}>
          Não reconheço um acesso
        </Button>
      </Card>

      <div className="flex flex-wrap gap-5">
        <section className="flex min-w-0 flex-[2_1_420px] flex-col gap-2.5 rounded-xl bg-info-soft p-6">
          <h2 className="text-lg font-bold text-info">Nossos compromissos</h2>
          <ul className="flex list-disc flex-col gap-2 pl-5 text-[15px] leading-relaxed">
            <li>Seus dados de saúde não são vendidos nem compartilhados para obter vantagem econômica (art. 11, § 4º).</li>
            <li>Coletamos apenas o necessário para cada finalidade (art. 6º).</li>
            <li>Acesso por perfil, criptografia e registro de cada acesso (art. 46).</li>
            <li>Se houver um incidente de segurança relevante, você e a ANPD serão avisados (art. 48).</li>
          </ul>
        </section>
        <Card className="min-w-0 flex-[1_1_300px]">
          <CardTitle>Quem é responsável</CardTitle>
          <dl className="flex flex-col gap-1.5 text-[15px]">
            <div><dt className="inline font-bold">Controlador: </dt><dd className="inline">{APP_CONFIG.privacy.controller}</dd></div>
            <div><dt className="inline font-bold">Encarregado de dados: </dt><dd className="inline">{APP_CONFIG.privacy.dpoName}</dd></div>
            <div><dt className="sr-only">E-mail</dt><dd>{APP_CONFIG.privacy.dpoEmail}</dd></div>
          </dl>
          <a href={`mailto:${APP_CONFIG.privacy.dpoEmail}?subject=${encodeURIComponent('Privacidade — VIVA+ Saúde')}`} className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-md bg-brand px-4 font-bold text-white hover:bg-brand-strong">
            <Mail className="size-[18px]" aria-hidden /> Falar com o encarregado
          </a>
        </Card>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="Apagar os dados informados por você?"
        description={
          selfRecords.loading ? (
            'Conferindo os registros informados por você…'
          ) : selfRecords.error ? (
            `Não foi possível conferir os seus registros agora: ${selfRecords.error}`
          ) : totalSelf === 0 ? (
            'Você não tem registros informados por você no momento.'
          ) : (
            <>
              Serão apagados {totalSelf} registro(s) que você cadastrou ({selfSummary}).
              Registros feitos por profissionais e fontes oficiais continuam no seu histórico. <strong>Essa ação não pode ser desfeita.</strong>
            </>
          )
        }
        confirmLabel="Apagar meus registros"
        loading={deleting}
        onConfirm={async () => {
          if (totalSelf === 0 || !selfRecords.data) return setConfirmDelete(false);
          setDeleting(true);
          try {
            await myRecords.deleteSelfReported(user.id, 'Pedido de eliminação do titular (LGPD, art. 18, VI)');
            await privacyService.createRequest(user.mockId, 'eliminacao');
            await requests.reload();
            toast.success('Seus registros informados foram apagados.');
          } catch {
            toast.error('Não foi possível apagar.', 'Tente novamente.');
          } finally {
            void selfRecords.reload();
            setDeleting(false);
            setConfirmDelete(false);
          }
        }}
      />

      <Dialog open={sharingOpen} onOpenChange={setSharingOpen} title="Com quem compartilhamos" footer={<Button onClick={() => setSharingOpen(false)}>Entendi</Button>}>
        <ul className="flex list-disc flex-col gap-2 pl-5 text-[15px] leading-relaxed">
          <li>Unidades do SUS que cuidam de você (UBS Vila Nova, CAPS II Jardim Esperança), para o seu atendimento.</li>
          <li>Laboratório Municipal Central, para lançar resultados de exames.</li>
          <li>Secretaria de Saúde, apenas dados anonimizados para estatísticas.</li>
          <li>
            Rede SUS: a busca usa o cadastro oficial do Ministério da Saúde (CNES), que recebe só o código do município. O mapa é do OpenStreetMap,
            que recebe apenas a área exibida. A sua localização não é enviada a ninguém nem fica gravada.
          </li>
          <li>Nenhuma empresa privada recebe seus dados de saúde.</li>
        </ul>
      </Dialog>
    </>
  );
}
