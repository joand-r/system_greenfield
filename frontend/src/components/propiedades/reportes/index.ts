import type { ModeloReporte } from '../../reportes/modelo';
import { reporteCombustible } from './combustible';
import type { F, P } from './comun';
import { reporteEquipos, reporteLotes } from './equiposLotes';
import { reporteEntradas, reporteMovimientos, reporteSalidas } from './inventario';
import type { ClaveReporte } from './tipos';

export * from './tipos';
export { historialEquipo, reporteHistorialEquipo, TEXTO_EVENTO } from './equiposLotes';
export type { EventoEquipo } from './equiposLotes';

export const armarReporte = (clave: ClaveReporte, p: P, f: F): ModeloReporte => {
  switch (clave) {
    case 'movimientos':
      return reporteMovimientos(p, f);
    case 'entradas':
      return reporteEntradas(p, f);
    case 'salidas':
      return reporteSalidas(p, f);
    case 'equipos':
      return reporteEquipos(p, f);
    case 'lotes':
      return reporteLotes(p, f);
    case 'combustible':
      return reporteCombustible(p, f);
  }
};
