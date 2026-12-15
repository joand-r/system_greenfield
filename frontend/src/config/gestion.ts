import type { IconType } from 'react-icons';
import {
  VscOrganization,
  VscPackage,
  VscDeviceMobile,
  VscTag,
  VscLocation,
  VscExtensions,
  VscTools,
  VscBriefcase,
  VscAccount,
  VscKey,
  VscChecklist,
  VscBroadcast,
  VscCreditCard,
  VscSymbolField,
} from 'react-icons/vsc';
import { LiaTruckPickupSolid, LiaTractorSolid } from 'react-icons/lia';

/** Un CRUD básico de la página Gestión */
export interface SeccionGestion {
  /** Va en la dirección: /admin/gestion/<slug> */
  slug: string;
  titulo: string;
  icono: IconType;
  /** Clave de la matriz de permisos que da acceso */
  permiso: string;
}

/** Los CRUDs se agrupan por el módulo al que pertenecen */
export interface GrupoGestion {
  clave: string;
  titulo: string;
  icono: IconType;
  secciones: SeccionGestion[];
}

export const GRUPOS_GESTION: GrupoGestion[] = [
  {
    clave: 'organizacion',
    titulo: 'Organización',
    icono: VscOrganization,
    secciones: [
      { slug: 'personal', titulo: 'Personal', icono: VscOrganization, permiso: 'lineas' },
      { slug: 'departamentos', titulo: 'Departamentos y cargos', icono: VscOrganization, permiso: 'lineas' },
      { slug: 'clientes', titulo: 'Clientes', icono: VscAccount, permiso: 'clientes' },
      { slug: 'usuarios-comerciales', titulo: 'Usuarios comerciales', icono: VscKey, permiso: 'usuarios_comerciales' },
    ],
  },
  {
    clave: 'activos',
    titulo: 'Activos',
    icono: VscPackage,
    secciones: [
      { slug: 'marcas', titulo: 'Marcas', icono: VscTag, permiso: 'marcas' },
      { slug: 'proveedores', titulo: 'Proveedores', icono: VscOrganization, permiso: 'proveedores' },
      { slug: 'lugares', titulo: 'Lugares', icono: VscLocation, permiso: 'lugares' },
    ],
  },
  {
    clave: 'vehiculos',
    titulo: 'Vehículos',
    icono: LiaTruckPickupSolid,
    secciones: [
      { slug: 'accesorios', titulo: 'Accesorios', icono: VscExtensions, permiso: 'accesorios' },
      { slug: 'tipos-mantenimiento', titulo: 'Tipos de mantenimiento', icono: VscTools, permiso: 'tipos_mantenimiento' },
      { slug: 'talleres', titulo: 'Talleres', icono: VscBriefcase, permiso: 'talleres' },
    ],
  },
  {
    clave: 'caja_chica',
    titulo: 'Caja chica',
    icono: VscCreditCard,
    secciones: [
      { slug: 'cajas-chicas', titulo: 'Cajas chicas', icono: VscCreditCard, permiso: 'caja_config' },
      { slug: 'tipos-gasto', titulo: 'Tipos de gasto', icono: VscChecklist, permiso: 'caja_config' },
    ],
  },
  {
    clave: 'propiedades',
    titulo: 'Propiedades',
    icono: LiaTractorSolid,
    secciones: [
      { slug: 'listas-propiedades', titulo: 'Listas de valores', icono: VscChecklist, permiso: 'prop_config' },
      { slug: 'personal-propiedades', titulo: 'Personal por propiedad', icono: VscOrganization, permiso: 'prop_config' },
      { slug: 'campanas', titulo: 'Campañas', icono: VscSymbolField, permiso: 'prop_config' },
    ],
  },
  {
    clave: 'telefonia',
    titulo: 'Telefonía',
    icono: VscDeviceMobile,
    secciones: [
      { slug: 'planes', titulo: 'Planes', icono: VscChecklist, permiso: 'lineas' },
      { slug: 'telefonias', titulo: 'Telefonías', icono: VscBroadcast, permiso: 'lineas' },
    ],
  },
];

export const SECCIONES_GESTION: SeccionGestion[] = GRUPOS_GESTION.flatMap((g) => g.secciones);
