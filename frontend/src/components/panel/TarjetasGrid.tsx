import React from 'react';
import { IconType } from 'react-icons';
import { VscBell, VscWarning } from 'react-icons/vsc';
import { TarjetaItem } from './panel.types';
import { ImagenConSkeleton } from './ImagenConSkeleton';
import { BotonLibre } from '../ui/Controles';

interface Props {
  items: TarjetaItem[];
  icono: IconType;
  vacio: string;
  compacto?: boolean;
}

export const TarjetasGrid: React.FC<Props> = ({ items, icono: Icono, vacio, compacto }) => {
  if (items.length === 0) {
    return (
      <div className="flex min-h-[220px] flex-col items-center justify-center gap-2 text-center text-black/50 dark:text-white/40">
        <Icono className="h-8 w-8" />
        <p className="text-sm font-semibold">{vacio}</p>
      </div>
    );
  }

  return (
    <ul
      className={`grid grid-cols-1 gap-4 ${compacto ? 'lg:grid-cols-2 xl:grid-cols-3' : 'sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'}`}
    >
      {items.map((it) => {
        const Contenido = compacto ? (
          <div className="flex items-center gap-4 p-3">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary dark:bg-white/10 dark:text-white/70">
              <Icono className="h-6 w-6" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-base font-bold text-black dark:text-white">{it.titulo}</p>
              {it.subtitulo && <p className="truncate text-xs text-black/60 dark:text-white/60">{it.subtitulo}</p>}
              {it.detalle && <p className="truncate text-[11px] text-black/45 dark:text-white/40">{it.detalle}</p>}
            </div>
            {it.estado && (
              <span
                className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${it.estadoClaseSuperficie || 'bg-black/10 text-black dark:bg-white/15 dark:text-white'}`}
              >
                {it.estado}
              </span>
            )}
          </div>
        ) : (
          <>
            <div className="relative">
              <ImagenConSkeleton
                src={it.imagen}
                alt={it.titulo}
                icono={Icono}
                oscuro
                className="aspect-[4/3] rounded-xl"
              />
              {!!it.aviso && (
                <span
                  title="Solicitudes por atender"
                  className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-red-500 px-2 py-0.5 text-[10px] font-bold text-white shadow-md"
                >
                  <VscBell className="h-3 w-3" />
                  {it.aviso}
                </span>
              )}
              {!!it.alerta && (
                <span
                  title="Alertas del vehículo"
                  className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-bold text-white shadow-md"
                >
                  <VscWarning className="h-3 w-3" />
                  {it.alerta}
                </span>
              )}
              {it.estado && (
                <span
                  className={`absolute left-2 top-2 rounded-full px-2.5 py-0.5 text-[10px] font-bold backdrop-blur-md ${it.estadoClase || 'bg-black/50 text-white'}`}
                >
                  {it.estado}
                </span>
              )}
            </div>
            <div className="px-1 pb-1 pt-3">
              <p className="truncate text-sm font-bold text-black dark:text-white">{it.titulo}</p>
              {it.subtitulo && (
                <p className="mt-0.5 truncate text-xs text-black/60 dark:text-white/60">{it.subtitulo}</p>
              )}
              {it.detalle && (
                <p className="mt-0.5 truncate text-[11px] text-black/45 dark:text-white/40">{it.detalle}</p>
              )}
            </div>
          </>
        );
        const base = `group block w-full rounded-2xl border border-stroke bg-black/[0.02] dark:border-white/10 dark:bg-white/[0.04] ${compacto ? '' : 'p-2'} text-left transition-all duration-300 hover:border-primary/40 hover:bg-black/[0.05] hover:shadow-md dark:hover:border-white/30 dark:hover:bg-white/[0.09] dark:hover:shadow-[0_0_30px_rgba(255,255,255,0.06)]`;
        return (
          <li key={it.id}>
            {it.onClick ? (
              <BotonLibre
                type="button"
                onClick={it.onClick}
                className={`${base} focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 dark:focus-visible:ring-white/60`}
              >
                {Contenido}
              </BotonLibre>
            ) : (
              <div className={base}>{Contenido}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
};
