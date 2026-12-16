import React, { useEffect, useState } from 'react';
import { IconType } from 'react-icons';
import { VscArrowRight } from 'react-icons/vsc';
import { TarjetaItem } from './panel.types';
import { ImagenConSkeleton } from './ImagenConSkeleton';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { Skeleton } from '../ui/Skeleton';
import { Boton } from '../ui/Boton';
import { BotonLibre } from '../ui/Controles';

interface Props {
  items: TarjetaItem[];
  icono: IconType;
  cargando: boolean;
  /** texto del botón de entrada, p. ej. "Entrar a Activos" */
  etiquetaEntrar?: string;
  onEntrar?: () => void;
  /** mensaje cuando no hay elementos */
  vacio: string;
  intervaloMs?: number;
}

/** Carrusel que se mueve solo: la tarjeta central destaca y las laterales se desvanecen */
export const Carrusel: React.FC<Props> = ({ items, icono: Icono, cargando, etiquetaEntrar, onEntrar, vacio, intervaloMs = 3200 }) => {
  const n = items.length;
  const [indice, setIndice] = useState(0);
  const [pausa, setPausa] = useState(false);
  const reducido = usePrefersReducedMotion();

  // al cambiar de módulo (cambian los elementos) se empieza de nuevo
  useEffect(() => setIndice(0), [items]);

  useEffect(() => {
    if (n < 2 || pausa || reducido) return;
    const id = setInterval(() => setIndice((i) => (i + 1) % n), intervaloMs);
    return () => clearInterval(id);
  }, [n, pausa, reducido, intervaloMs]);

  const alcance = n >= 5 ? 2 : n >= 3 ? 1 : n === 2 ? 1 : 0;
  const mitad = Math.floor(n / 2);
  const distancia = (i: number) => ((i - indice + n + mitad) % n) - mitad;

  const central = n ? items[indice] : null;

  const estilosPorDistancia = (d: number): React.CSSProperties => {
    const a = Math.abs(d);
    const escala = a === 0 ? 1.08 : a === 1 ? 0.88 : 0.72;
    return {
      transform: `translate(calc(-50% + var(--cw) * ${d * 1.02}), -50%) scale(${escala})`,
      opacity: a > alcance ? 0 : a === 0 ? 1 : a === 1 ? 0.55 : 0.25,
      zIndex: 10 - a,
      pointerEvents: a > alcance ? 'none' : 'auto',
      filter: a === 0 ? 'none' : `blur(${a === 1 ? 0 : 1.5}px)`,
    };
  };

  return (
    <div onMouseEnter={() => setPausa(true)} onMouseLeave={() => setPausa(false)} onFocus={() => setPausa(true)} onBlur={() => setPausa(false)}>
      <div className="relative h-[340px] overflow-hidden sm:h-[390px]" style={{ ['--cw' as any]: 'clamp(180px, 22vw, 270px)' }}>
        {/* halo de luz detrás de la tarjeta central */}
        <div className="pointer-events-none absolute left-1/2 top-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/10 blur-3xl dark:bg-white/[0.07]" />

        {cargando &&
          [-2, -1, 0, 1, 2].map((d) => (
            <div key={d} className="absolute left-1/2 top-1/2 aspect-[4/5] w-[var(--cw)]" style={estilosPorDistancia(d)}>
              <Skeleton className="h-full w-full rounded-2xl" />
            </div>
          ))}

        {!cargando && n === 0 && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-black/50 dark:text-white/40">
            <Icono className="h-9 w-9" />
            <p className="text-sm font-semibold">{vacio}</p>
          </div>
        )}

        {!cargando &&
          items.map((it, i) => {
            const d = distancia(i);
            const esCentro = d === 0;
            return (
              <BotonLibre
                key={it.id}
                type="button"
                tabIndex={Math.abs(d) <= alcance ? 0 : -1}
                aria-label={it.titulo}
                aria-current={esCentro}
                onClick={() => (esCentro ? onEntrar?.() : setIndice(i))}
                className={`absolute left-1/2 top-1/2 aspect-[4/5] w-[var(--cw)] overflow-hidden rounded-2xl border text-left transition-all duration-700 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-primary dark:focus-visible:ring-white ${
                  esCentro
                    ? 'border-primary shadow-[0_10px_40px_rgba(6,64,43,0.3)] ring-1 ring-primary/30 dark:border-white/60 dark:shadow-[0_0_45px_rgba(255,255,255,0.18)] dark:ring-white/30'
                    : 'border-black/10 dark:border-white/10'
                }`}
                style={estilosPorDistancia(d)}
              >
                <ImagenConSkeleton src={it.imagen} alt={it.titulo} icono={Icono} oscuro className="absolute inset-0 h-full w-full" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-black/30" />
                {it.estado && (
                  <span className={`absolute left-3 top-3 rounded-full px-2.5 py-0.5 text-[10px] font-bold backdrop-blur-md ${it.estadoClase || 'bg-black/50 text-white'}`}>
                    {it.estado}
                  </span>
                )}
                <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                  <p className="truncate text-base font-bold">{it.titulo}</p>
                  {it.subtitulo && <p className="truncate text-xs text-white/70">{it.subtitulo}</p>}
                </div>
              </BotonLibre>
            );
          })}
      </div>

      {/* puntos + botón de entrada */}
      <div className="flex flex-col items-center gap-4 pb-6 pt-2">
        {n > 1 && (
          <div className="flex max-w-full flex-wrap justify-center gap-1.5 px-4" aria-hidden="true">
            {items.slice(0, 14).map((it, i) => (
              <BotonLibre
                key={it.id}
                type="button"
                tabIndex={-1}
                onClick={() => setIndice(i)}
                className={`h-1.5 rounded-full transition-all ${i === indice ? 'w-6 bg-primary dark:bg-white' : 'w-1.5 bg-black/20 hover:bg-black/40 dark:bg-white/30 dark:hover:bg-white/60'}`}
              />
            ))}
          </div>
        )}
        {central && <p className="max-w-md truncate text-center text-sm text-black/60 dark:text-white/60">{central.detalle || central.subtitulo}</p>}
        {onEntrar && etiquetaEntrar && (
          <Boton
            type="button"
            onClick={onEntrar}
            tamano="lg"
          >
            {etiquetaEntrar}
            <VscArrowRight className="h-4 w-4" />
          </Boton>
        )}
      </div>
    </div>
  );
};
