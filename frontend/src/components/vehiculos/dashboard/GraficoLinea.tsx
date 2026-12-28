import React from 'react';
import { SinDatos } from './GraficoBarras';
import type { DatoBarra } from './GraficoBarras';

interface Props {
  datos: DatoBarra[];
  formato: (n: number) => string;
  descripcion: string;
  alto?: number;
}

const W = 480;
const M = { t: 18, r: 24, b: 26, l: 34 };

export const GraficoLinea: React.FC<Props> = ({ datos, formato, descripcion, alto = 200 }) => {
  const max = Math.max(...datos.map((d) => d.valor), 0);
  if (!datos.length || max === 0) return <SinDatos />;
  const techo = Math.max(2, Math.ceil(max / 2) * 2);
  const h = alto - M.t - M.b;
  const w = W - M.l - M.r;
  const x = (i: number) => M.l + (datos.length === 1 ? w / 2 : (w / (datos.length - 1)) * i);
  const y = (v: number) => M.t + h - (v / techo) * h;
  const puntos = datos.map((d, i) => `${x(i)},${y(d.valor)}`).join(' ');

  return (
    <svg viewBox={`0 0 ${W} ${alto}`} role="img" aria-label={descripcion} className="w-full">
      {[0, 0.5, 1].map((f) => (
        <g key={f}>
          <line
            x1={M.l}
            x2={W - M.r}
            y1={y(techo * f)}
            y2={y(techo * f)}
            className="stroke-black/10 dark:stroke-white/10"
            strokeDasharray={f === 0 ? undefined : '3 4'}
          />
          <text
            x={M.l - 6}
            y={y(techo * f) + 3}
            textAnchor="end"
            className="fill-body-color text-[11px] dark:fill-body-color-dark"
          >
            {formato(techo * f)}
          </text>
        </g>
      ))}
      <polyline
        points={puntos}
        fill="none"
        strokeWidth={2.5}
        strokeLinejoin="round"
        strokeLinecap="round"
        className="stroke-primary dark:stroke-emerald-500"
      />
      {datos.map((d, i) => (
        <g key={d.etiqueta}>
          <title>{`${d.etiqueta}: ${formato(d.valor)}`}</title>
          <circle
            cx={x(i)}
            cy={y(d.valor)}
            r={4}
            className="fill-white stroke-primary dark:fill-dark dark:stroke-emerald-500"
            strokeWidth={2.5}
          />
          {datos.length <= 8 && (
            <text
              x={x(i)}
              y={y(d.valor) - 9}
              textAnchor="middle"
              className="fill-black text-[11px] font-bold dark:fill-white"
            >
              {formato(d.valor)}
            </text>
          )}
          <text
            x={x(i)}
            y={alto - 8}
            textAnchor="middle"
            className="fill-body-color text-[11px] dark:fill-body-color-dark"
          >
            {d.etiqueta}
          </text>
        </g>
      ))}
    </svg>
  );
};
