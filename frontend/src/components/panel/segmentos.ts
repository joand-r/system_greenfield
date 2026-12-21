import { VscBeaker, VscPackage, VscSymbolMisc } from 'react-icons/vsc';
import { LiaTruckPickupSolid } from 'react-icons/lia';
import { Segmento, SegmentoKey } from './panel.types';

export const SEGMENTOS: Segmento[] = [
  {
    key: 'activos',
    titulo: 'Activos',
    descripcion: 'Inventario de activos fijos y menores, por lugar',
    icono: VscPackage,
    rutaGestion: '/admin/activos',
    gradiente: 'bg-gradient-to-br from-primary to-[#0b1f17]',
    agrupaPor: 'Lugares',
  },
  {
    key: 'lineas',
    titulo: 'Líneas Telefónicas',
    descripcion: 'Líneas y teléfonos de la empresa, por plan',
    icono: VscSymbolMisc,
    rutaGestion: '/admin/lineas',
    gradiente: 'bg-gradient-to-br from-[#0f5a3c] to-[#10181a]',
    agrupaPor: 'Planes',
  },
  {
    key: 'vehiculos',
    titulo: 'Vehículos',
    descripcion: 'Control de la flota e información de cada vehículo',
    icono: LiaTruckPickupSolid,
    gradiente: 'bg-gradient-to-br from-[#26352f] to-[#0b1411]',
    agrupaPor: 'Lugares',
  },
  {
    key: 'trials',
    titulo: 'Trials',
    descripcion: 'Mapa del center: lotes, parcelas y campañas',
    icono: VscBeaker,
    gradiente: 'bg-gradient-to-br from-[#0f5a3c] to-[#0b1411]',
    agrupaPor: 'Lugares',
  },
];

export const getSegmento = (key?: string): Segmento | undefined => SEGMENTOS.find((s) => s.key === (key as SegmentoKey));

export const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');

export const claseEstado = (estado?: string | null) => {
  switch ((estado || '').toUpperCase()) {
    case 'DISPONIBLE':
    case 'NUEVO':
    case 'REPARADO':
      return 'bg-emerald-500/25 text-emerald-200';
    case 'ACTIVA':
    case 'ACTIVO':
    case 'ASIGNADO':
    case 'USADO':
      return 'bg-sky-500/25 text-sky-200';
    case 'BAJA':
    case 'DANADO':
    case 'DESHABILITADO':
      return 'bg-red-500/25 text-red-200';
    default:
      return 'bg-white/15 text-white';
  }
};

/** Estado sobre una superficie normal (tarjeta sin foto): legible en modo claro y oscuro */
export const claseEstadoSuperficie = (estado?: string | null) => {
  switch ((estado || '').toUpperCase()) {
    case 'DISPONIBLE':
    case 'NUEVO':
    case 'REPARADO':
      return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/25 dark:text-emerald-200';
    case 'ACTIVA':
    case 'ACTIVO':
    case 'ASIGNADO':
    case 'USADO':
      return 'bg-sky-100 text-sky-800 dark:bg-sky-500/25 dark:text-sky-200';
    case 'BAJA':
    case 'DANADO':
    case 'DESHABILITADO':
      return 'bg-red-100 text-red-800 dark:bg-red-500/25 dark:text-red-200';
    default:
      return 'bg-black/10 text-black/80 dark:bg-white/15 dark:text-white';
  }
};
