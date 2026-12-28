import React, { useEffect, useId, useState } from 'react';
import type { Deposito, EstadoPropiedades } from '../types';
import { cant } from '../dominio/format';

export type TendenciaTanque = 'llenando' | 'descargando' | null;

export interface ResumenTanque {
  litros: number;
  combustible: string;
  nivel: number | null;
  tendencia: TendenciaTanque;
}

export const colorPorNivel = (nivel: number | null): string => {
  if (nivel === null) return '#9ca3af';
  if (nivel < 0.2) return '#dc2626';
  if (nivel < 0.5) return '#d9a21b';
  return '#2f9e6e';
};

export const tendenciaDeTanque = (e: EstadoPropiedades, d: Deposito, hoy = new Date()): TendenciaTanque => {
  const desde = new Date(hoy.getTime() - 7 * 86400000).toISOString().slice(0, 10);
  const mov: { fecha: string; id: number; sentido: 1 | -1 }[] = [];
  e.entradas.forEach((x) => x.depositoId === d.id && mov.push({ fecha: x.fecha, id: x.id, sentido: 1 }));
  e.traspasos.forEach((t) => {
    if (t.destinoId === d.id) mov.push({ fecha: t.fecha, id: t.id, sentido: 1 });
    if (t.origenId === d.id) mov.push({ fecha: t.fecha, id: t.id, sentido: -1 });
  });
  e.cargas.forEach((c) => c.depositoId === d.id && mov.push({ fecha: c.fecha, id: c.id, sentido: -1 }));
  e.salidas.forEach(
    (s) => s.estado === 'emitida' && s.depositoId === d.id && mov.push({ fecha: s.fecha, id: s.id, sentido: -1 }),
  );
  const ultimo = mov.filter((m) => m.fecha >= desde).sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id - a.id)[0];
  return ultimo ? (ultimo.sentido === 1 ? 'llenando' : 'descargando') : null;
};

const sinAnimacion = (): boolean =>
  typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export const IconoTanque: React.FC<{ nivel: number; color: string; llenando?: boolean; className?: string }> = ({
  nivel,
  color,
  llenando = false,
  className = 'h-12 w-10 shrink-0',
}) => {
  const id = useId().replace(/:/g, '');
  const alto = 32;
  const objetivo = Math.max(0, Math.min(1, nivel));
  const [mostrado, setMostrado] = useState(0);
  useEffect(() => {
    const t = requestAnimationFrame(() => setMostrado(objetivo));
    return () => cancelAnimationFrame(t);
  }, [objetivo]);
  const quieto = sinAnimacion();
  const lleno = mostrado * alto;
  const y = 40 - lleno;
  return (
    <svg viewBox="0 0 40 48" className={className} role="img" aria-hidden="true">
      <defs>
        <clipPath id={`t${id}`}>
          <rect x="6" y="8" width="28" height={alto} rx="6" />
        </clipPath>
      </defs>
      <rect x="6" y="8" width="28" height={alto} rx="6" className="fill-gray-100 dark:fill-white/10" />
      <g clipPath={`url(#t${id})`}>
        <g
          style={{
            transform: `translateY(${y}px)`,
            transition: quieto ? 'none' : 'transform 1.4s cubic-bezier(.4,0,.2,1)',
            opacity: mostrado > 0 ? 1 : 0,
          }}
        >
          <g transform="translate(6 0)">
            <g>
              {!quieto && (
                <animateTransform
                  attributeName="transform"
                  type="translate"
                  from="0 0"
                  to="-28 0"
                  dur="2.6s"
                  repeatCount="indefinite"
                />
              )}
              <path
                d="M0 0 Q7 -2.6 14 0 T28 0 T42 0 T56 0 V44 H0 Z"
                fill={color}
                opacity="0.92"
                style={{ transition: 'fill .8s' }}
              />
              <path
                d="M0 1.2 Q7 -1.4 14 1.2 T28 1.2 T42 1.2 T56 1.2"
                fill="none"
                stroke="#fff"
                strokeOpacity="0.35"
                strokeWidth="1"
              />
            </g>
            {llenando && !quieto && (
              <>
                <circle cx="9" cy="26" r="1.3" fill="#fff" opacity="0.55">
                  <animate attributeName="cy" from="28" to="2" dur="2.2s" repeatCount="indefinite" />
                  <animate attributeName="opacity" values="0;.6;0" dur="2.2s" repeatCount="indefinite" />
                </circle>
                <circle cx="19" cy="28" r="1" fill="#fff" opacity="0.55">
                  <animate attributeName="cy" from="30" to="3" dur="1.7s" begin="0.6s" repeatCount="indefinite" />
                  <animate attributeName="opacity" values="0;.6;0" dur="1.7s" begin="0.6s" repeatCount="indefinite" />
                </circle>
              </>
            )}
          </g>
        </g>
      </g>
      <rect
        x="6"
        y="8"
        width="28"
        height={alto}
        rx="6"
        fill="none"
        className="stroke-gray-400 dark:stroke-white/40"
        strokeWidth="1.5"
      />
      <rect x="17" y="4" width="6" height="4" rx="1" className="fill-gray-400 dark:fill-white/40" />
      <path
        d="M11 40v5M29 40v5"
        className="stroke-gray-400 dark:stroke-white/40"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
};

interface Props {
  deposito: Deposito;
  propiedad: string;
  resumen: ResumenTanque;
}

export const TarjetaTanque: React.FC<Props> = ({ deposito: d, propiedad, resumen: r }) => {
  const cap = d.capacidadL ?? 0;
  const sinCap = cap <= 0;
  const bajo = !sinCap && (r.nivel ?? 0) < 0.2;
  const nivelDibujo = sinCap ? (r.litros > 0 ? 0.5 : 0) : (r.nivel ?? 0);
  return (
    <div
      className="tarjeta flex items-center gap-2.5 !rounded-2xl px-3 py-2 transition-shadow hover:shadow-lg"
      aria-label={`Tanque ${d.nombre}`}
    >
      <IconoTanque
        nivel={nivelDibujo}
        color={colorPorNivel(sinCap ? null : r.nivel)}
        llenando={r.tendencia === 'llenando'}
      />
      <div className="min-w-0 text-[11px] leading-snug">
        <p className="truncate text-[13px] leading-tight text-black dark:text-white">
          <b className="font-titulo">{d.codigo}</b>
          {r.combustible && <span className="text-body-color dark:text-body-color-dark"> · {r.combustible}</span>}
        </p>
        <p className="truncate text-body-color dark:text-body-color-dark" title={d.nombre}>
          {propiedad}
        </p>
        <p className="font-semibold text-black dark:text-white">
          {cant(r.litros)} L ·{' '}
          {sinCap ? (
            <span className="font-normal text-body-color dark:text-body-color-dark">sin capacidad</span>
          ) : (
            `${Math.round((r.nivel ?? 0) * 100)} %`
          )}
        </p>
        {bajo ? (
          <p className="font-bold text-red-600">Nivel bajo</p>
        ) : r.tendencia ? (
          <p className="font-semibold text-primary dark:text-green-400">
            {r.tendencia === 'llenando' ? '↑ Llenándose' : '↓ Descargándose'}
          </p>
        ) : null}
      </div>
    </div>
  );
};
