import React from 'react';
import { SinDatos } from './GraficoBarras';

export interface DatoFila {
  etiqueta: string;
  /** Segunda línea pequeña bajo la etiqueta (p. ej. el nombre de la camioneta) */
  sub?: string;
  valor: number;
  /** Texto a la derecha de la barra */
  texto: string;
}

interface Props {
  datos: DatoFila[];
  /** Cuántas filas se muestran (las de mayor valor) */
  max?: number;
}

/** Ranking: una barra por camioneta o taller, de mayor a menor */
export const GraficoBarrasHorizontal: React.FC<Props> = ({ datos, max = 8 }) => {
  const filas = [...datos].sort((a, b) => b.valor - a.valor).slice(0, max);
  const tope = Math.max(...filas.map((f) => f.valor), 0);
  if (!filas.length || tope === 0) return <SinDatos />;
  return (
    <ul className="space-y-3">
      {filas.map((f) => (
        <li key={f.etiqueta + (f.sub ?? '')}>
          <div className="mb-1 flex items-baseline justify-between gap-3">
            <span className="min-w-0 truncate text-xs font-bold text-black dark:text-white">
              {f.etiqueta}
              {f.sub && <span className="ml-2 font-medium text-body-color dark:text-body-color-dark">{f.sub}</span>}
            </span>
            <span className="shrink-0 text-xs font-bold text-black dark:text-white">{f.texto}</span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-gray-100 dark:bg-white/10">
            <div className="h-full rounded-full bg-primary dark:bg-emerald-500" style={{ width: `${Math.max(2, (f.valor / tope) * 100)}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
};
