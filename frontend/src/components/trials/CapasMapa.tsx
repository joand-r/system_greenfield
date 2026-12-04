import React, { useMemo } from 'react';
import type { Lote } from '../../services/trials/trials.service';
import { Celda, USO, celdasDeLote, centroide, faseDeFranja, puntoEnPoligono, poligonoFranjas, puntosSvg } from './geometria';
import type { VistaMapa } from './VisorMapa';

export type CapaMapa = 'lotes' | 'uso';

const ln = { vectorEffect: 'non-scaling-stroke' } as React.CSSProperties;

/** Los lotes quedan casi transparentes; en la capa "Uso del suelo" se pintan las fases de cada franja */
const rellenoLote = (_l: Lote, capa: CapaMapa): { fill: string; op: number } => (capa === 'uso' ? { fill: '#ffffff', op: 0.1 } : { fill: '#ffffff', op: 0.08 });

interface CapaLotesProps {
  lotes: Lote[];
  capa: CapaMapa;
  seleccionadoId?: number | null;
  hoverId?: number | null;
  onSelect?: (l: Lote) => void;
  onHover?: (id: number | null) => void;
  parcelaSel?: string | null;
  onParcela?: (c: Celda) => void;
  /** solo para dibujar, sin interacción */
  estatico?: boolean;
}

/** Capa SVG (en proporción de la imagen): lotes pintados según la capa elegida y, en el lote activo, sus parcelas */
export const CapaLotes: React.FC<CapaLotesProps> = ({ lotes, capa, seleccionadoId, hoverId, onSelect, onHover, parcelaSel, onParcela, estatico }) => {
  const orden = useMemo(() => [...lotes].sort((a, b) => Number(a.id === seleccionadoId) - Number(b.id === seleccionadoId)), [lotes, seleccionadoId]);
  const sel = lotes.find((l) => l.id === seleccionadoId);
  const celdas = useMemo(() => (sel ? celdasDeLote(sel) : []), [sel]);

  return (
    <g style={{ pointerEvents: estatico ? 'none' : undefined }}>
      <defs>
        {lotes.map((l) => (
          <clipPath key={l.id} id={`clip-lote-${l.id}`}>
            <polygon points={puntosSvg(l.contorno)} />
          </clipPath>
        ))}
      </defs>

      {orden.map((l) => {
        const activo = l.id === seleccionadoId;
        const hover = l.id === hoverId;
        const r = rellenoLote(l, capa);
        const apagado = seleccionadoId != null && !activo;
        return (
          <g key={l.id} opacity={apagado ? 0.55 : 1} style={{ cursor: estatico ? undefined : 'pointer' }}>
            <polygon
              points={puntosSvg(l.contorno)}
              fill={r.fill}
              fillOpacity={activo && celdas.length ? 0.06 : hover ? r.op + 0.12 : r.op}
              style={{ transition: 'fill-opacity .2s' }}
              onClick={(e) => {
                e.stopPropagation();
                onSelect?.(l);
              }}
              onPointerEnter={() => onHover?.(l.id)}
              onPointerLeave={() => onHover?.(null)}
            />
            {capa === 'uso' && (
              <g clipPath={`url(#clip-lote-${l.id})`} style={{ pointerEvents: 'none' }}>
                {l.fases.map((f) => {
                  return <polygon key={f.id} points={puntosSvg(poligonoFranjas(l, f.franja_desde, f.franja_hasta))} fill={USO[f.uso].color} fillOpacity={activo && celdas.length ? 0.2 : 0.6} />;
                })}
              </g>
            )}
            {/* Sombra del borde: un trazo oscuro más ancho (mucho más barato que un filtro de sombra) */}
            <polygon points={puntosSvg(l.contorno)} fill="none" stroke="#000000" strokeOpacity={0.35} strokeWidth={activo ? 5 : 3.4} strokeLinejoin="round" style={{ ...ln, pointerEvents: 'none' }} />
            <polygon
              points={puntosSvg(l.contorno)}
              fill="none"
              stroke={activo ? '#4ade80' : '#ffffff'}
              strokeWidth={activo ? 3 : hover ? 2.5 : 1.6}
              strokeOpacity={activo ? 1 : 0.9}
              strokeLinejoin="round"
              style={{ ...ln, pointerEvents: 'none' }}
            />
          </g>
        );
      })}

      {/* Parcelas del lote activo */}
      {sel && celdas.length > 0 && (
        <g clipPath={`url(#clip-lote-${sel.id})`}>
          {celdas.map((c) => {
            const fase = faseDeFranja(sel.fases, c.franja);
            const esSel = parcelaSel === c.codigo;
            return (
              <polygon
                key={c.codigo}
                points={puntosSvg(c.poligono)}
                fill={fase ? USO[fase.uso].color : '#ffffff'}
                fillOpacity={esSel ? 0.85 : fase ? 0.22 : 0.06}
                stroke={esSel ? '#ffffff' : '#ffffff'}
                strokeOpacity={esSel ? 1 : 0.5}
                strokeWidth={esSel ? 2.4 : 0.6}
                style={{ ...ln, cursor: 'pointer', transition: 'fill-opacity .15s' }}
                onClick={(e) => {
                  e.stopPropagation();
                  onParcela?.(c);
                }}
              />
            );
          })}
        </g>
      )}
    </g>
  );
};

/** Etiquetas en pantalla (tamaño fijo): nombre del lote y, al acercar, el código de cada parcela */
export const EtiquetasMapa: React.FC<{
  v: VistaMapa;
  lotes: Lote[];
  seleccionadoId?: number | null;
  parcelaSel?: string | null;
}> = ({ v, lotes, seleccionadoId, parcelaSel }) => {
  const aPx = (p: [number, number]) => [v.tx + p[0] * v.bw * v.k, v.ty + p[1] * v.bh * v.k] as const;
  const sel = lotes.find((l) => l.id === seleccionadoId);
  const celdas = useMemo(() => (sel ? celdasDeLote(sel) : []), [sel]);

  return (
    <>
      {lotes.map((l) => {
        const [x, y] = aPx(centroide(l.contorno) as [number, number]);
        const activo = l.id === seleccionadoId;
        if (activo && v.k > 3) return null;
        return (
          <div key={l.id} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: x, top: y }}>
            <span
              className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-bold shadow-md backdrop-blur-md ${
                activo ? 'border-white bg-primary text-white' : 'border-white/70 bg-black/45 text-white'
              }`}
            >
              {l.nombre ? `L${l.numero} · ${l.nombre}` : `Lote ${l.numero}`}
            </span>
          </div>
        );
      })}

      {sel &&
        celdas.map((c) => {
          const [x, y] = aPx(c.centro);
          const w = c.w * v.bw * v.k;
          const h = c.h * v.bh * v.k;
          if (w < 40 || h < 15 || x < -w || y < -h || x > v.cw + w || y > v.ch + h) return null;
          if (!puntoEnPoligono(c.centro, sel.contorno)) return null;
          const completo = w >= 74 && h >= 28;
          return (
            <div
              key={c.codigo}
              className="absolute -translate-x-1/2 -translate-y-1/2 text-center leading-tight"
              style={{ left: x, top: y, maxWidth: w - 4 }}
            >
              <span
                className={`block whitespace-nowrap rounded px-1 text-[10px] font-bold [text-shadow:0_1px_2px_rgba(0,0,0,.9)] ${
                  parcelaSel === c.codigo ? 'bg-white text-primary' : 'text-white'
                }`}
              >
                {completo ? c.codigo : `F${c.franja}${String.fromCharCode(64 + c.columna)}`}
              </span>
            </div>
          );
        })}
    </>
  );
};
