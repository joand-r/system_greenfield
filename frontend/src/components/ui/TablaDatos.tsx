import React from 'react';
import type { IconType } from 'react-icons';
import { CampoBusqueda } from './CampoBusqueda';
import { PaginationControl } from './PaginationControl';
import { SkeletonTabla } from './Skeleton';
import { BotonIcono } from './Boton';
import { useDataTable } from '../../hooks/useDataTable';

/** Color de la barra lateral de cada fila (y de la insignia de estado). */
export type TonoFila = 'ok' | 'aviso' | 'peligro' | 'info' | 'neutro' | 'primario' | 'violeta';

const BARRA: Record<TonoFila, string> = {
  ok: 'border-l-emerald-500',
  aviso: 'border-l-amber-500',
  peligro: 'border-l-red-500',
  info: 'border-l-sky-500',
  neutro: 'border-l-gray-300 dark:border-l-gray-600',
  primario: 'border-l-primary dark:border-l-white/70',
  violeta: 'border-l-violet-500',
};

/** Misma barra, pero como bloque de fondo: en las tarjetas del móvil el divisor sobreescribiría el color del borde */
const FONDO_BARRA: Record<TonoFila, string> = Object.fromEntries(Object.entries(BARRA).map(([k, v]) => [k, v.replace(/border-l-/g, 'bg-')])) as Record<TonoFila, string>;

const PILL: Record<TonoFila, string> = {
  ok: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
  aviso: 'bg-amber-500/10 text-amber-700 dark:text-amber-400',
  peligro: 'bg-red-500/10 text-red-700 dark:text-red-400',
  info: 'bg-sky-500/10 text-sky-700 dark:text-sky-400',
  neutro: 'bg-gray-500/10 text-gray-600 dark:text-gray-300',
  primario: 'bg-primary/10 text-primary dark:bg-white/10 dark:text-white',
  violeta: 'bg-violet-500/10 text-violet-700 dark:text-violet-400',
};

/** Insignia de estado: usa el mismo tono que la barra de la fila. */
export const EstadoPill: React.FC<{ tono?: TonoFila; children: React.ReactNode }> = ({ tono = 'neutro', children }) => (
  <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-bold ${PILL[tono]}`}>{children}</span>
);

/** Botón de icono para la columna de acciones (editar, eliminar, ver…): usa BotonIcono, con sus 6 estados. */
export const BotonFila: React.FC<{ icono: IconType; titulo: string; tono?: 'aviso' | 'peligro' | 'info' | 'ok' | 'neutro'; onClick: () => void; deshabilitado?: boolean; cargando?: boolean }> = ({ icono, titulo, tono = 'neutro', onClick, deshabilitado, cargando }) => (
  <BotonIcono icono={icono} etiqueta={titulo} tono={tono} onClick={onClick} disabled={deshabilitado} cargando={cargando} />
);

export interface Columna<T> {
  titulo: string;
  render: (fila: T) => React.ReactNode;
  /** Alinea el contenido a la derecha (cantidades, montos, acciones) */
  derecha?: boolean;
  className?: string;
  /** No se muestra en la vista de tarjetas del móvil */
  ocultarMovil?: boolean;
}

interface Props<T> {
  filas: T[];
  columnas: Columna<T>[];
  clave: (fila: T) => string | number;
  /** Texto en el que se busca en cada fila. Sin esto, no hay buscador. */
  busqueda?: (fila: T) => string;
  placeholder?: string;
  /** Filtros u otros controles a la derecha del buscador */
  barra?: React.ReactNode;
  /** Qué mostrar si no hay filas */
  vacio?: React.ReactNode;
  /** Icono sobre el mensaje de vacío */
  iconoVacio?: IconType;
  /** Nombre de lo que se lista, para el pie ("ítems", "entradas") */
  nombre?: string;
  porPagina?: number;
  onFila?: (fila: T) => void;
  /** Muestra el esqueleto de carga en lugar de las filas */
  cargando?: boolean;
  /** Si se indica, cada fila lleva una barra lateral del color de su estado */
  colorFila?: (fila: T) => TonoFila;
  /** Botones al final de cada fila. Se muestran en la última columna. */
  acciones?: (fila: T) => React.ReactNode;
  tituloAcciones?: string;
  /** Clases extra por fila (por ejemplo, atenuar las anuladas) */
  claseFila?: (fila: T) => string;
  /** Contenido que se despliega bajo una fila (por ejemplo, el detalle de un evento). Devuelve null si esa fila está cerrada. */
  detalleFila?: (fila: T) => React.ReactNode;
  /** Relleno reducido: para tablas dentro de ventanas de detalle */
  compacta?: boolean;
  /** Fila de totales al final, una celda por columna (null = vacía) */
  totales?: React.ReactNode[];
  /** Sin tarjeta alrededor: para tablas que ya van dentro de otra tarjeta */
  sinMarco?: boolean;
  /** Contenido bajo la tabla (totales, notas) */
  pie?: React.ReactNode;
}

/** Tabla estándar de todos los listados: buscador, barra de estado lateral, acciones, paginación, vacío, carga, modo oscuro y tarjetas en móvil. */
export function TablaDatos<T extends Record<string, any>>({
  filas, columnas, clave, busqueda, placeholder = 'Buscar...', barra, vacio, iconoVacio: IconoVacio, nombre = 'registros',
  porPagina = 10, onFila, cargando = false, colorFila, acciones, tituloAcciones = 'Acciones', claseFila, detalleFila, compacta = false, totales, sinMarco = false, pie,
}: Props<T>) {
  const tabla = useDataTable<T>({ data: filas, searchFields: busqueda ? [busqueda] : [], pageSize: porPagina });
  const conBarra = !!colorFila;
  const barraFila = (f: T) => (colorFila ? `border-l-4 ${BARRA[colorFila(f)]}` : '');
  const clic = (f: T) => (onFila ? { onClick: () => onFila(f), onKeyDown: (e: React.KeyboardEvent) => { if (e.key === 'Enter') onFila(f); }, tabIndex: 0 } : {});
  const celdaAcciones = (f: T) => (
    <div className="flex items-center justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>{acciones!(f)}</div>
  );
  const [primera, ...resto] = columnas;
  const padTh = compacta ? 'px-3 py-2.5' : 'px-5 py-4';
  const padY = compacta ? 'py-2.5' : 'py-3.5';
  const padX = compacta ? 'px-3' : 'px-5';
  const padBarra = compacta ? 'pl-2.5 pr-3' : 'pl-4 pr-5';

  return (
    <div className="space-y-3">
      {(busqueda || barra) && (
        <div className="flex flex-wrap items-center gap-3">
          {busqueda && <CampoBusqueda tamano="grande" value={tabla.searchTerm} onChange={tabla.setSearchTerm} placeholder={placeholder} className="w-full min-w-[220px] flex-1" />}
          {barra}
        </div>
      )}
      <div className={sinMarco ? 'overflow-hidden' : 'tarjeta overflow-hidden'}>
        {cargando ? (
          <SkeletonTabla sinMarco filas={Math.min(porPagina, 8)} columnas={Math.max(columnas.length + (acciones ? 1 : 0), 2)} />
        ) : tabla.totalFiltered === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 p-10 text-center text-xs text-body-color dark:text-body-color-dark">
            {IconoVacio && <IconoVacio className="h-10 w-10 stroke-1" />}
            <div className={IconoVacio ? 'text-sm font-semibold' : ''}>{vacio ?? 'No hay registros para mostrar.'}</div>
          </div>
        ) : (
          <>
            {/* Escritorio: tabla */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-stroke bg-gray-light/50 font-bold uppercase tracking-wider text-body-color dark:border-white/15 dark:bg-white/[0.06] dark:text-gray-300">
                  <tr>
                    {columnas.map((c, i) => (
                      <th key={i} className={`${padTh} ${c.derecha ? 'text-right' : ''}`}>{c.titulo}</th>
                    ))}
                    {acciones && <th className={`${padTh} text-right`}>{tituloAcciones}</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-stroke dark:divide-white/10">
                  {tabla.paginatedData.map((f) => {
                    const extra = detalleFila?.(f);
                    return (
                      <React.Fragment key={clave(f)}>
                        <tr {...clic(f)} className={`transition-colors hover:bg-gray-light/30 dark:hover:bg-gray-dark/30 ${onFila ? 'cursor-pointer' : ''} ${claseFila?.(f) ?? ''}`}>
                          {columnas.map((c, i) => (
                            <td
                              key={i}
                              className={`${padY} text-black dark:text-white ${i === 0 && conBarra ? `${barraFila(f)} ${padBarra}` : padX} ${c.derecha ? 'text-right' : ''} ${c.className ?? ''}`}
                            >
                              {c.render(f)}
                            </td>
                          ))}
                          {acciones && <td className={`${padX} ${padY}`}>{celdaAcciones(f)}</td>}
                        </tr>
                        {extra && (
                          <tr className="bg-gray-light/30 dark:bg-white/[0.02]">
                            <td colSpan={columnas.length + (acciones ? 1 : 0)} className="px-5 py-3 text-black dark:text-white">{extra}</td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
                {totales && (
                  <tfoot>
                    <tr className="border-t border-stroke bg-gray-light/30 font-bold text-black dark:border-white/15 dark:bg-white/[0.03] dark:text-white">
                      {columnas.map((c, i) => (
                        <td key={i} className={`${padTh} ${c.derecha ? 'text-right' : ''}`}>{totales[i]}</td>
                      ))}
                      {acciones && <td />}
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
            {/* Móvil: tarjetas */}
            <ul className="divide-y divide-stroke dark:divide-white/10 md:hidden">
              {tabla.paginatedData.map((f) => (
                <li key={clave(f)} {...clic(f)} className={`relative space-y-1.5 py-3 pr-4 text-xs ${conBarra ? 'pl-5' : 'pl-4'} ${onFila ? 'cursor-pointer' : ''} ${claseFila?.(f) ?? ''}`}>
                  {colorFila && <span aria-hidden className={`absolute inset-y-0 left-0 w-1 ${FONDO_BARRA[colorFila(f)]}`} />}
                  <div className="text-sm font-bold text-black dark:text-white">{primera.render(f)}</div>
                  {resto.filter((c) => !c.ocultarMovil).map((c, i) => (
                    <div key={i} className="flex items-start justify-between gap-3">
                      {c.titulo && <span className="shrink-0 text-body-color dark:text-body-color-dark">{c.titulo}</span>}
                      <span className="min-w-0 text-right text-black dark:text-white">{c.render(f)}</span>
                    </div>
                  ))}
                  {acciones && <div className="pt-1">{celdaAcciones(f)}</div>}
                  {detalleFila?.(f) && <div className="pt-2">{detalleFila(f)}</div>}
                </li>
              ))}
            </ul>
            {totales && (
              <div className="flex flex-wrap justify-between gap-3 border-t border-stroke bg-gray-light/30 px-4 py-3 text-xs font-bold text-black dark:border-white/15 dark:bg-white/[0.03] dark:text-white md:hidden">
                {totales.filter((x) => x != null && x !== '').map((x, i) => <span key={i}>{x}</span>)}
              </div>
            )}
          </>
        )}
        {!cargando && !(compacta && tabla.totalFiltered <= porPagina) && <PaginationControl pagination={tabla.pagination} totalItems={tabla.totalFiltered} itemName={nombre} />}
      </div>
      {pie}
    </div>
  );
}
