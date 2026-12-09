import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import {
  VscShield,
  VscSignOut,
  VscSignIn,
  VscColorMode,
  VscAccount,
  VscChevronDown,
  VscChevronRight,
  VscGripper,
  VscGraph,
} from 'react-icons/vsc';
import { modules, type Dock, type ModuleItem } from '../../config/menu';
import { claveDeRuta, tieneAcceso } from '../../config/accesos';
import { DASHBOARDS } from '../../config/dashboards';

export type { Dock };

interface SidebarProps {
  dock: Dock;
  onDockChange: (dock: Dock) => void;
  /** false en pantallas chicas: el menú queda siempre arriba */
  canDock: boolean;
}

// Zona de acople según dónde se suelta el menú al arrastrarlo
const zoneAt = (x: number, y: number): Dock => {
  if (y < window.innerHeight * 0.2) return 'top';
  return x < window.innerWidth / 2 ? 'left' : 'right';
};

export const Sidebar = ({ dock, onDockChange, canDock }: SidebarProps) => {
  const { user, isSuperAdmin, tienePermiso, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const [open, setOpen] = useState(false);
  const [expandido, setExpandido] = useState<string | null>(null);
  const [dragZone, setDragZone] = useState<Dock | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  const vertical = dock !== 'top';

  const isPath = (path: string) => pathname === path || pathname.startsWith(path + '/');
  // Solo se muestran los módulos permitidos; "Gestión" aparece si queda algún CRUD permitido
  const visibles = modules
    .map((m) => (m.children ? { ...m, children: m.children.filter((c) => tienePermiso(claveDeRuta(c.path) || '')) } : m))
    .filter((m) => (m.children ? m.children.length > 0 : tieneAcceso(tienePermiso, m.key === 'gestion' ? 'gestion_grupo' : m.key)));
  // El módulo activo es el que coincide con la ruta más específica (así "Panel" no se marca dentro de "Vehículos")
  const moduloActivoKey = (() => {
    let mejor: { key: string; largo: number } | null = null;
    for (const m of visibles) {
      for (const p of [m.path, ...(m.children?.map((c) => c.path) ?? [])]) {
        if (p && isPath(p) && (!mejor || p.length > mejor.largo)) mejor = { key: m.key, largo: p.length };
      }
    }
    return mejor?.key ?? null;
  })();
  const isModuleActive = (m: ModuleItem) => m.key === moduloActivoKey;
  const anyActive = moduloActivoKey !== null || isPath('/admin/superadmin');

  // Al abrir el menú se expande el módulo donde estás
  useEffect(() => {
    if (open) setExpandido(visibles.find((m) => isModuleActive(m))?.key ?? visibles.find((m) => m.children)?.key ?? null);
  }, [open]);

  // En el menú lateral, al navegar se abre el módulo donde estás
  useEffect(() => {
    const activo = visibles.find((m) => m.key === moduloActivoKey);
    if (activo?.children) setExpandido(activo.key);
  }, [pathname, moduloActivoKey]);

  // Cerrar el menú al navegar o al cambiar de posición
  useEffect(() => setOpen(false), [pathname, dock]);

  // Cerrar con Escape o al hacer clic fuera
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onDown);
    };
  }, [open]);

  const handleSession = () => {
    if (user) {
      logout();
      navigate('/');
    } else {
      navigate('/signin');
    }
  };

  // Arrastrar el menú para acoplarlo a otro lado
  const startDrag = (e: React.PointerEvent) => {
    e.preventDefault();
    setOpen(false);
    setDragZone(dock);

    const move = (ev: PointerEvent) => setDragZone(zoneAt(ev.clientX, ev.clientY));
    const end = (commit: boolean, ev: PointerEvent) => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', cancel);
      if (commit) onDockChange(zoneAt(ev.clientX, ev.clientY));
      setDragZone(null);
    };
    const up = (ev: PointerEvent) => end(true, ev);
    const cancel = (ev: PointerEvent) => end(false, ev);

    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', cancel);
  };

  // ---------- Posición del contenedor y del panel desplegable ----------
  const rootPos =
    dock === 'top'
      ? 'inset-x-2 top-2 sm:inset-x-auto sm:left-1/2 sm:top-4 sm:-translate-x-1/2'
      : dock === 'left'
        ? 'left-4 top-4 bottom-4'
        : 'right-4 top-4 bottom-4';

  const panelPos =
    dock === 'top'
      ? 'left-1/2 top-full mt-3 -translate-x-1/2'
      : dock === 'left'
        ? 'left-full top-0 ml-3'
        : 'right-full top-0 mr-3';

  const surface =
    'border border-black/5 bg-white/90 shadow-two backdrop-blur-xl dark:border-white/10 dark:bg-dark/90';

  const logo = (size: string) => (
    <Link to="/admin/panel" className={`${size} shrink-0`}>
      <img
        src="/images/logo/greenfield-negro.png"
        alt="Logo"
        className="h-full w-full object-contain dark:hidden"
      />
      <img
        src="/images/logo/greenfield-blanco.png"
        alt="Logo"
        className="hidden h-full w-full object-contain dark:block"
      />
    </Link>
  );

  // La flecha apunta hacia donde se abre el panel
  const arrowFlipped = (dock === 'right') !== open;

  // Dashboard: solo aparece si la persona tiene permiso a alguno (va primero, antes de "Módulos")
  const verDashboard = DASHBOARDS.some((d) => tienePermiso(d.clave));
  const dashboardActivo = isPath('/admin/dashboard');
  const dashboardButton = verDashboard && (
    <Link
      to="/admin/dashboard"
      aria-label="Dashboard"
      title="Dashboard"
      aria-current={dashboardActivo ? 'page' : undefined}
      className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors ${
        vertical ? 'w-full' : ''
      } ${
        dashboardActivo
          ? 'bg-gray-light text-black dark:bg-white/10 dark:text-white'
          : 'text-body-color hover:bg-gray-light hover:text-black dark:text-body-color-dark dark:hover:bg-white/10 dark:hover:text-white'
      }`}
    >
      <VscGraph className="h-4 w-4 shrink-0" />
      <span className={vertical ? '' : 'hidden md:inline'}>Dashboard</span>
    </Link>
  );

  const modulesButton = (
    <button
      type="button"
      onClick={() => setOpen((v) => !v)}
      aria-haspopup="true"
      aria-expanded={open}
      className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors ${
        vertical ? 'w-full justify-between' : ''
      } ${
        open || anyActive
          ? 'bg-gray-light text-black dark:bg-white/10 dark:text-white'
          : 'text-body-color hover:bg-gray-light hover:text-black dark:text-body-color-dark dark:hover:bg-white/10 dark:hover:text-white'
      }`}
    >
      <span>Módulos</span>
      {vertical ? (
        <VscChevronRight className={`h-4 w-4 transition-transform ${arrowFlipped ? 'rotate-180' : ''}`} />
      ) : (
        <VscChevronDown className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} />
      )}
    </button>
  );

  const userBlock = (
    <div
      className={`flex items-center gap-2.5 ${
        vertical ? 'rounded-xl bg-gray-light p-2.5 dark:bg-white/5' : 'pr-1'
      }`}
    >
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary dark:bg-primary/50 dark:text-white">
        <VscAccount className="h-4 w-4" />
      </div>
      <div className={`min-w-0 ${vertical ? 'flex-1' : 'hidden sm:block'}`}>
        <p className="max-w-[10rem] truncate text-xs font-bold text-black dark:text-white">
          {user?.nombre || 'Invitado'}
        </p>
        <p className="max-w-[10rem] truncate text-[11px] text-body-color dark:text-body-color-dark">
          {user?.rol || 'Sin sesión'}
        </p>
      </div>
    </div>
  );

  const themeButton = (
    <button
      type="button"
      onClick={toggleTheme}
      title={theme === 'dark' ? 'Tema claro' : 'Tema oscuro'}
      className="flex h-8 w-8 items-center justify-center rounded-xl text-body-color transition-colors hover:bg-gray-light hover:text-black dark:text-body-color-dark dark:hover:bg-white/10 dark:hover:text-white"
    >
      <VscColorMode className="h-4 w-4" />
    </button>
  );

  const sessionButton = (
    <button
      type="button"
      onClick={handleSession}
      aria-label={user ? 'Cerrar sesión' : 'Iniciar sesión'}
      className={`flex items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-primary px-3 py-2 sm:px-4 text-sm font-bold text-white shadow-btn transition-colors hover:bg-primary/90 ${
        vertical ? 'w-full' : ''
      }`}
    >
      {user ? <VscSignOut className="h-4 w-4" /> : <VscSignIn className="h-4 w-4" />}
      <span className={vertical ? '' : 'hidden sm:inline'}>{user ? 'Cerrar sesión' : 'Iniciar sesión'}</span>
    </button>
  );

  // ---------- Panel desplegable: módulos en lista; los que tienen submódulos se expanden al elegirlos ----------
  const iconBox = (active: boolean) =>
    `flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
      active ? 'bg-primary text-white' : 'bg-primary/10 text-primary dark:bg-primary/50 dark:text-white'
    }`;
  const filaBase =
    'flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left text-sm font-semibold transition-colors';
  const filaClase = (active: boolean) =>
    `${filaBase} ${
      active
        ? 'bg-gray-light text-black dark:bg-white/10 dark:text-white'
        : 'text-black hover:bg-gray-light/80 dark:text-white dark:hover:bg-white/5'
    }`;

  // ---------- Lista de módulos del menú lateral (izquierda / derecha): siempre visible ----------
  const filaModulo = (m: ModuleItem) => {
    const Icon = m.icon;
    const activo = isModuleActive(m);
    const abierto = expandido === m.key;
    const clase = `${filaBase} ${
      activo
        ? 'bg-gray-light text-black dark:bg-white/10 dark:text-white'
        : 'text-body-color hover:bg-gray-light hover:text-black dark:text-body-color-dark dark:hover:bg-white/10 dark:hover:text-white'
    }`;
    const cuerpo = (
      <>
        <span className={iconBox(activo)}>
          <Icon className="h-4 w-4" />
        </span>
        <span className="min-w-0 flex-1 truncate">{m.title}</span>
        {m.children && <VscChevronDown className={`h-4 w-4 shrink-0 transition-transform ${abierto ? 'rotate-180' : ''}`} />}
      </>
    );
    if (!m.children) {
      return (
        <li key={m.key}>
          <Link to={m.path!} aria-current={activo ? 'page' : undefined} className={clase}>
            {cuerpo}
          </Link>
        </li>
      );
    }
    return (
      <li key={m.key}>
        <button type="button" aria-expanded={abierto} onClick={() => setExpandido(abierto ? null : m.key)} className={clase}>
          {cuerpo}
        </button>
        {abierto && (
          <ul className="ml-[1.35rem] mt-0.5 space-y-0.5 border-l border-black/10 pl-3 dark:border-white/10">
            {m.children.map((c) => {
              const CIcon = c.icon;
              // con rutas anidadas (/trials y /trials/configuracion) solo se marca la más específica
              const cActive = isPath(c.path) && !m.children!.some((o) => o.path.length > c.path.length && isPath(o.path));
              return (
                <li key={c.path}>
                  <Link
                    to={c.path}
                    aria-current={cActive ? 'page' : undefined}
                    className={`flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-[13px] font-semibold transition-colors ${
                      cActive
                        ? 'bg-primary text-white'
                        : 'text-body-color hover:bg-gray-light hover:text-black dark:text-body-color-dark dark:hover:bg-white/10 dark:hover:text-white'
                    }`}
                  >
                    <CIcon className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{c.title}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </li>
    );
  };

  // Módulo que se muestra a la derecha: el que tocas o pasas con el mouse
  const moduloSel = visibles.find((m) => m.key === expandido) ?? visibles.find((m) => m.children) ?? visibles[0];

  const panel = !vertical && open && moduloSel && (
    <div
      className={`absolute ${panelPos} z-50 flex max-h-[calc(100vh-6rem)] w-[44rem] max-w-[calc(100vw-2rem)] animate-scaleIn flex-col overflow-hidden rounded-2xl border border-black/5 bg-white shadow-two dark:border-white/10 dark:bg-dark sm:flex-row`}
      role="menu"
    >
      {/* Izquierda: los módulos */}
      <div className="flex shrink-0 flex-col border-b border-black/5 dark:border-white/10 sm:w-56 sm:border-b-0 sm:border-r">
        <ul className="flex-1 space-y-0.5 overflow-y-auto p-2">
          {visibles.map((m) => {
            const Icon = m.icon;
            const active = isModuleActive(m);
            const elegido = moduloSel.key === m.key;
            const contenido = (
              <>
                <span className={iconBox(active)}>
                  <Icon className="h-4 w-4" />
                </span>
                <span className="flex-1">{m.title}</span>
                {m.children && <VscChevronRight className="h-4 w-4 text-body-color" />}
              </>
            );
            const clase = `${filaBase} ${elegido ? 'bg-gray-light text-black dark:bg-white/10 dark:text-white' : 'text-black hover:bg-gray-light/80 dark:text-white dark:hover:bg-white/5'}`;
            return (
              <li key={m.key}>
                {m.children ? (
                  <button type="button" role="menuitem" aria-haspopup="true" aria-expanded={elegido} className={clase} onMouseEnter={() => setExpandido(m.key)} onFocus={() => setExpandido(m.key)} onClick={() => setExpandido(m.key)}>
                    {contenido}
                  </button>
                ) : (
                  <Link to={m.path!} role="menuitem" className={clase} onMouseEnter={() => setExpandido(m.key)} onFocus={() => setExpandido(m.key)}>
                    {contenido}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
        {isSuperAdmin && (
          <div className="border-t border-black/5 p-2 dark:border-white/10">
            <Link to="/admin/superadmin" role="menuitem" className={filaClase(isPath('/admin/superadmin'))}>
              <span className={iconBox(isPath('/admin/superadmin'))}>
                <VscShield className="h-4 w-4" />
              </span>
              <span className="flex-1">Superadmin</span>
            </Link>
          </div>
        )}
      </div>

      {/* Derecha: lo que trae el módulo elegido */}
      <div className="min-w-0 flex-1 overflow-y-auto bg-gray-light/40 p-4 dark:bg-white/[0.03]">
        <div className="mb-3">
          <p className="font-titulo text-base font-bold text-black dark:text-white">{moduloSel.title}</p>
          {moduloSel.description && <p className="text-xs text-body-color dark:text-body-color-dark">{moduloSel.description}</p>}
        </div>
        {moduloSel.children ? (
          <ul className="grid gap-2 sm:grid-cols-2">
            {moduloSel.children.map((c) => {
              const CIcon = c.icon;
              // con rutas anidadas (/trials y /trials/configuracion) solo se marca la más específica
              const cActive = isPath(c.path) && !moduloSel.children!.some((o) => o.path.length > c.path.length && isPath(o.path));
              return (
                <li key={c.path}>
                  <Link
                    to={c.path}
                    role="menuitem"
                    className={`flex h-full items-start gap-2.5 rounded-xl p-3 transition-colors ${
                      cActive ? 'bg-primary text-white' : 'bg-white text-black shadow-sm hover:bg-primary/10 dark:bg-white/5 dark:text-white dark:hover:bg-white/10'
                    }`}
                  >
                    <span className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${cActive ? 'bg-white/20' : 'bg-primary/10 text-primary dark:bg-primary/50 dark:text-white'}`}>
                      <CIcon className="h-4 w-4" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[13px] font-bold leading-tight">{c.title}</span>
                      {c.description && <span className={`mt-0.5 block text-[11px] leading-snug ${cActive ? 'text-white/80' : 'text-body-color dark:text-body-color-dark'}`}>{c.description}</span>}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <Link to={moduloSel.path!} role="menuitem" className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-white hover:bg-primary/90">
            Abrir {moduloSel.title} <VscChevronRight className="h-4 w-4" />
          </Link>
        )}
      </div>
    </div>
  );

  // ---------- Zonas de acople visibles mientras se arrastra ----------
  const zone = (z: Dock, className: string, label: string) => (
    <div
      className={`fixed ${className} flex items-center justify-center rounded-3xl border-2 border-dashed text-sm font-bold transition-colors ${
        dragZone === z
          ? 'border-primary bg-primary/15 text-primary dark:border-white dark:bg-primary/40 dark:text-white'
          : 'border-black/15 text-black/40 dark:border-white/20 dark:text-white/40'
      }`}
    >
      {label}
    </div>
  );

  return (
    <>
      {dragZone && (
        <div className="pointer-events-none fixed inset-0 z-[55] select-none bg-black/20 font-fruitela">
          {zone('top', 'inset-x-4 top-4 h-[calc(20vh-1.5rem)]', 'Arriba')}
          {zone('left', 'left-4 top-[20vh] bottom-4 w-[calc(50vw-1.5rem)]', 'Izquierda')}
          {zone('right', 'right-4 top-[20vh] bottom-4 w-[calc(50vw-1.5rem)]', 'Derecha')}
        </div>
      )}

      <div ref={rootRef} className={`fixed ${rootPos} z-50 font-fruitela`}>
        {vertical ? (
          <aside
            className={`flex h-full w-60 flex-col gap-3 rounded-3xl p-3 ${surface}`}
            aria-label="Menú principal"
          >
            <div className="flex flex-col items-center gap-2">
              {canDock && (
                <button
                  type="button"
                  onPointerDown={startDrag}
                  title="Arrastra para mover el menú"
                  className="flex h-5 w-full cursor-grab touch-none items-center justify-center rounded-md text-body-color/60 hover:bg-gray-light hover:text-body-color active:cursor-grabbing dark:hover:bg-white/10"
                >
                  <VscGripper className="h-4 w-4 rotate-90" />
                </button>
              )}
              {logo('h-16 w-16')}
            </div>

            <nav className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto pr-0.5" aria-label="Módulos">
              {dashboardButton}
              <p className="px-3.5 pb-1 pt-3 text-[11px] font-bold uppercase tracking-wider text-body-color/70 dark:text-body-color-dark/70">
                Módulos
              </p>
              <ul className="space-y-0.5">{visibles.map(filaModulo)}</ul>
              {isSuperAdmin && (
                <>
                  <p className="px-3.5 pb-1 pt-3 text-[11px] font-bold uppercase tracking-wider text-body-color/70 dark:text-body-color-dark/70">
                    Administración
                  </p>
                  <Link to="/admin/superadmin" aria-current={isPath('/admin/superadmin') ? 'page' : undefined} className={filaClase(isPath('/admin/superadmin'))}>
                    <span className={iconBox(isPath('/admin/superadmin'))}>
                      <VscShield className="h-4 w-4" />
                    </span>
                    <span className="flex-1">Superadmin</span>
                  </Link>
                </>
              )}
            </nav>

            <div className="flex flex-col gap-3">
              {userBlock}
              <div className="flex items-center justify-between rounded-xl bg-gray-light px-3 py-1 dark:bg-white/5">
                <span className="text-xs font-semibold text-body-color dark:text-body-color-dark">
                  {theme === 'dark' ? 'Tema oscuro' : 'Tema claro'}
                </span>
                {themeButton}
              </div>
              {sessionButton}
            </div>
          </aside>
        ) : (
          <header
            className={`flex w-full items-center gap-1.5 rounded-2xl p-2 sm:w-auto sm:gap-2 ${surface}`}
            aria-label="Menú principal"
          >
            {canDock && (
              <button
                type="button"
                onPointerDown={startDrag}
                title="Arrastra para mover el menú"
                className="flex h-9 w-5 cursor-grab touch-none items-center justify-center rounded-md text-body-color/60 hover:bg-gray-light hover:text-body-color active:cursor-grabbing dark:hover:bg-white/10"
              >
                <VscGripper className="h-4 w-4" />
              </button>
            )}
            {logo('h-10 w-10')}
            <nav className="flex items-center gap-1">
              {dashboardButton}
              {modulesButton}
            </nav>
            <div className="ml-auto flex items-center gap-1.5 sm:ml-6 sm:gap-2">
              {userBlock}
              {themeButton}
              {sessionButton}
            </div>
          </header>
        )}

        {panel}
      </div>
    </>
  );
};
