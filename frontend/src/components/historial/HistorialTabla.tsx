import React, { useState } from 'react';
import { VscArrowRight, VscChevronDown, VscChevronRight } from 'react-icons/vsc';
import type { HistorialItem } from './HistorialTimeline';
import { usePaginada } from '../../hooks/usePaginada';

/** Fecha corta arriba y hora abajo, para ahorrar ancho */
const FechaDosLineas: React.FC<{ valor?: string | Date | null }> = ({ valor }) => {
  const d = valor ? new Date(valor) : null;
  if (!d || Number.isNaN(d.getTime())) return <>—</>;
  return (
    <>
      <span className="block whitespace-nowrap">{d.toLocaleDateString('es-BO', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
      <span className="block whitespace-nowrap text-[11px] font-normal text-body-color dark:text-body-color-dark">{d.toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit' })}</span>
    </>
  );
};

interface Props {
  items: HistorialItem[];
}

/** Historial en tabla: atributos clave y un botón "Detalles" a la derecha: despliega el detalle o, si el evento tiene su propia pantalla, lleva directo a ella */
export const HistorialTabla: React.FC<Props> = ({ items }) => {
  const [abierto, setAbierto] = useState<string | number | null>(null);
  const pag = usePaginada(items, 10, 'eventos');

  return (
    <>
    <div className="overflow-x-auto rounded-xl border border-stroke dark:border-stroke-dark">
      <table className="w-full text-left text-xs">
        <thead className="bg-gray-light/70 text-[10px] font-bold uppercase tracking-wider text-body-color dark:bg-white/5 dark:text-body-color-dark">
          <tr>
            <th className="px-3 py-2.5">Fecha</th>
            <th className="px-3 py-2.5">Evento</th>
            <th className="px-3 py-2.5">Resumen</th>
            <th className="px-3 py-2.5">Responsable</th>
            <th className="px-3 py-2.5 text-right">
              <span className="sr-only">Acciones</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-stroke dark:divide-stroke-dark">
          {pag.visibles.map((it) => {
            const abre = abierto === it.id;
            return (
              <React.Fragment key={it.id}>
                <tr className={abre ? 'bg-primary/[0.04] dark:bg-white/[0.04]' : 'hover:bg-gray-light/40 dark:hover:bg-white/[0.03]'}>
                  <td className="px-3 py-3 align-top font-medium text-black dark:text-white">
                    <FechaDosLineas valor={it.fecha} />
                  </td>
                  <td className="px-3 py-3 align-top">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {it.badge && <span className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${it.badgeClase || 'bg-primary/10 text-primary dark:bg-white/10 dark:text-white'}`}>{it.badge}</span>}
                      <span className="font-semibold text-black dark:text-white">{it.titulo}</span>
                    </div>
                  </td>
                  <td className="px-3 py-3 align-top text-body-color dark:text-body-color-dark">{it.resumen ?? it.descripcion ?? '—'}</td>
                  <td className="px-3 py-3 align-top text-body-color dark:text-body-color-dark">{it.usuario || '—'}</td>
                  <td className="px-3 py-3 text-right align-top">
                    {it.onDetalle ? (
                      <button
                        type="button"
                        onClick={it.onDetalle}
                        className="inline-flex items-center gap-1 rounded-lg border border-primary/30 px-3 py-1.5 text-[11px] font-bold text-primary transition-colors hover:bg-primary hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-primary dark:border-white/20 dark:text-white dark:hover:bg-white dark:hover:text-black"
                      >
                        Detalles
                        <VscArrowRight className="h-3.5 w-3.5" />
                      </button>
                    ) : it.detalle ? (
                      <button
                        type="button"
                        onClick={() => setAbierto(abre ? null : it.id)}
                        aria-expanded={abre}
                        className="inline-flex items-center gap-1 rounded-lg border border-primary/30 px-3 py-1.5 text-[11px] font-bold text-primary transition-colors hover:bg-primary hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-primary dark:border-white/20 dark:text-white dark:hover:bg-white dark:hover:text-black"
                      >
                        Detalles
                        {abre ? <VscChevronDown className="h-3.5 w-3.5" /> : <VscChevronRight className="h-3.5 w-3.5" />}
                      </button>
                    ) : (
                      <span className="text-body-color/50">—</span>
                    )}
                  </td>
                </tr>
                {abre && it.detalle && (
                  <tr className="bg-gray-light/30 dark:bg-white/[0.02]">
                    <td colSpan={5} className="px-4 py-3">
                      {it.detalle}
                    </td>
                  </tr>
                )}
              </React.Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
    {pag.pie}
    </>
  );
};
