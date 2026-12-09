import { useLocation } from 'react-router-dom';
import { SLOT_REGRESAR } from '../ui/BotonRegresar';

const routeTitles: Record<string, string> = {
  '/admin/activos': 'Gestión de Activos Fijos y Menores',
  '/admin/lineas': 'Líneas Telefónicas',
  '/admin/lugares': 'Ubicaciones y Centros de Operación',
  '/admin/marcas': 'Catálogo de Marcas',
  '/admin/proveedores': 'Directorio de Proveedores',
  '/admin/movimientos': 'Historial de Movimientos y Asignaciones',
  '/admin/lineas/celulares': 'Control de Líneas y Telefonía Móvil',
  '/admin/lineas/planes': 'Control de Líneas y Telefonía Móvil',
  '/admin/lineas/telefonias': 'Control de Líneas y Telefonía Móvil',
  '/admin/personal': 'Personal de la Empresa',
  '/admin/lineas/registrar': 'Control de Líneas y Telefonía Móvil',
  '/admin/activos/registrar': 'Gestión de Activos Fijos y Menores',
  '/admin/movimientos/registrar': 'Historial de Movimientos y Asignaciones',
  '/admin/superadmin': 'Panel de Administración y Auditoría',
  '/admin/dashboard': 'Dashboard',
  '/admin/dashboard/vehiculos': 'Dashboard de Vehículos',
  '/admin/trials': 'Trials · Mapa del center',
  '/admin/trials/configuracion': 'Trials · Configuración',
};

const getTitle = (pathname: string) => {
  if (pathname.startsWith('/admin/panel')) return 'Panel General';
  if (pathname.startsWith('/admin/gestion')) return 'Gestión';
  return routeTitles[pathname] || 'Sistema de Activos';
};

export const Header = () => {
  const { pathname } = useLocation();

  return (
    <header className="relative z-10 flex w-full items-center gap-3 px-8 pt-6 font-fruitela">
      {/* Aquí aparece el botón Regresar de la página (ver BotonRegresar) */}
      <div id={SLOT_REGRESAR} className="flex shrink-0 items-center" />
      {/* Título con forma de botón, pero solo informativo */}
      <h2
        aria-live="polite"
        className="min-w-0 cursor-default select-none truncate rounded-full border border-primary/20 bg-white px-5 py-1.5 font-titulo text-sm font-bold text-primary shadow-sm dark:border-white/15 dark:bg-white/10 dark:text-white"
      >
        {getTitle(pathname)}
      </h2>
    </header>
  );
};
