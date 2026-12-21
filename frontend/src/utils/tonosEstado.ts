import type { TonoFila } from '../components/ui/TablaDatos';

/** Color de la barra lateral y la insignia según el estado de un activo o movimiento. */
export const tonoEstadoActivo = (estado?: string): TonoFila => {
  switch ((estado || '').toUpperCase()) {
    case 'DISPONIBLE':
    case 'ASIGNADO':
      return 'ok';
    case 'REPARADO':
      return 'violeta';
    case 'NUEVO':
      return 'info';
    case 'DESUSO':
    case 'VENDIDO':
    case 'TRANSFERIR':
      return 'aviso';
    case 'BAJA':
    case 'DANADO':
      return 'peligro';
    case 'MANTENIMIENTO':
    case 'DONADO':
      return 'primario';
    default:
      return 'neutro';
  }
};

/** Estado operativo de un celular. */
export const tonoEstadoCelular = (estado?: string): TonoFila => {
  switch (estado) {
    case 'DISPONIBLE':
      return 'ok';
    case 'ACTIVO':
      return 'info';
    case 'BAJA':
      return 'peligro';
    case 'DESHABILITADO':
      return 'aviso';
    default:
      return 'neutro';
  }
};

/** Estado de una línea telefónica. */
export const tonoEstadoLinea = (estado?: string): TonoFila => {
  switch (estado) {
    case 'ACTIVA':
      return 'ok';
    case 'DISPONIBLE':
      return 'info';
    case 'BAJA':
      return 'peligro';
    default:
      return 'neutro';
  }
};
