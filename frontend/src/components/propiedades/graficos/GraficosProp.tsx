import React from 'react';
import { VscArrowDown, VscArrowUp } from 'react-icons/vsc';
import type { CeldaCalor } from './estadisticas';

const num = (n: number, dec = 0) => n.toLocaleString('es-BO', { maximumFractionDigits: dec });

export const Panel: React.FC<{
  titulo: string;
  subtitulo?: string;
  derecha?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}> = ({ titulo, subtitulo, derecha, className = '', children }) => (
  <section className={`tarjeta flex flex-col p-5 ${className}`}>
    <header className="mb-4 flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
      <div className="min-w-0 flex-1 basis-56">
        <h2 className="font-titulo text-base font-bold text-black dark:text-white">{titulo}</h2>
        {subtitulo && <p className="text-[11px] text-body-color dark:text-body-color-dark">{subtitulo}</p>}
      </div>
      {derecha}
    </header>
    {children}
  </section>
);

export const SinDatosProp: React.FC<{ texto: string }> = ({ texto }) => (
  <p className="rounded-xl border border-dashed border-stroke px-4 py-6 text-center text-xs text-body-color dark:border-stroke-dark dark:text-body-color-dark">
    {texto}
  </p>
);

export const Cambio: React.FC<{ valor: number | null; claro?: boolean; vacio?: string }> = ({
  valor,
  claro,
  vacio = 'sin período anterior',
}) => {
  if (valor === null)
    return (
      <span className={`text-[11px] ${claro ? 'text-white/70' : 'text-body-color dark:text-body-color-dark'}`}>
        {vacio}
      </span>
    );
  const r = Math.round(valor);
  if (r === 0)
    return <span className="text-[11px] font-bold text-body-color dark:text-body-color-dark">igual que antes</span>;
  const Flecha = r > 0 ? VscArrowUp : VscArrowDown;
  return (
    <span className="inline-flex items-center gap-0.5 rounded-full bg-sky-100 px-2 py-0.5 text-[11px] font-bold text-sky-800 dark:bg-sky-950/40 dark:text-sky-300">
      <Flecha className="h-3 w-3" /> {Math.abs(r)} %
      <span className="sr-only"> {r > 0 ? 'más' : 'menos'} que el período anterior</span>
    </span>
  );
};

export const Sparkline: React.FC<{ datos: number[]; descripcion: string; className?: string }> = ({
  datos,
  descripcion,
  className = '',
}) => {
  const W = 120;
  const H = 36;
  const max = Math.max(...datos, 1);
  const paso = datos.length > 1 ? W / (datos.length - 1) : W;
  const pts = datos.map((v, i) => [i * paso, H - 4 - (v / max) * (H - 10)] as const);
  const linea = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
  const uy = pts[pts.length - 1]?.[1] ?? H;
  return (
    <div className={`relative h-9 w-full ${className}`}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        role="img"
        aria-label={descripcion}
        className="h-full w-full overflow-visible"
      >
        <path d={`${linea} L${W} ${H} L0 ${H} Z`} className="fill-primary/10 dark:fill-green-400/10" />
        <path
          d={linea}
          fill="none"
          strokeWidth="1.8"
          strokeLinejoin="round"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          className="stroke-primary dark:stroke-green-400"
        />
      </svg>
      <span
        aria-hidden
        className="absolute right-0 h-2 w-2 -translate-y-1/2 translate-x-1/2 rounded-full bg-primary dark:bg-green-400"
        style={{ top: `${(uy / H) * 100}%` }}
      />
    </div>
  );
};

export const Anillo: React.FC<{ valor: number | null; color: string; descripcion?: string }> = ({
  valor,
  color,
  descripcion,
}) => {
  const R = 54;
  const C = 2 * Math.PI * R;
  const v = valor ?? 0;
  return (
    <svg
      viewBox="0 0 140 140"
      role="img"
      aria-label={valor === null ? 'Sin datos' : (descripcion ?? `Índice de salud: ${valor} de 100`)}
      className="h-40 w-40 shrink-0"
    >
      <circle cx="70" cy="70" r={R} fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="12" />
      <circle
        cx="70"
        cy="70"
        r={R}
        fill="none"
        stroke={color}
        strokeWidth="12"
        strokeLinecap="round"
        strokeDasharray={`${(v / 100) * C} ${C}`}
        transform="rotate(-90 70 70)"
        style={{ transition: 'stroke-dasharray .8s ease' }}
      />
      <text
        x="70"
        y="66"
        textAnchor="middle"
        dominantBaseline="central"
        className="fill-white font-titulo"
        style={{ fontSize: 38, fontWeight: 800 }}
      >
        {valor === null ? '—' : valor}
      </text>
      <text x="70" y="94" textAnchor="middle" className="fill-white/70" style={{ fontSize: 10, letterSpacing: 1.5 }}>
        DE 100
      </text>
    </svg>
  );
};

export const BarraProgreso: React.FC<{ ratio: number; color?: string; claro?: boolean }> = ({
  ratio,
  color,
  claro,
}) => (
  <div className={`h-2 w-full overflow-hidden rounded-full ${claro ? 'bg-white/15' : 'bg-gray-100 dark:bg-white/10'}`}>
    <div
      className="h-full rounded-full"
      style={{
        width: `${Math.round(Math.max(0, Math.min(1, ratio)) * 100)}%`,
        background: color ?? '#2f9e6e',
        transition: 'width .8s ease',
      }}
    />
  </div>
);

export interface Segmento {
  etiqueta: string;
  valor: number;
  color: string;
}

export const BarraApilada: React.FC<{ segmentos: Segmento[]; unidad?: string; vacio?: string }> = ({
  segmentos,
  unidad = '',
  vacio = 'Sin datos todavía',
}) => {
  const total = segmentos.reduce((s, x) => s + x.valor, 0);
  if (total === 0) return <SinDatosProp texto={vacio} />;
  return (
    <div className="space-y-3">
      <div
        className="flex h-5 w-full gap-0.5 overflow-hidden rounded-full"
        role="img"
        aria-label={segmentos.map((s) => `${s.etiqueta}: ${num(s.valor, 1)}${unidad}`).join(', ')}
      >
        {segmentos
          .filter((s) => s.valor > 0)
          .map((s) => (
            <div
              key={s.etiqueta}
              title={`${s.etiqueta}: ${num(s.valor, 1)}${unidad}`}
              style={{ width: `${(s.valor / total) * 100}%`, background: s.color, transition: 'width .8s ease' }}
            />
          ))}
      </div>
      <ul className="flex flex-wrap gap-x-4 gap-y-1.5">
        {segmentos.map((s) => (
          <li key={s.etiqueta} className="flex items-center gap-1.5 text-xs">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />
            <span className="font-semibold text-black dark:text-white">{s.etiqueta}</span>
            <span className="text-body-color dark:text-body-color-dark">
              {num(s.valor, 1)}
              {unidad} · {Math.round((s.valor / total) * 100)} %
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
};

export const Columnas: React.FC<{
  datos: number[];
  unidad: string;
  etiquetas: string[];
  descripcion?: string;
  decimales?: number;
}> = ({ datos, unidad, etiquetas, descripcion = `${unidad} por semana`, decimales = 0 }) => {
  const max = Math.max(...datos, 1);
  return (
    <div
      className="flex h-36 items-end gap-2"
      role="img"
      aria-label={`${descripcion}: ${datos.map((d) => num(d, decimales)).join(', ')}`}
    >
      {datos.map((v, i) => {
        const ultima = i === datos.length - 1;
        return (
          <div
            key={i}
            className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1"
            title={`${etiquetas[i]}: ${num(v, decimales)} ${unidad}`}
          >
            <span
              className={`text-[10px] font-bold ${ultima ? 'text-primary dark:text-green-400' : 'text-body-color dark:text-body-color-dark'}`}
            >
              {v > 0 ? num(v, decimales) : ''}
            </span>
            <div
              className={`w-full rounded-t-md ${ultima ? 'bg-primary dark:bg-green-500' : 'bg-primary/25 dark:bg-white/20'}`}
              style={{ height: `${Math.max((v / max) * 100, v > 0 ? 4 : 1)}%`, transition: 'height .8s ease' }}
            />
            <span className="text-[9px] text-body-color dark:text-body-color-dark">{etiquetas[i]}</span>
          </div>
        );
      })}
    </div>
  );
};

export const Tubo: React.FC<{
  nombre: string;
  propiedad?: string;
  litros: number;
  nivel: number | null;
  color: string;
}> = ({ nombre, propiedad, litros, nivel, color }) => (
  <div className="flex w-28 flex-col items-center gap-1 text-center" title={`${nombre}: ${num(litros)} L`}>
    <div
      className="relative h-24 w-9 overflow-hidden rounded-full border-2 border-stroke bg-gray-50 dark:border-stroke-dark dark:bg-white/5"
      role="img"
      aria-label={`${nombre}: ${nivel === null ? 'sin capacidad' : `${Math.round(nivel * 100)} %`}`}
    >
      <div
        className="absolute inset-x-0 bottom-0 rounded-b-full"
        style={{ height: `${Math.round((nivel ?? 0) * 100)}%`, background: color, transition: 'height .9s ease' }}
      />
    </div>
    <p className="font-titulo text-sm font-bold" style={{ color }}>
      {nivel === null ? '—' : `${Math.round(nivel * 100)} %`}
    </p>
    <p className="line-clamp-2 w-full text-[11px] font-bold leading-tight text-black dark:text-white">{nombre}</p>
    <p className="w-full text-[10px] text-body-color dark:text-body-color-dark">{num(litros)} L</p>
    {propiedad && <p className="w-full truncate text-[10px] text-body-color dark:text-body-color-dark">{propiedad}</p>}
  </div>
);

export const Ranking: React.FC<{
  filas: { clave: string | number; etiqueta: string; valor: number; texto: string }[];
  vacio: string;
}> = ({ filas, vacio }) => {
  if (!filas.length) return <SinDatosProp texto={vacio} />;
  const max = Math.max(...filas.map((f) => f.valor), 1);
  return (
    <ol className="space-y-3">
      {filas.map((f, i) => (
        <li key={f.clave} className="grid grid-cols-[1.25rem_1fr] items-center gap-x-2 gap-y-1">
          <span className="font-titulo text-sm font-bold text-primary/60 dark:text-white/50">{i + 1}</span>
          <div className="flex items-baseline justify-between gap-2 text-xs">
            <span className="truncate font-bold text-black dark:text-white">{f.etiqueta}</span>
            <span className="shrink-0 text-body-color dark:text-body-color-dark">{f.texto}</span>
          </div>
          <span />
          <BarraProgreso ratio={f.valor / max} color={i === 0 ? '#12805a' : '#5aa583'} />
        </li>
      ))}
    </ol>
  );
};

const NIVELES_CALOR = [
  'bg-gray-100 dark:bg-white/[0.07]',
  'bg-green-200 dark:bg-green-900',
  'bg-green-400 dark:bg-green-700',
  'bg-green-600 dark:bg-green-500',
  'bg-green-800 dark:bg-green-300',
];
const DIAS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

export const MapaCalor: React.FC<{ semanas: CeldaCalor[][] }> = ({ semanas }) => {
  const max = Math.max(...semanas.flat().map((c) => c.n), 1);
  const nivel = (n: number) => (n === 0 ? 0 : Math.min(4, Math.ceil((n / max) * 4)));
  return (
    <div className="w-full min-w-0 space-y-3 lg:w-fit">
      <div
        className="grid gap-1 sm:gap-1.5"
        style={{
          gridAutoFlow: 'column',
          gridTemplateRows: 'repeat(7, auto)',
          gridTemplateColumns: `auto repeat(${semanas.length}, minmax(0, 1fr))`,
        }}
      >
        {DIAS.map((d, i) => (
          <span
            key={i}
            className="mr-1 flex items-center text-[10px] font-bold text-body-color dark:text-body-color-dark"
          >
            {i % 2 === 0 ? d : ''}
          </span>
        ))}
        {semanas.flatMap((sem) =>
          sem.map((c) => (
            <div
              key={c.fecha}
              title={c.futuro ? '' : `${c.fecha}: ${c.n} movimiento${c.n === 1 ? '' : 's'}`}
              className={`aspect-square w-full rounded-md lg:h-7 lg:w-7 ${c.futuro ? 'bg-transparent' : NIVELES_CALOR[nivel(c.n)]}`}
            />
          )),
        )}
      </div>
      <div className="flex items-center gap-1.5 text-[10px] text-body-color dark:text-body-color-dark">
        Menos
        {NIVELES_CALOR.map((c, i) => (
          <span key={i} className={`h-3 w-3 rounded ${c}`} />
        ))}
        Más
      </div>
    </div>
  );
};
