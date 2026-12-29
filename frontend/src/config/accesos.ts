import { GRUPOS_GESTION, SECCIONES_GESTION } from './gestion';

export const RUTA_MODULO: { prefijo: string; clave: string }[] = [
  { prefijo: '/admin/gestion', clave: 'gestion_grupo' },
  { prefijo: '/admin/caja-chica/reposicion', clave: 'caja_reposicion' },
  { prefijo: '/admin/caja-chica/alertas', clave: 'caja_alertas' },
  { prefijo: '/admin/caja-chica/cajas', clave: 'caja_config' },
  { prefijo: '/admin/caja-chica/registrar', clave: 'caja_chica' },
  { prefijo: '/admin/caja-chica/ver', clave: 'caja_ver_grupo' },
  { prefijo: '/admin/caja-chica', clave: 'caja_grupo' },
  { prefijo: '/admin/propiedades/configuracion', clave: 'prop_config' },
  { prefijo: '/admin/propiedades/bitacora', clave: 'prop_bitacora' },
  { prefijo: '/admin/propiedades/reportes', clave: 'prop_reportes' },
  { prefijo: '/admin/propiedades/lotes', clave: 'prop_lotes' },
  { prefijo: '/admin/propiedades/combustible', clave: 'prop_combustible' },
  { prefijo: '/admin/propiedades/equipos', clave: 'prop_equipos' },
  { prefijo: '/admin/propiedades/equipos-2', clave: 'prop_equipos' },
  { prefijo: '/admin/propiedades/mantenimiento', clave: 'prop_equipos' },
  { prefijo: '/admin/propiedades/solicitudes/bandeja', clave: 'prop_solicitudes_aprobar' },
  { prefijo: '/admin/propiedades/solicitudes', clave: 'prop_solicitudes' },
  { prefijo: '/admin/propiedades/inventario', clave: 'prop_inventario' },
  { prefijo: '/admin/propiedades/items', clave: 'prop_inventario' },
  { prefijo: '/admin/propiedades/depositos', clave: 'prop_inventario' },
  { prefijo: '/admin/propiedades/entradas', clave: 'prop_inventario' },
  { prefijo: '/admin/propiedades/salidas', clave: 'prop_inventario' },
  { prefijo: '/admin/propiedades/traspasos', clave: 'prop_inventario' },
  { prefijo: '/admin/propiedades/ajustes', clave: 'prop_control_stock' },
  { prefijo: '/admin/propiedades', clave: 'prop_grupo' },
  { prefijo: '/admin/recepcion/documentos', clave: 'rec_documentos' },
  { prefijo: '/admin/recepcion/inventario', clave: 'rec_inventario' },
  { prefijo: '/admin/recepcion/reportes', clave: 'rec_reportes' },
  { prefijo: '/admin/recepcion/contactos', clave: 'rec_contactos' },
  { prefijo: '/admin/recepcion/personal', clave: 'rec_personal' },
  { prefijo: '/admin/recepcion', clave: 'rec_grupo' },
  { prefijo: '/admin/panel/mi-vehiculo', clave: 'mi_vehiculo' },
  { prefijo: '/admin/panel/vehiculos/info', clave: 'vehiculos_info' },
  { prefijo: '/admin/panel/vehiculos/control/baja', clave: 'vehiculos_anular' },
  { prefijo: '/admin/panel/vehiculos/control/entrega', clave: 'vehiculos_registrar' },
  { prefijo: '/admin/panel/vehiculos/control/registrar', clave: 'vehiculos_registrar' },
  { prefijo: '/admin/panel/vehiculos/control/incidencia', clave: 'vehiculos_registrar' },
  { prefijo: '/admin/panel/vehiculos/control/mantenimiento/nuevo', clave: 'vehiculos_registrar' },
  { prefijo: '/admin/panel/vehiculos/control', clave: 'vehiculos' },
  { prefijo: '/admin/panel/vehiculos/alertas', clave: 'vehiculos' },
  { prefijo: '/admin/panel/vehiculos/kilometraje', clave: 'vehiculos' },
  { prefijo: '/admin/panel/vehiculos/reportes', clave: 'vehiculos' },
  { prefijo: '/admin/panel/vehiculos', clave: 'vehiculos_grupo' },
  { prefijo: '/admin/panel/activos', clave: 'activos' },
  { prefijo: '/admin/panel/lineas', clave: 'lineas' },
  { prefijo: '/admin/panel', clave: 'panel' },
  { prefijo: '/admin/activos/inicio', clave: 'activos_grupo' },
  { prefijo: '/admin/activos/reportes', clave: 'activos_reportes' },
  { prefijo: '/admin/activos/registrar', clave: 'activos_registrar' },
  { prefijo: '/admin/activos', clave: 'activos' },
  { prefijo: '/admin/lineas/inicio', clave: 'lineas_grupo' },
  { prefijo: '/admin/lineas/reportes', clave: 'lineas_reportes' },
  { prefijo: '/admin/lineas/registrar', clave: 'lineas_registrar' },
  { prefijo: '/admin/lineas/celulares', clave: 'celulares' },
  { prefijo: '/admin/lineas', clave: 'lineas' },
  { prefijo: '/admin/movimientos/registrar', clave: 'movimientos_registrar' },
  { prefijo: '/admin/movimientos', clave: 'movimientos' },
  { prefijo: '/admin/marcas', clave: 'marcas' },
  { prefijo: '/admin/accesorios', clave: 'accesorios' },
  { prefijo: '/admin/tipos-mantenimiento', clave: 'tipos_mantenimiento' },
  { prefijo: '/admin/talleres', clave: 'talleres' },
  { prefijo: '/admin/proveedores', clave: 'proveedores' },
  { prefijo: '/admin/personal', clave: 'lineas' },
  { prefijo: '/admin/departamentos', clave: 'lineas' },
  { prefijo: '/admin/lugares', clave: 'lugares' },
  { prefijo: '/admin/trials/configuracion', clave: 'trials_config' },
  { prefijo: '/admin/clientes', clave: 'clientes' },
  { prefijo: '/admin/usuarios-comerciales', clave: 'usuarios_comerciales' },
  { prefijo: '/admin/trials', clave: 'trials' },
];

export const RUTAS_INICIO: { clave: string; ruta: string }[] = [
  { clave: 'panel', ruta: '/admin/panel' },
  { clave: 'activos', ruta: '/admin/activos' },
  { clave: 'lineas', ruta: '/admin/lineas' },
  { clave: 'celulares', ruta: '/admin/lineas/celulares' },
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
  { clave: 'dashboard_vehiculos', ruta: '/admin/panel/vehiculos' },
  { clave: 'trials', ruta: '/admin/trials' },
  { clave: 'usuarios_comerciales', ruta: '/admin/usuarios-comerciales' },
  { clave: 'caja_chica', ruta: '/admin/caja-chica' },
  { clave: 'caja_ver', ruta: '/admin/caja-chica' },
  { clave: 'caja_reposicion', ruta: '/admin/caja-chica' },
  { clave: 'caja_alertas', ruta: '/admin/caja-chica' },
  { clave: 'caja_config', ruta: '/admin/caja-chica' },
  { clave: 'prop_inventario', ruta: '/admin/propiedades' },
  { clave: 'prop_equipos', ruta: '/admin/propiedades' },
  { clave: 'prop_combustible', ruta: '/admin/propiedades' },
  { clave: 'prop_lotes', ruta: '/admin/propiedades' },
  { clave: 'prop_config', ruta: '/admin/propiedades' },
  { clave: 'prop_personal', ruta: '/admin/gestion/personal-propiedades' },
  { clave: 'prop_bitacora', ruta: '/admin/propiedades/bitacora' },
  { clave: 'prop_reportes', ruta: '/admin/propiedades/reportes' },
  { clave: 'prop_solicitudes', ruta: '/admin/propiedades/solicitudes' },
  { clave: 'prop_solicitudes_aprobar', ruta: '/admin/propiedades/solicitudes/bandeja' },
  { clave: 'rec_documentos', ruta: '/admin/recepcion/documentos' },
  { clave: 'rec_inventario', ruta: '/admin/recepcion/inventario' },
  { clave: 'rec_contactos', ruta: '/admin/recepcion/contactos' },
  { clave: 'rec_personal', ruta: '/admin/recepcion/personal' },
  { clave: 'rec_reportes', ruta: '/admin/recepcion/reportes' },
];

const CLAVES_PROPIEDADES = [
  'prop_inventario',
  'prop_equipos',
  'prop_combustible',
  'prop_lotes',
  'prop_config',
  'prop_personal',
  'prop_bitacora',
  'prop_reportes',
  'prop_solicitudes',
  'prop_solicitudes_aprobar',
];

const CLAVES_RECEPCION = ['rec_documentos', 'rec_inventario', 'rec_contactos', 'rec_personal', 'rec_reportes'];

export const tieneAcceso = (tiene: (clave: string) => boolean, clave: string): boolean =>
  clave === 'vehiculos_grupo'
    ? tiene('vehiculos') || tiene('vehiculos_info') || tiene('dashboard_vehiculos')
    : clave === 'gestion_grupo'
      ? SECCIONES_GESTION.some((g) => tiene(g.permiso))
      : clave.startsWith('gestion_grupo:')
        ? (GRUPOS_GESTION.find((g) => g.clave === clave.slice('gestion_grupo:'.length))?.secciones ?? []).some((g) =>
            tiene(g.permiso),
          )
        : clave === 'activos_grupo' || clave === 'activos_reportes'
          ? tiene('activos') || tiene('movimientos')
          : clave === 'lineas_grupo' || clave === 'lineas_reportes'
            ? tiene('lineas') || tiene('celulares')
            : clave === 'prop_grupo'
              ? CLAVES_PROPIEDADES.some((c) => tiene(c))
              : clave === 'rec_grupo'
                ? CLAVES_RECEPCION.some((c) => tiene(c))
                : clave === 'caja_grupo'
                  ? tiene('caja_chica') ||
                    tiene('caja_ver') ||
                    tiene('caja_reposicion') ||
                    tiene('caja_alertas') ||
                    tiene('caja_config')
                  : clave === 'caja_ver_grupo'
                    ? tiene('caja_chica') || tiene('caja_ver')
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
