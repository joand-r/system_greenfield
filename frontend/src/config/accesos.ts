import { DASHBOARDS } from './dashboards';
import { SECCIONES_GESTION } from './gestion';

/** Relación entre rutas del sistema y la clave de módulo de la matriz de permisos (tabla `modulo`). */
export const RUTA_MODULO: { prefijo: string; clave: string }[] = [
  { prefijo: '/admin/dashboard/vehiculos', clave: 'dashboard_vehiculos' },
  // La pantalla "Dashboard" (elige entre los dashboards) se abre con cualquiera de los permisos dashboard_*
  { prefijo: '/admin/dashboard', clave: 'dashboard_grupo' },
  // La pantalla "Gestión" se abre con el permiso de cualquiera de sus catálogos (cada sección se revisa dentro)
  { prefijo: '/admin/gestion', clave: 'gestion_grupo' },
  { prefijo: '/admin/panel/mi-vehiculo', clave: 'mi_vehiculo' },
  { prefijo: '/admin/panel/vehiculos/info', clave: 'vehiculos_info' },
  { prefijo: '/admin/panel/vehiculos/control', clave: 'vehiculos' },
  // La pantalla "Vehículos" (elige entre Control e Información) se abre con cualquiera de los dos permisos
  { prefijo: '/admin/panel/vehiculos', clave: 'vehiculos_grupo' },
  { prefijo: '/admin/panel/activos', clave: 'activos' },
  { prefijo: '/admin/panel/lineas', clave: 'lineas' },
  { prefijo: '/admin/panel', clave: 'panel' },
  { prefijo: '/admin/activos', clave: 'activos' },
  { prefijo: '/admin/lineas', clave: 'lineas' },
  { prefijo: '/admin/movimientos', clave: 'movimientos' },
  { prefijo: '/admin/marcas', clave: 'marcas' },
  { prefijo: '/admin/accesorios', clave: 'accesorios' },
  { prefijo: '/admin/tipos-mantenimiento', clave: 'tipos_mantenimiento' },
  { prefijo: '/admin/talleres', clave: 'talleres' },
  { prefijo: '/admin/proveedores', clave: 'proveedores' },
  // Personal es un catálogo de Gestión; se administra con el mismo permiso que Líneas (ahí nació)
  { prefijo: '/admin/personal', clave: 'lineas' },
  { prefijo: '/admin/departamentos', clave: 'lineas' },
  { prefijo: '/admin/lugares', clave: 'lugares' },
  // Trials: la configuración (imagen, lotes, fases, campañas) es del administrador
  { prefijo: '/admin/trials/configuracion', clave: 'trials_config' },
  { prefijo: '/admin/clientes', clave: 'clientes' },
  { prefijo: '/admin/usuarios-comerciales', clave: 'usuarios_comerciales' },
  { prefijo: '/admin/trials', clave: 'trials' },
];

/** Orden en que se busca a dónde mandar al usuario cuando entra a una ruta que no puede ver */
export const RUTAS_INICIO: { clave: string; ruta: string }[] = [
  { clave: 'panel', ruta: '/admin/panel' },
  { clave: 'activos', ruta: '/admin/activos' },
  { clave: 'lineas', ruta: '/admin/lineas' },
  { clave: 'movimientos', ruta: '/admin/movimientos' },
  { clave: 'vehiculos', ruta: '/admin/panel/vehiculos/control' },
  { clave: 'vehiculos_info', ruta: '/admin/panel/vehiculos/info' },
  { clave: 'mi_vehiculo', ruta: '/admin/panel/mi-vehiculo' },
  { clave: 'marcas', ruta: '/admin/marcas' },
  { clave: 'proveedores', ruta: '/admin/proveedores' },
  { clave: 'lugares', ruta: '/admin/lugares' },
  { clave: 'accesorios', ruta: '/admin/accesorios' },
  { clave: 'tipos_mantenimiento', ruta: '/admin/tipos-mantenimiento' },
  { clave: 'talleres', ruta: '/admin/talleres' },
  { clave: 'dashboard_vehiculos', ruta: '/admin/dashboard/vehiculos' },
  { clave: 'trials', ruta: '/admin/trials' },
  { clave: 'usuarios_comerciales', ruta: '/admin/usuarios-comerciales' },
];

/** ¿Tiene acceso a esa clave? ("vehiculos_grupo" se cumple con Control o con Información) */
export const tieneAcceso = (tiene: (clave: string) => boolean, clave: string): boolean =>
  clave === 'vehiculos_grupo'
    ? tiene('vehiculos') || tiene('vehiculos_info')
    : clave === 'dashboard_grupo'
      ? DASHBOARDS.some((d) => tiene(d.clave))
      : clave === 'gestion_grupo'
        ? SECCIONES_GESTION.some((g) => tiene(g.permiso))
        : tiene(clave);

export const claveDeRuta = (pathname: string): string | null => {
  const p = pathname.replace(/\/+$/, '');
  const hit = RUTA_MODULO.find((r) => p === r.prefijo || p.startsWith(r.prefijo + '/'));
  return hit ? hit.clave : null;
};

export const primeraRutaPermitida = (tiene: (clave: string) => boolean, esAdmin: boolean): string | null => {
  const hit = RUTAS_INICIO.find((r) => tiene(r.clave));
  if (hit) return hit.ruta;
  return esAdmin ? '/admin/superadmin' : null;
};
