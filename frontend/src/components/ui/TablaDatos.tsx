import React from 'react';
import { CampoBusqueda } from './CampoBusqueda';
import { PaginationControl } from './PaginationControl';
import { useDataTable } from '../../hooks/useDataTable';

export interface Columna<T> {
  titulo: string;
  render: (fila: T) => React.ReactNode;
  /** Alinea el contenido a la derecha (cantidades, montos, acciones) */
  derecha?: boolean;
  className?: string;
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
  /** Nombre de lo que se lista, para el pie ("ítems", "entradas") */
  nombre?: string;
  porPagina?: number;
  onFila?: (fila: T) => void;
}

/** Tabla estándar de los listados: buscador, filas, paginación y estado vacío. */
export function TablaDatos<T extends Record<string, any>>({ filas, columnas, clave, busqueda, placeholder = 'Buscar...', barra, vacio, nombre = 'registros', porPagina = 10, onFila }: Props<T>) {
  const tabla = useDataTable<T>({ data: filas, searchFields: busqueda ? [busqueda] : [], pageSize: porPagina });
  return (
    <div className="space-y-3">
      {(busqueda || barra) && (
        <div className="flex flex-wrap items-center gap-3">
          {busqueda && <CampoBusqueda value={tabla.searchTerm} onChange={tabla.setSearchTerm} placeholder={placeholder} className="w-full max-w-sm flex-1" />}
          {barra}
        </div>
      )}
      <div className="tarjeta overflow-hidden">
        {tabla.totalFiltered === 0 ? (
          <div className="p-8 text-center text-xs text-body-color dark:text-body-color-dark">{vacio ?? 'No hay registros para mostrar.'}</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-stroke bg-gray-light/50 font-bold uppercase tracking-wider text-body-color dark:border-stroke-dark dark:bg-gray-dark/50 dark:text-body-color-dark">
                <tr>
                  {columnas.map((c) => (
                    <th key={c.titulo} className={`px-5 py-4 ${c.derecha ? 'text-right' : ''}`}>{c.titulo}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-stroke dark:divide-stroke-dark">
                {tabla.paginatedData.map((f) => (
                  <tr
                    key={clave(f)}
                    onClick={onFila ? () => onFila(f) : undefined}
                    className={`transition-colors hover:bg-gray-light/30 dark:hover:bg-gray-dark/30 ${onFila ? 'cursor-pointer' : ''}`}
                  >
                    {columnas.map((c) => (
                      <td key={c.titulo} className={`px-5 py-3.5 text-black dark:text-white ${c.derecha ? 'text-right' : ''} ${c.className ?? ''}`}>{c.render(f)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <PaginationControl pagination={tabla.pagination} totalItems={tabla.totalFiltered} itemName={nombre} />
      </div>
    </div>
  );
}
