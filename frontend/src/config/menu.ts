import { LiaTruckPickupSolid } from 'react-icons/lia';
import {
  VscPackage,
  VscHome,
  VscDeviceMobile,
  VscArrowSwap,
  VscSettingsGear,
  VscTag,
  VscOrganization,
  VscLocation,
  VscExtensions,
  VscTools,
  VscBriefcase,
  VscFilePdf,
  VscBeaker,
  VscMap,
  VscAccount,
  VscKey,
} from 'react-icons/vsc';

/** Posición del menú flotante */
export type Dock = 'left' | 'right' | 'top';

export type IconType = typeof VscPackage;

export interface SubItem {
  title: string;
  path: string;
  icon: IconType;
  description?: string;
}

export interface ModuleItem {
  key: string;
  title: string;
  description: string;
  icon: IconType;
  path?: string;
  children?: SubItem[];
}

// Módulos del sistema. "Gestión" agrupa los catálogos compartidos.
export const modules: ModuleItem[] = [
  {
    key: 'panel',
    title: 'Panel',
    description: 'Vista general de Activos, Líneas Telefónicas y Control Vehicular.',
    icon: VscHome,
    path: '/admin/panel',
  },
  {
    key: 'activos',
    title: 'Activos',
    description: 'Inventario de activos fijos y menores y su historial de movimientos.',
    icon: VscPackage,
    children: [
      { title: 'Inventario de activos', path: '/admin/activos', icon: VscPackage },
      { title: 'Historial de Movimientos', path: '/admin/movimientos', icon: VscArrowSwap },
    ],
  },
  {
    key: 'lineas',
    title: 'Líneas Telefónicas',
    description: 'Líneas, planes, telefonías, celulares y personal asignado.',
    icon: VscDeviceMobile,
    path: '/admin/lineas',
  },
  {
    key: 'vehiculos',
    title: 'Vehículos',
    description: 'Control de la flota y la información de cada vehículo.',
    icon: LiaTruckPickupSolid,
    path: '/admin/panel/vehiculos',
    children: [
      { title: 'Control Vehicular', path: '/admin/panel/vehiculos/control', icon: LiaTruckPickupSolid, description: 'Actas de entrega, bajas, préstamos, revisiones, mantenimientos, siniestros y solicitudes.' },
      { title: 'Información Vehicular', path: '/admin/panel/vehiculos/info', icon: VscFilePdf, description: 'Documentos de cada vehículo: SOAT, seguro, inspección y más, con sus vencimientos.' },
    ],
  },
  {
    key: 'mi_vehiculo',
    title: 'Mi Vehículo',
    description: 'Tu vehículo asignado y tus solicitudes de mantenimiento.',
    icon: LiaTruckPickupSolid,
    path: '/admin/panel/mi-vehiculo',
  },
  {
    key: 'trials',
    title: 'Trials',
    description: 'Mapa del center, lotes, parcelas y campañas.',
    icon: VscBeaker,
    path: '/admin/trials',
    children: [
      { title: 'Mapa del center', path: '/admin/trials', icon: VscMap, description: 'El center con sus lotes y parcelas; toca un lote para ver sus datos.' },
      { title: 'Configuración', path: '/admin/trials/configuracion', icon: VscSettingsGear, description: 'Campañas, imagen del center, lotes, franjas y fases (administrador).' },
    ],
  },
  {
    key: 'gestion',
    title: 'Gestión',
    description: 'Catálogos compartidos por todos los módulos.',
    icon: VscSettingsGear,
    children: [
      { title: 'Marcas', path: '/admin/marcas', icon: VscTag },
      { title: 'Proveedores', path: '/admin/proveedores', icon: VscOrganization },
      { title: 'Clientes', path: '/admin/clientes', icon: VscAccount, description: 'Clientes y empresas que usan varios módulos.' },
      { title: 'Personal', path: '/admin/personal', icon: VscOrganization, description: 'Colaboradores: C.I., cargo y zona. Reciben líneas, vehículos y actas.' },
      { title: 'Usuarios comerciales', path: '/admin/usuarios-comerciales', icon: VscKey, description: 'Ver los usuarios comerciales, restablecer su PIN y desbloquearlos.' },
      { title: 'Departamentos y cargos', path: '/admin/departamentos', icon: VscOrganization, description: 'Áreas de la empresa y los cargos disponibles de cada una.' },
      { title: 'Lugares', path: '/admin/lugares', icon: VscLocation },
      { title: 'Accesorios', path: '/admin/accesorios', icon: VscExtensions },
      { title: 'Tipos de mantenimiento', path: '/admin/tipos-mantenimiento', icon: VscTools },
      { title: 'Talleres', path: '/admin/talleres', icon: VscBriefcase },
    ],
  },
];

