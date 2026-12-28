import { useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { modules, type ModuleItem, type SeccionMenu } from '../../config/menu';
import { tieneAcceso } from '../../config/accesos';

export interface ModuloVisible extends ModuleItem {
  entrada: string;
}

export interface Navegacion {
  modulos: ModuloVisible[];
  activo: ModuloVisible | undefined;
  seccionActiva: string | null;
}

export const useNavegacion = (): Navegacion => {
  const { isSuperAdmin, tienePermiso } = useAuth();
  const { pathname } = useLocation();

  const modulos: ModuloVisible[] = modules
    .map((m) => ({
      ...m,
      secciones: m.soloAdmin ? m.secciones : m.secciones.filter((s) => tieneAcceso(tienePermiso, s.clave)),
    }))
    .filter((m) => (m.soloAdmin ? isSuperAdmin : m.secciones.some((s) => !s.atajo)))
    .map((m) => ({ ...m, entrada: (m.secciones.find((s) => !s.atajo) ?? m.secciones[0]).path }));

  const coincide = (p: string) => pathname === p || pathname.startsWith(p + '/');

  let mejor: { modulo: ModuloVisible; seccion: SeccionMenu | null; largo: number } | null = null;
  for (const m of modulos) {
    for (const s of m.secciones) {
      if (s.atajo) continue;
      if (coincide(s.path) && (!mejor || s.path.length > mejor.largo))
        mejor = { modulo: m, seccion: s, largo: s.path.length };
    }
    for (const r of m.rutas ?? []) {
      if (coincide(r) && (!mejor || r.length > mejor.largo)) mejor = { modulo: m, seccion: null, largo: r.length };
    }
  }

  return { modulos, activo: mejor?.modulo, seccionActiva: mejor?.seccion?.path ?? null };
};
