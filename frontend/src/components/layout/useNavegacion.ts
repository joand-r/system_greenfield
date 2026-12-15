import { useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { modules, type ModuleItem, type SeccionMenu } from '../../config/menu';
import { tieneAcceso } from '../../config/accesos';

/** Un módulo ya filtrado por lo que la persona puede ver */
export interface ModuloVisible extends ModuleItem {
  /** A dónde lleva el módulo en el menú principal: su primera pantalla permitida */
  entrada: string;
}

export interface Navegacion {
  modulos: ModuloVisible[];
  /** Módulo donde está la persona (el que muestra su lista propia) */
  activo: ModuloVisible | undefined;
  /** Ruta de la sección marcada dentro del módulo activo */
  seccionActiva: string | null;
}

/**
 * Qué módulos ve la persona y cuál está activo según la dirección.
 * Gana la ruta más específica (así "Control Vehicular" no se marca cuando estás en "Información Vehicular").
 */
export const useNavegacion = (): Navegacion => {
  const { isSuperAdmin, tienePermiso } = useAuth();
  const { pathname } = useLocation();

  const modulos: ModuloVisible[] = modules
    .map((m) => ({ ...m, secciones: m.soloAdmin ? m.secciones : m.secciones.filter((s) => tieneAcceso(tienePermiso, s.clave)) }))
    // un módulo con solo el atajo de configuración no tiene nada propio que mostrar
    .filter((m) => (m.soloAdmin ? isSuperAdmin : m.secciones.some((s) => !s.atajo)))
    .map((m) => ({ ...m, entrada: (m.secciones.find((s) => !s.atajo) ?? m.secciones[0]).path }));

  const coincide = (p: string) => pathname === p || pathname.startsWith(p + '/');

  let mejor: { modulo: ModuloVisible; seccion: SeccionMenu | null; largo: number } | null = null;
  for (const m of modulos) {
    for (const s of m.secciones) {
      if (s.atajo) continue; // un atajo lleva a otro módulo: ahí se marca
      if (coincide(s.path) && (!mejor || s.path.length > mejor.largo)) mejor = { modulo: m, seccion: s, largo: s.path.length };
    }
    for (const r of m.rutas ?? []) {
      if (coincide(r) && (!mejor || r.length > mejor.largo)) mejor = { modulo: m, seccion: null, largo: r.length };
    }
  }

  return { modulos, activo: mejor?.modulo, seccionActiva: mejor?.seccion?.path ?? null };
};
