import React from 'react';
import { SinDatos } from './GraficoBarras';

export interface DatoDona {
  etiqueta: string;
  valor: number;
  stroke: string;
  punto: string;
}

interface Props {
  datos: DatoDona[];
  centro: string;
  descripcion: string;
}

const R = 52;
const C = 2 * Math.PI * R;

export const GraficoDona: React.FC<Props> = ({ datos, centro, descripcion }) => {
  const total = datos.reduce((s, d) => s + d.valor, 0);
  if (total === 0) return <SinDatos texto="Sin vehículos" />;
  let acumulado = 0;
  return (
    <div className="flex flex-wrap items-center justify-center gap-6">
      <svg viewBox="0 0 140 140" role="img" aria-label={descripcion} className="h-40 w-40 shrink-0 -rotate-90">
        <circle cx="70" cy="70" r={R} fill="none" strokeWidth="18" className="stroke-gray-100 dark:stroke-white/10" />
        {datos
          .filter((d) => d.valor > 0)
          .map((d) => {
            const largo = (d.valor / total) * C;
            const el = (
              <circle
                key={d.etiqueta}
                cx="70"
                cy="70"
                r={R}
                fill="none"
                strokeWidth="18"
                strokeDasharray={`${Math.max(largo - 2, 0)} ${C}`}
                strokeDashoffset={-acumulado}
                className={d.stroke}
              >
                <title>{`${d.etiqueta}: ${d.valor}`}</title>
              </circle>
            );
            acumulado += largo;
            return el;
          })}
        <text
          x="70"
          y="70"
          textAnchor="middle"
          dominantBaseline="central"
          className="rotate-90 fill-black font-titulo text-2xl font-bold dark:fill-white"
          style={{ transformOrigin: '70px 70px' }}
        >
          {centro}
        </text>
      </svg>
      <ul className="space-y-2">
        {datos.map((d) => (
          <li key={d.etiqueta} className="flex items-center gap-2 text-xs text-black dark:text-white">
            <span className={`h-3 w-3 shrink-0 rounded-full ${d.punto}`} />
            <span className="font-semibold">{d.etiqueta}</span>
            <span className="text-body-color dark:text-body-color-dark">{d.valor}</span>
          </li>
        ))}
      </ul>
    </div>
  );
};
