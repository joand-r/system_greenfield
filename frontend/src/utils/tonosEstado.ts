import type { TonoFila } from '../components/ui/TablaDatos';

export const tonoEstadoActivo = (estado?: string | null): TonoFila => {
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
    case 'EXTRAVIADO':
      return 'peligro';
    case 'MANTENIMIENTO':
    case 'DONADO':
      return 'primario';
    default:
      return 'neutro';
  }
};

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
