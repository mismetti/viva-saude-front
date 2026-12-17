import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CHART_INK, SERIES } from './palette';
import { formatMonth, formatMonthShort, formatNumber } from '@/utils/format';

export interface DemandPoint {
  month: string;
  /** null = mês ocultado (poucas pessoas): vira uma lacuna na linha, nunca zero. */
  encounters: number | null;
  referrals: number | null;
}

const NAMES = { encounters: 'Atendimentos', referrals: 'Encaminhamentos' } as const;

/**
 * Evolução mensal: duas séries diferenciadas por cor E por traço (contínuo × tracejado),
 * com legenda acima e rótulo direto no último ponto. Um único eixo y.
 */
const reduceMotion = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

const show = (v: number | null) => (v == null ? 'ocultado' : formatNumber(v));

/** Ponto isolado entre meses ocultos: sem marcador, ele sumiria da linha. */
function isolatedDot(rows: DemandPoint[], key: 'encounters' | 'referrals', color: string) {
  return function IsolatedDot(p: { index?: number; cx?: number; cy?: number }) {
    const i = p.index ?? -1;
    const v = rows[i]?.[key];
    const lonely = v != null && rows[i - 1]?.[key] == null && rows[i + 1]?.[key] == null;
    return lonely && p.cx != null && p.cy != null ? <circle key={i} cx={p.cx} cy={p.cy} r={4} fill={color} /> : <g key={i} />;
  };
}

export function DemandLineChart({ data }: { data: DemandPoint[] }) {
  const rows = data.map((d) => ({ ...d, label: formatMonthShort(d.month) }));
  const last = rows[rows.length - 1];
  const endLabel = (key: keyof typeof NAMES) =>
    function EndLabel(p: { index?: number; x?: number | string; y?: number | string }) {
      const v = last?.[key];
      return p.index === rows.length - 1 && v != null ? (
        <text x={Number(p.x ?? 0) + 8} y={Number(p.y ?? 0) + 4} fontSize={13} fill={CHART_INK.text}>
          {formatNumber(v)}
        </text>
      ) : (
        <g />
      );
    };
  return (
    <figure className="m-0 flex flex-col gap-3">
      <div className="flex flex-wrap gap-5 text-sm" aria-hidden>
        <span className="flex items-center gap-2">
          <svg width="28" height="10"><path d="M0 5h28" stroke={SERIES.blue} strokeWidth="2.5" /></svg>
          {NAMES.encounters}
        </span>
        <span className="flex items-center gap-2">
          <svg width="28" height="10"><path d="M0 5h28" stroke={SERIES.green} strokeWidth="2.5" strokeDasharray="6 4" /></svg>
          {NAMES.referrals}
        </span>
      </div>
      <div
        className="h-[280px] w-full"
        role="img"
        aria-label={`Gráfico de linhas com ${rows.length} meses. Em ${last ? formatMonth(last.month) : ''}: ${last ? show(last.encounters) : 0} atendimentos e ${last ? show(last.referrals) : 0} encaminhamentos. Use “Ver como tabela” para todos os valores.`}
      >
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={rows} margin={{ top: 8, right: 56, bottom: 0, left: 0 }}>
            <CartesianGrid stroke={CHART_INK.grid} vertical={false} />
            <XAxis dataKey="label" tickLine={false} axisLine={{ stroke: CHART_INK.grid }} tick={{ fill: CHART_INK.axis, fontSize: 13 }} />
            <YAxis width={48} tickLine={false} axisLine={false} tick={{ fill: CHART_INK.axis, fontSize: 13 }} tickFormatter={(v: number) => formatNumber(v)} />
            <Tooltip
              cursor={{ stroke: CHART_INK.axis, strokeDasharray: '3 3' }}
              contentStyle={{ borderRadius: 12, border: '1px solid #E3E9E5', boxShadow: '0 12px 40px rgb(32 42 36 / 0.16)', fontFamily: 'inherit' }}
              labelStyle={{ fontWeight: 700, color: CHART_INK.text }}
              formatter={(v, name) => [v == null ? 'ocultado' : formatNumber(Number(v)), NAMES[name as keyof typeof NAMES] ?? String(name)]}
              labelFormatter={(_, p) => (p?.[0]?.payload?.month ? formatMonth(p[0].payload.month) : '')}
            />
            <Line isAnimationActive={!reduceMotion} type="monotone" dataKey="encounters" stroke={SERIES.blue} strokeWidth={2.5} dot={isolatedDot(rows, 'encounters', SERIES.blue)}
              activeDot={{ r: 5, stroke: '#fff', strokeWidth: 2 }} label={endLabel('encounters')} />
            <Line isAnimationActive={!reduceMotion} type="monotone" dataKey="referrals" stroke={SERIES.green} strokeWidth={2.5} strokeDasharray="7 5" dot={isolatedDot(rows, 'referrals', SERIES.green)}
              activeDot={{ r: 5, stroke: '#fff', strokeWidth: 2 }} label={endLabel('referrals')} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </figure>
  );
}
