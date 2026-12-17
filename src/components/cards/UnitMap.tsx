import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { NetworkUnit } from '@/services/network-service';
import type { UnitType } from '@/types';

/** Cor do marcador por categoria (as mesmas dos selos da lista). */
export const TYPE_COLOR: Record<UnitType, string> = {
  UBS: '#168447',
  CAPS: '#1D4E89',
  'CAPS AD': '#1D4E89',
  'CAPS IJ': '#1D4E89',
  UPA: '#B42332',
  Hospital: '#4A5550',
};

const escape = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function icon(number: number, type: UnitType, selected: boolean) {
  const size = selected ? 38 : 30;
  return L.divIcon({
    className: '',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `<span style="display:flex;align-items:center;justify-content:center;width:${size}px;height:${size}px;border-radius:9999px;background:${TYPE_COLOR[type]};color:#fff;font:700 ${selected ? 15 : 13}px/1 system-ui,sans-serif;border:${selected ? 4 : 2}px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.35)">${number}</span>`,
  });
}

const youIcon = L.divIcon({
  className: '',
  iconSize: [22, 22],
  iconAnchor: [11, 11],
  html: '<span style="display:block;width:22px;height:22px;border-radius:9999px;background:#1D4E89;border:4px solid #fff;box-shadow:0 0 0 6px rgba(29,78,137,.25)"></span>',
});

/**
 * Mapa da Rede SUS (Leaflet + OpenStreetMap). As imagens do mapa vêm do OpenStreetMap, que recebe só a área exibida;
 * nada da pessoa é enviado. Cada marcador também está na lista ao lado, que é a forma acessível de navegar.
 */
export function UnitMap({
  units,
  selectedId,
  onSelect,
  you,
}: {
  units: (NetworkUnit & { number: number })[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  /** Ponto buscado (localização da pessoa), só em memória. */
  you?: { lat: number; lng: number } | null;
}) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);
  const markers = useRef(new Map<string, L.Marker>());
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

  useEffect(() => {
    if (!el.current || map.current) return;
    const m = L.map(el.current, { center: [-14.2, -51.9], zoom: 4, scrollWheelZoom: false });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(m);
    layer.current = L.layerGroup().addTo(m);
    map.current = m;
    return () => {
      m.remove();
      map.current = null;
    };
  }, []);

  // Marcadores e enquadramento quando a lista muda.
  useEffect(() => {
    const m = map.current;
    const group = layer.current;
    if (!m || !group) return;
    group.clearLayers();
    markers.current.clear();
    const points: L.LatLngExpression[] = [];
    for (const u of units) {
      const marker = L.marker([u.latitude, u.longitude], {
        icon: icon(u.number, u.type, u.id === selectedId),
        title: `${u.number}. ${u.name}`,
        keyboard: false,
        zIndexOffset: u.id === selectedId ? 1000 : 0,
      })
        .bindTooltip(`<strong>${u.number}. ${escape(u.name)}</strong><br>${escape(u.type)}`)
        .on('click', () => onSelectRef.current(u.id));
      marker.addTo(group);
      markers.current.set(u.id, marker);
      points.push([u.latitude, u.longitude]);
    }
    if (you) {
      L.marker([you.lat, you.lng], { icon: youIcon, title: 'Ponto da busca', keyboard: false, interactive: false }).addTo(group);
      points.push([you.lat, you.lng]);
    }
    if (points.length) m.fitBounds(L.latLngBounds(points), { padding: [32, 32], maxZoom: 16 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [units, you]);

  // Destaque e centralização da unidade escolhida.
  useEffect(() => {
    for (const u of units) markers.current.get(u.id)?.setIcon(icon(u.number, u.type, u.id === selectedId)).setZIndexOffset(u.id === selectedId ? 1000 : 0);
    const chosen = units.find((u) => u.id === selectedId);
    if (chosen && map.current) map.current.setView([chosen.latitude, chosen.longitude], Math.max(map.current.getZoom(), 15), { animate: true });
  }, [selectedId, units]);

  return (
    <div className="flex flex-col gap-2">
      <div
        ref={el}
        className="relative z-0 h-[clamp(320px,56vh,560px)] overflow-hidden rounded-xl border border-line"
        role="region"
        aria-label="Mapa das unidades. A mesma informação está na lista."
      />
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted" aria-label="Legenda do mapa">
        {(
          [
            ['UBS', 'UBS'],
            ['CAPS', 'CAPS'],
            ['UPA', 'UPA e pronto-socorro'],
            ['Hospital', 'Hospital'],
          ] as [UnitType, string][]
        ).map(([t, label]) => (
          <li key={t} className="flex items-center gap-1.5">
            <span aria-hidden className="inline-block size-3 rounded-full" style={{ background: TYPE_COLOR[t] }} />
            {label}
          </li>
        ))}
        {you && (
          <li className="flex items-center gap-1.5">
            <span aria-hidden className="inline-block size-3 rounded-full border-2 border-white bg-info ring-2 ring-info/30" />
            Ponto da busca
          </li>
        )}
      </ul>
    </div>
  );
}
