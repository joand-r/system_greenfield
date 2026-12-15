import React, { useEffect, useMemo } from 'react';
import { usePagination } from './usePagination';
import { PaginationControl } from '../components/ui/PaginationControl';

/**
 * Paginación estándar de TODAS las tablas del sistema: "Mostrando X a Y de Z" + Anterior / Siguiente.
 * Uso: `const pag = usePaginada(lista, 10, 'activos')` → mapear `pag.visibles` y poner `{pag.pie}` debajo de la tabla.
 */
export function usePaginada<T>(items: T[], porPagina = 10, nombre = 'registros') {
  const pagination = usePagination({ totalItems: items.length, pageSize: porPagina });
  const { startIndex, endIndex, setPage } = pagination;

  // Al cambiar la búsqueda o los filtros (cambia la cantidad) se vuelve a la primera página
  useEffect(() => {
    setPage(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items.length]);

  const visibles = useMemo(() => items.slice(startIndex, endIndex), [items, startIndex, endIndex]);
  const pie = <PaginationControl pagination={pagination} totalItems={items.length} itemName={nombre} />;
  return { visibles, pie, pagination };
}
