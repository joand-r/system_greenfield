import React from 'react';

export interface DatoBarra {
  etiqueta: string;
  valor: number;
}

interface Props {
  datos: DatoBarra[];
  formato: (n: number) => string;
  descripcion: string;
  alto?: number;
}

const W = 480;
const M = { t: 22, r: 8, b: 26, l: 44 };

export const GraficoBarras: React.FC<Props> = ({ datos, formato, descripcion, alto = 220 }) => {
  const max = Math.max(...datos.map((d) => d.valor), 0);
  if (!datos.length || max === 0) return <SinDatos />;
  const paso = Math.pow(10, Math.floor(Math.log10(max)));
  const techo = Math.ceil(max / paso) * paso;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => techo * f);
  const h = alto - M.t - M.b;
  const ancho = (W - M.l - M.r) / datos.length;
  const barra = Math.min(46, ancho * 0.62);
  const mostrarValores = datos.length <= 8;

  return (
    <svg viewBox={`0 0 ${W} ${alto}`} role="img" aria-label={descripcion} className="w-full">
      {ticks.map((t) => {
        const y = M.t + h - (t / techo) * h;
        return (
          <g key={t}>
            <line
              x1={M.l}
              x2={W - M.r}
              y1={y}
              y2={y}
              className="stroke-black/10 dark:stroke-white/10"
              strokeDasharray={t === 0 ? undefined : '3 4'}
            />
            <text
              x={M.l - 6}
              y={y + 3}
              textAnchor="end"
              className="fill-body-color text-[11px] dark:fill-body-color-dark"
            >
              {formato(t)}
            </text>
          </g>
        );
      })}
      {datos.map((d, i) => {
        const bh = (d.valor / techo) * h;
        const x = M.l + ancho * i + (ancho - barra) / 2;
        return (
          <g key={d.etiqueta}>
            <title>{`${d.etiqueta}: ${formato(d.valor)}`}</title>
            <rect
              x={x}
              y={M.t + h - bh}
              width={barra}
              height={Math.max(bh, d.valor > 0 ? 2 : 0)}
              rx={4}
              className="fill-primary dark:fill-emerald-500"
            />
            {mostrarValores && d.valor > 0 && (
              <text
                x={x + barra / 2}
                y={M.t + h - bh - 5}
                textAnchor="middle"
                className="fill-black text-[11px] font-bold dark:fill-white"
              >
                {formato(d.valor)}
              </text>
            )}
            <text
              x={x + barra / 2}
              y={alto - 8}
              textAnchor="middle"
              className="fill-body-color text-[11px] dark:fill-body-color-dark"
            >
              {d.etiqueta}
            </text>
          </g>
        );
      })}
    </svg>
  );
};

export const SinDatos: React.FC<{ texto?: string }> = ({ texto = 'Sin datos en este período' }) => (
  <p className="py-10 text-center text-xs font-semibold text-body-color dark:text-body-color-dark">{texto}</p>
);
