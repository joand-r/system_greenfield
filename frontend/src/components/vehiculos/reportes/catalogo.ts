import { VscTable } from 'react-icons/vsc';
import type { IconType } from 'react-icons';

export interface ReporteInfo {
  clave: string;
  label: string;
  icono: IconType;
  ruta: string;
}

/** Los reportes de Control Vehicular. Un reporte nuevo es una fila más aquí y su página. */
export const REPORTES: ReporteInfo[] = [
  { clave: 'detalle-camionetas', label: 'Detalles de camionetas', icono: VscTable, ruta: '/admin/panel/vehiculos/control/reportes/detalle-camionetas' },
];
