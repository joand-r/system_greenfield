import { LiaTruckPickupSolid } from 'react-icons/lia';
import type { IconType } from 'react-icons';

/**
 * Dashboards del sistema. Cada uno es un permiso propio en la matriz (tabla `modulo`, clave `dashboard_*`):
 * para agregar uno nuevo se suma una fila acá, su página y su permiso en una migración.
 */
export interface DashboardItem {
  clave: string;
  titulo: string;
  descripcion: string;
  ruta: string;
  icon: IconType;
}

export const DASHBOARDS: DashboardItem[] = [
  {
    clave: 'dashboard_vehiculos',
    titulo: 'Vehículos',
    descripcion: 'Cuánto se gasta en mantenimiento, cada cuánto entran al taller, alertas y estado de la flota.',
    ruta: '/admin/dashboard/vehiculos',
    icon: LiaTruckPickupSolid,
  },
];
