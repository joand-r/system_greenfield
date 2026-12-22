import type { IconType } from 'react-icons';
import { LiaTruckPickupSolid, LiaTractorSolid, LiaGasPumpSolid } from 'react-icons/lia';
import {
  VscHome,
  VscOrganization,
  VscPackage,
  VscArrowSwap,
  VscDeviceMobile,
  VscBroadcast,
  VscChecklist,
  VscFilePdf,
  VscTable,
  VscBeaker,
  VscMap,
  VscSettingsGear,
  VscCreditCard,
  VscAdd,
  VscNotebook,
  VscSync,
  VscBell,
  VscNewFolder,
  VscShield,
  VscAccount,
  VscLock,
  VscKey,
  VscHistory,
  VscDatabase,
  VscTools,
  VscMail,
  VscArrowDown,
  VscArrowUp,
  VscInbox,
  VscSymbolField,
  VscSymbolMisc,
  VscBriefcase,
  VscFile,
  VscBook,
  VscVerified,
  VscNote,
  VscTag,
  VscGraph,
} from 'react-icons/vsc';
import { GRUPOS_GESTION } from './gestion';

/** Posición del menú (el menú ya no se arrastra: en pantalla grande va a la izquierda y en celular arriba) */
export type Dock = 'left' | 'right' | 'top';

export type { IconType };

/** Una pantalla de la lista propia de un módulo (la que aparece pegada al menú principal) */
export interface SeccionMenu {
  title: string;
  path: string;
  icon: IconType;
  description?: string;
  /** Clave de la matriz de permisos que da acceso (ver config/accesos.ts → tieneAcceso) */
  clave: string;
  /** Título que agrupa varias secciones en la lista (solo Gestión lo usa) */
  grupo?: string;
  /** Atajo a otro módulo (p. ej. "Configuración" lleva a Gestión): se marca con una flecha y no cuenta para saber en qué módulo estás */
  atajo?: boolean;
}

/** Último elemento de la lista de un módulo: lleva a su grupo en Gestión (catálogos y datos base) */
const atajoConfiguracion = (grupo: string): SeccionMenu => {
  const g = GRUPOS_GESTION.find((x) => x.clave === grupo)!;
  return { title: 'Configuración', path: `/admin/gestion/${g.secciones[0].slug}`, icon: VscSettingsGear, clave: `gestion_grupo:${grupo}`, atajo: true, description: `Catálogos y datos base de ${g.titulo}, en Gestión.` };
};

export interface ModuleItem {
  key: string;
  title: string;
  /** Nombre corto para la barra principal angosta */
  corto: string;
  description: string;
  icon: IconType;
  /** Otras rutas que también pertenecen a este módulo (para marcarlo como activo) */
  rutas?: string[];
  /** Solo lo ve el superadministrador */
  soloAdmin?: boolean;
  secciones: SeccionMenu[];
}

/**
 * Módulos del sistema. Todos funcionan igual que "Gestión": al elegir uno en el menú principal,
 * su lista propia de pantallas aparece pegada a él.
 */
export const modules: ModuleItem[] = [
  {
    key: 'panel',
    title: 'Panel',
    corto: 'Panel',
    description: 'Vista general de Activos, Líneas Telefónicas, Vehículos y Trials.',
    icon: VscHome,
    secciones: [
      { title: 'Panel general', path: '/admin/panel', icon: VscHome, clave: 'panel', description: 'Elige un módulo y explóralo.' },
    ],
  },
  {
    key: 'activos',
    title: 'Activos',
    corto: 'Activos',
    description: 'Inventario de activos fijos y menores y su historial de movimientos.',
    icon: VscPackage,
    secciones: [
      { title: 'Inventario de activos', path: '/admin/activos', icon: VscPackage, clave: 'activos' },
      { title: 'Historial de movimientos', path: '/admin/movimientos', icon: VscArrowSwap, clave: 'movimientos' },
      atajoConfiguracion('activos'),
    ],
  },
  {
    key: 'lineas',
    title: 'Líneas Telefónicas',
    corto: 'Líneas',
    description: 'Líneas, celulares, planes y telefonías.',
    icon: VscDeviceMobile,
    secciones: [
      { title: 'Líneas', path: '/admin/lineas', icon: VscDeviceMobile, clave: 'lineas' },
      { title: 'Celulares', path: '/admin/lineas/celulares', icon: VscMail, clave: 'celulares' },
      { title: 'Planes', path: '/admin/lineas/planes', icon: VscChecklist, clave: 'lineas' },
      { title: 'Telefonías', path: '/admin/lineas/telefonias', icon: VscBroadcast, clave: 'lineas' },
      atajoConfiguracion('telefonia'),
    ],
  },
  {
    key: 'vehiculos',
    title: 'Vehículos',
    corto: 'Vehículos',
    description: 'Control de la flota, la información de cada vehículo y tu vehículo asignado.',
    icon: LiaTruckPickupSolid,
    rutas: ['/admin/panel/vehiculos'],
    secciones: [
      { title: 'Inicio', path: '/admin/panel/vehiculos', icon: VscHome, clave: 'vehiculos_grupo', description: 'Dashboard de la flota: gasto en mantenimiento, taller y alertas.' },
      { title: 'Control Vehicular', path: '/admin/panel/vehiculos/control', icon: LiaTruckPickupSolid, clave: 'vehiculos', description: 'Actas de entrega, bajas, préstamos, revisiones, mantenimientos, siniestros y solicitudes.' },
      { title: 'Control General', path: '/admin/panel/vehiculos/control-general', icon: VscTable, clave: 'vehiculos', description: 'Todas las camionetas y todos sus eventos en una tabla, con filtros y reporte en PDF.' },
      { title: 'Solicitudes', path: '/admin/panel/vehiculos/control/solicitudes', icon: VscTools, clave: 'vehiculos', description: 'Solicitudes de mantenimiento de la flota.' },
      { title: 'Información Vehicular', path: '/admin/panel/vehiculos/info', icon: VscFilePdf, clave: 'vehiculos_info', description: 'Documentos de cada vehículo: SOAT, seguro, inspección y más, con sus vencimientos.' },
      { title: 'Mi Vehículo', path: '/admin/panel/mi-vehiculo', icon: LiaTruckPickupSolid, clave: 'mi_vehiculo', description: 'Tu vehículo asignado y tus solicitudes de mantenimiento.' },
      atajoConfiguracion('vehiculos'),
    ],
  },
  {
    key: 'caja_chica',
    title: 'Caja chica',
    corto: 'Caja chica',
    description: 'Gastos de tus cajas chicas, su saldo y el reporte en PDF.',
    icon: VscCreditCard,
    secciones: [
      { title: 'Inicio', path: '/admin/caja-chica', icon: VscHome, clave: 'caja_grupo' },
      { title: 'Registrar gasto', path: '/admin/caja-chica/registrar', icon: VscAdd, clave: 'caja_chica' },
      { title: 'Ver Caja Chica', path: '/admin/caja-chica/ver', icon: VscNotebook, clave: 'caja_ver_grupo' },
      { title: 'Reposición', path: '/admin/caja-chica/reposicion', icon: VscSync, clave: 'caja_reposicion' },
      { title: 'Alertas', path: '/admin/caja-chica/alertas', icon: VscBell, clave: 'caja_alertas' },
      atajoConfiguracion('caja_chica'),
    ],
  },
  {
    key: 'propiedades',
    title: 'Propiedades',
    corto: 'Propiedades',
    description: 'Inventario, equipos, combustible y lotes de cada propiedad.',
    icon: LiaTractorSolid,
    secciones: [
      { title: 'Inicio', path: '/admin/propiedades', icon: VscHome, clave: 'prop_grupo', description: 'Cifras clave y alertas de tus propiedades.' },
      { title: 'Inventario', path: '/admin/propiedades/inventario', icon: VscPackage, clave: 'prop_inventario', grupo: 'Inventario', description: 'Existencias por depósito y alertas de stock mínimo.' },
      { title: 'Ítems', path: '/admin/propiedades/items', icon: VscSymbolMisc, clave: 'prop_inventario', grupo: 'Inventario', description: 'Consumibles y herramientas que manejas.' },
      { title: 'Depósitos', path: '/admin/propiedades/depositos', icon: VscDatabase, clave: 'prop_inventario', grupo: 'Inventario', description: 'Almacenes, talleres y tanques.' },
      { title: 'Entradas', path: '/admin/propiedades/entradas', icon: VscArrowDown, clave: 'prop_inventario', grupo: 'Inventario', description: 'Compras e ingresos de mercadería.' },
      { title: 'Salidas', path: '/admin/propiedades/salidas', icon: VscArrowUp, clave: 'prop_inventario', grupo: 'Inventario', description: 'Entregas a personas, equipos y lotes.' },
      { title: 'Traspasos', path: '/admin/propiedades/traspasos', icon: VscArrowSwap, clave: 'prop_inventario', grupo: 'Inventario', description: 'Mover mercadería entre depósitos.' },
      { title: 'Control de stock', path: '/admin/propiedades/ajustes', icon: VscChecklist, clave: 'prop_inventario', grupo: 'Inventario', description: 'Contar, ajustar y registrar daños.' },
      { title: 'Solicitud de insumos', path: '/admin/propiedades/pedidos', icon: VscInbox, clave: 'prop_pedidos', grupo: 'Pedidos', description: 'Pide insumos; se aprueban y el almacén los entrega.' },
      { title: 'Equipos 1', path: '/admin/propiedades/equipos', icon: LiaTractorSolid, clave: 'prop_equipos', grupo: 'Maquinaria', description: 'Maquinaria y vehículos de campo, con su hoja de vida.' },
      { title: 'Equipos 2', path: '/admin/propiedades/equipos-2', icon: LiaTruckPickupSolid, clave: 'prop_equipos', grupo: 'Maquinaria', description: 'Tarjetas grandes: foto, tanque y acceso rápido a cada apartado.' },
      { title: 'Mantenimiento', path: '/admin/propiedades/mantenimiento', icon: VscTools, clave: 'prop_equipos', grupo: 'Maquinaria', description: 'Qué le toca a cada equipo; registrar mantenimientos.' },
      { title: 'Combustible', path: '/admin/propiedades/combustible', icon: LiaGasPumpSolid, clave: 'prop_combustible', grupo: 'Maquinaria', description: 'Tanques y cargas a los equipos.' },
      { title: 'Lotes', path: '/admin/propiedades/lotes', icon: VscSymbolField, clave: 'prop_lotes', grupo: 'Campo', description: 'Lotes y sublotes, cultivo por campaña y gasto por lote.' },
      atajoConfiguracion('propiedades'),
    ],
  },
  {
    key: 'trials',
    title: 'Trials',
    corto: 'Trials',
    description: 'Mapa del center, lotes, parcelas y campañas.',
    icon: VscBeaker,
    secciones: [
      { title: 'Mapa del center', path: '/admin/trials', icon: VscMap, clave: 'trials', description: 'El center con sus lotes y parcelas; toca un lote para ver sus datos.' },
      { title: 'Configuración', path: '/admin/trials/configuracion', icon: VscSettingsGear, clave: 'trials_config', description: 'Campañas, imagen del center, lotes, franjas y fases.' },
    ],
  },
  {
    key: 'patrimonio',
    title: 'Patrimonio',
    corto: 'Patrimonio',
    description: 'Inmuebles, avalúos, padrones, licencias, contratos de alquiler y marcas registradas, con sus vencimientos.',
    icon: VscBriefcase,
    // Por ahora es solo diseño con datos de ejemplo: lo ve únicamente el administrador
    soloAdmin: true,
    secciones: [
      { title: 'Inicio', path: '/admin/patrimonio', icon: VscHome, clave: '', description: 'Qué vence, qué falta y cómo está cada documentación.' },
      { title: 'Todos los documentos', path: '/admin/patrimonio/documentos', icon: VscFile, clave: '', description: 'La lista completa, con filtros por estado.' },
      { title: 'Padrones', path: '/admin/patrimonio/padrones', icon: VscBook, clave: '', grupo: 'Documentación', description: 'Registros del SENASAG.' },
      { title: 'Licencias', path: '/admin/patrimonio/licencias', icon: VscVerified, clave: '', grupo: 'Documentación', description: 'Funcionamiento, ambientales y sanitarias.' },
      { title: 'Contratos de alquiler', path: '/admin/patrimonio/contratos', icon: VscNote, clave: '', grupo: 'Documentación', description: 'Oficinas, terrenos y depósitos.' },
      { title: 'Avalúos', path: '/admin/patrimonio/avaluos', icon: VscGraph, clave: '', grupo: 'Documentación', description: 'Por inmueble, con su historial.' },
      { title: 'Marcas registradas', path: '/admin/patrimonio/marcas', icon: VscTag, clave: '', grupo: 'Documentación', description: 'Marcas, logotipos y etiquetas.' },
    ],
  },
  {
    key: 'gestion',
    title: 'Gestión',
    corto: 'Gestión',
    description: 'Catálogos y datos base de cada módulo: marcas, proveedores, personal, talleres, planes y más.',
    icon: VscSettingsGear,
    // Una sección por cada CRUD, agrupadas por el módulo al que pertenecen (ver config/gestion.ts)
    secciones: GRUPOS_GESTION.flatMap((g) =>
      g.secciones.map((s) => ({ title: s.titulo, path: `/admin/gestion/${s.slug}`, icon: s.icono, clave: s.permiso, grupo: g.titulo })),
    ),
  },
  {
    key: 'superadmin',
    title: 'Administración',
    corto: 'Administración',
    description: 'Usuarios, permisos por módulo, bitácora de auditoría y copias de seguridad.',
    icon: VscShield,
    soloAdmin: true,
    secciones: [
      { title: 'Usuarios', path: '/admin/superadmin/usuarios', icon: VscAccount, clave: '', grupo: 'Usuarios y permisos', description: 'Credenciales y roles.' },
      { title: 'Permisos por rol', path: '/admin/superadmin/permisos-roles', icon: VscLock, clave: '', grupo: 'Usuarios y permisos', description: 'Qué módulos ve cada rol.' },
      { title: 'Permisos por usuario', path: '/admin/superadmin/permisos-usuarios', icon: VscKey, clave: '', grupo: 'Usuarios y permisos', description: 'Excepciones de una persona sobre lo que dice su rol.' },
      { title: 'Bitácora de auditoría', path: '/admin/superadmin/bitacora', icon: VscHistory, clave: '', grupo: 'Sistema', description: 'Quién hizo qué y cuándo.' },
      { title: 'Copias de seguridad', path: '/admin/superadmin/backups', icon: VscDatabase, clave: '', grupo: 'Sistema', description: 'Esquema y tamaño de la base de datos.' },
    ],
  },
];
