import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import {
  VscSignOut,
  VscSignIn,
  VscColorMode,
  VscAccount,
  VscArrowRight,
  VscChevronDown,
  VscChevronLeft,
  VscChevronRight,
  VscChevronUp,
  VscGripper,
} from 'react-icons/vsc';
import type { Dock, SeccionMenu } from '../../config/menu';
import { useNavegacion, type ModuloVisible } from './useNavegacion';
import { useSolicitudesPendientes } from './useSolicitudesPendientes';
import { BotonIcono, Boton } from '../ui/Boton';
import { BotonLibre } from '../ui/Controles';
import { ModalBase } from '../ui/ModalBase';

const RUTA_SOLICITUDES = '/admin/panel/vehiculos/control/solicitudes';

const Insignia: React.FC<{ n: number; activa: boolean }> = ({ n, activa }) =>
  n > 0 ? (
    <span
      aria-label={`${n} por atender`}
      className={`ml-auto shrink-0 rounded-full px-1.5 text-[10px] font-bold ${activa ? 'bg-white text-red-600' : 'bg-red-500 text-white'}`}
    >
      {n > 99 ? '99+' : n}
    </span>
  ) : null;

const ListaSeccionesArriba: React.FC<{
  secciones: SeccionMenu[];
  seccionActiva: string | null;
  pendientes: number;
  titulo: string;
}> = ({ secciones, seccionActiva, pendientes, titulo }) => {
  const { pathname } = useLocation();
  const cajaRef = useRef<HTMLDivElement>(null);
  const medidaRef = useRef<HTMLUListElement>(null);
  const [ocultas, setOcultas] = useState<number[]>([]);
  const [abierto, setAbierto] = useState(false);

  const medir = () => {
    const caja = cajaRef.current;
    const med = medidaRef.current;
    if (!caja || !med) return;
    const anchos = Array.from(med.children).map((c) => (c as HTMLElement).offsetWidth + 4);
    const total = anchos.reduce((a, b) => a + b, 0);
    const disponible = caja.clientWidth;
    let nuevas: number[] = [];
    if (total > disponible) {
      let n = 0;
      let suma = 0;
      while (n < anchos.length && suma + anchos[n] <= disponible - 96) {
        suma += anchos[n];
        n++;
      }
      n = Math.max(1, n);
      const iActiva = secciones.findIndex((x) => x.path === seccionActiva);
      const desde = iActiva >= n ? n - 1 : n;
      nuevas = secciones.map((_, i) => i).filter((i) => i >= desde && i !== iActiva);
    }
    setOcultas((prev) => (prev.join(',') === nuevas.join(',') ? prev : nuevas));
  };

  useLayoutEffect(medir, [secciones, seccionActiva, pendientes]);
  useEffect(() => {
    const caja = cajaRef.current;
    if (!caja) return;
    const ro = new ResizeObserver(medir);
    ro.observe(caja);
    return () => ro.disconnect();
  }, [secciones, seccionActiva, pendientes]);

  useEffect(() => setAbierto(false), [pathname]);
  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: PointerEvent) => {
      if (!cajaRef.current?.parentElement?.contains(e.target as Node)) setAbierto(false);
    };
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAbierto(false);
    };
    document.addEventListener('pointerdown', fuera);
    document.addEventListener('keydown', tecla);
    return () => {
      document.removeEventListener('pointerdown', fuera);
      document.removeEventListener('keydown', tecla);
    };
  }, [abierto]);

  const enlace = (s: SeccionMenu, i: number, medida = false) => {
    const SIcon = s.icon;
    const esActiva = seccionActiva === s.path;
    const cambioGrupo = (i > 0 && s.grupo !== secciones[i - 1]?.grupo) || !!s.atajo;
    return (
      <li key={s.path} className="flex shrink-0 items-center gap-1">
        {cambioGrupo && <span aria-hidden className="mx-1 h-5 w-px bg-black/10 dark:bg-white/15" />}
        <Link
          to={s.path}
          tabIndex={medida ? -1 : undefined}
          aria-current={esActiva && !medida ? 'page' : undefined}
          className={`flex items-center gap-2 whitespace-nowrap rounded-xl px-3 py-1.5 text-[13px] font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
            esActiva
              ? 'bg-primary text-white shadow-btn'
              : 'text-black hover:bg-gray-light dark:text-white dark:hover:bg-white/10'
          }`}
        >
          <SIcon className="h-4 w-4 shrink-0" />
          {s.title}
          {s.path === RUTA_SOLICITUDES && <Insignia n={pendientes} activa={esActiva} />}
          {s.atajo && <VscArrowRight aria-hidden className="h-3.5 w-3.5 shrink-0 opacity-60" />}
        </Link>
      </li>
    );
  };

  const hayPendienteOculta = ocultas.some((i) => secciones[i].path === RUTA_SOLICITUDES) && pendientes > 0;

  return (
    <div className="relative flex min-w-0 flex-1 items-center gap-1">
      <div ref={cajaRef} className="min-w-0 flex-1 overflow-hidden">
        <ul className="flex items-center gap-1" aria-label={`Secciones de ${titulo}`}>
          {secciones.map((s, i) => (ocultas.includes(i) ? null : enlace(s, i)))}
        </ul>
        <ul
          ref={medidaRef}
          aria-hidden
          className="pointer-events-none invisible absolute left-0 top-0 -z-10 flex h-0 w-max items-center gap-1 overflow-hidden"
        >
          {secciones.map((s, i) => enlace(s, i, true))}
        </ul>
      </div>
      {ocultas.length > 0 && (
        <div className="shrink-0">
          <button
            type="button"
            onClick={() => setAbierto((a) => !a)}
            aria-expanded={abierto}
            aria-haspopup="menu"
            className="relative flex items-center gap-1.5 rounded-xl border border-black/10 px-3 py-1.5 text-[13px] font-semibold text-black transition-colors hover:bg-gray-light focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 dark:border-white/15 dark:text-white dark:hover:bg-white/10"
          >
            Más
            <VscChevronDown className={`h-3.5 w-3.5 transition-transform ${abierto ? 'rotate-180' : ''}`} />
            {hayPendienteOculta && (
              <span
                aria-label="Hay solicitudes por atender"
                className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-red-500"
              />
            )}
          </button>
          {abierto && (
            <ul
              role="menu"
              aria-label={`Más secciones de ${titulo}`}
              className="absolute right-0 top-full z-10 mt-3 max-h-[70vh] w-60 animate-fadeIn space-y-0.5 overflow-y-auto rounded-2xl border border-black/5 bg-white p-2 shadow-two [scrollbar-width:thin] dark:border-white/10 dark:bg-dark"
            >
              {ocultas.map((i, k) => {
                const s = secciones[i];
                const SIcon = s.icon;
                const esActiva = seccionActiva === s.path;
                const previa = k > 0 ? secciones[ocultas[k - 1]] : undefined;
                const cabecera = s.grupo && s.grupo !== previa?.grupo ? s.grupo : null;
                return (
                  <li
                    key={s.path}
                    role="none"
                    className={s.atajo ? 'mt-1 border-t border-black/10 pt-1 dark:border-white/10' : undefined}
                  >
                    {cabecera && (
                      <p className="px-2.5 pb-1 pt-2 text-[10px] font-bold uppercase tracking-wider text-body-color/80 dark:text-body-color-dark/80">
                        {cabecera}
                      </p>
                    )}
                    <Link
                      role="menuitem"
                      to={s.path}
                      className={`flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13px] font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
                        esActiva
                          ? 'bg-primary text-white'
                          : 'text-black hover:bg-gray-light dark:text-white dark:hover:bg-white/10'
                      }`}
                    >
                      <SIcon className="h-4 w-4 shrink-0" />
                      <span className="min-w-0 truncate">{s.title}</span>
                      {s.path === RUTA_SOLICITUDES && <Insignia n={pendientes} activa={esActiva} />}
                      {s.atajo && <VscArrowRight aria-hidden className="ml-auto h-3.5 w-3.5 shrink-0 opacity-60" />}
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
};

export type { Dock };

export interface MedidaMenu {
  ancho: number;
  alto: number;
}

interface SidebarProps {
  dock: Dock;
  onDockChange: (dock: Dock) => void;
  canDock: boolean;
  colapsado: boolean;
  onToggleColapsado: () => void;
  secundarioColapsado: boolean;
  onToggleSecundario: () => void;
  onMedida: (m: MedidaMenu) => void;
}

const zoneAt = (x: number, y: number): Dock => {
  if (y < window.innerHeight * 0.2) return 'top';
  return x < window.innerWidth / 2 ? 'left' : 'right';
};

export const Sidebar = ({
  dock,
  onDockChange,
  canDock,
  colapsado,
  onToggleColapsado,
  secundarioColapsado,
  onToggleSecundario,
  onMedida,
}: SidebarProps) => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const { modulos, activo, seccionActiva } = useNavegacion();
  const pendientes = useSolicitudesPendientes(
    modulos.some((m) => m.secciones.some((s) => s.path === RUTA_SOLICITUDES)),
  );

  const [dragZone, setDragZone] = useState<Dock | null>(null);
  const [oculto, setOculto] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const modulosRef = useRef<HTMLElement>(null);
  const { pathname } = useLocation();

  const vertical = dock !== 'top';
  const hayPanel = !!activo && activo.secciones.length > 0;
  const movil = !canDock;
  const autoOcultar = movil && !vertical;

  useLayoutEffect(() => {
    const nav = modulosRef.current;
    const marcado = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!nav || !marcado) return;
    const izquierda = marcado.offsetLeft - (nav.clientWidth - marcado.offsetWidth) / 2;
    nav.scrollTo({ left: Math.max(0, izquierda) });
  }, [activo?.key, colapsado, dock, modulos.length]);

  useEffect(() => {
    if (!autoOcultar) {
      setOculto(false);
      return;
    }
    let ultimo = window.scrollY;
    const alMover = () => {
      const y = window.scrollY;
      const dif = y - ultimo;
      if (y <= 24) setOculto(false);
      else if (dif > 8) setOculto(true);
      else if (dif < -8) setOculto(false);
      if (Math.abs(dif) > 8) ultimo = y;
    };
    window.addEventListener('scroll', alMover, { passive: true });
    return () => window.removeEventListener('scroll', alMover);
  }, [autoOcultar]);
  useEffect(() => setOculto(false), [pathname]);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    let ultimo = '';
    const medir = () => {
      const r = el.getBoundingClientRect();
      const clave = `${Math.round(r.width)}x${Math.round(r.height)}`;
      if (clave === ultimo) return;
      ultimo = clave;
      onMedida({ ancho: Math.round(r.width), alto: Math.round(r.height) });
    };
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, [dock, onMedida]);

  const handleSession = () => {
    if (user) {
      logout();
      navigate('/');
    } else {
      navigate('/signin');
    }
  };

  const startDrag = (e: React.PointerEvent) => {
    e.preventDefault();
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

  const irAlModulo = (m: ModuloVisible) => {
    if (activo?.key === m.key) {
      if (secundarioColapsado) onToggleSecundario();
      else if (pathname !== m.entrada) navigate(m.entrada);
      return;
    }
    navigate(m.entrada);
  };

  const surface = 'border border-black/5 bg-white/90 shadow-two backdrop-blur-xl dark:border-white/10 dark:bg-dark/90';
  const surfaceSolida = 'border border-black/5 bg-white shadow-two dark:border-white/10 dark:bg-dark';

  const logo = (size: string) => (
    <Link to="/admin/panel" className={`${size} shrink-0`}>
      <img src="/images/logo/greenfield-negro.png" alt="Logo" className="h-full w-full object-contain dark:hidden" />
      <img
        src="/images/logo/greenfield-blanco.png"
        alt="Logo"
        className="hidden h-full w-full object-contain dark:block"
      />
    </Link>
  );

  const iconBox = (active: boolean) =>
    `flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
      active ? 'bg-primary text-white' : 'bg-primary/10 text-primary dark:bg-primary/50 dark:text-white'
    }`;

  const flechaLado = (contraido: boolean) =>
    (dock === 'left') !== contraido ? <VscChevronLeft className="h-4 w-4" /> : <VscChevronRight className="h-4 w-4" />;

  const toggleBoton = (
    <BotonIcono
      etiqueta={colapsado ? 'Expandir el menú' : 'Contraer el menú'}
      className="h-8 w-8 rounded-xl p-0"
      type="button"
      onClick={onToggleColapsado}
      aria-expanded={!colapsado}
    >
      {vertical ? (
        flechaLado(colapsado)
      ) : colapsado ? (
        <VscChevronDown className="h-4 w-4" />
      ) : (
        <VscChevronUp className="h-4 w-4" />
      )}
    </BotonIcono>
  );

  const grip = (clase: string) =>
    canDock && (
      <BotonLibre
        type="button"
        onPointerDown={startDrag}
        title="Arrastra para mover el menú"
        aria-label="Arrastrar para mover el menú"
        className={`cursor-grab touch-none items-center justify-center rounded-md text-body-color/60 hover:bg-gray-light hover:text-body-color active:cursor-grabbing dark:hover:bg-white/10 ${clase}`}
      >
        <VscGripper className={vertical ? 'h-4 w-4 rotate-90' : 'h-4 w-4'} />
      </BotonLibre>
    );

  const userBlock = (compacto: boolean) => (
    <div
      className={`flex items-center gap-2.5 ${vertical && !compacto ? 'rounded-xl bg-gray-light p-2.5 dark:bg-white/5' : vertical ? 'justify-center' : ''}`}
      title={user ? `${user.nombre} · ${user.rol}` : 'Sin sesión'}
    >
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary dark:bg-primary/50 dark:text-white">
        <VscAccount className="h-4 w-4" />
      </div>
      {!compacto && (
        <div className={`min-w-0 ${vertical ? 'flex-1' : 'hidden lg:block'}`}>
          <p className="max-w-[10rem] truncate text-xs font-bold text-black dark:text-white">
            {user?.nombre || 'Invitado'}
          </p>
          <p className="max-w-[10rem] truncate text-[11px] text-body-color dark:text-body-color-dark">
            {user?.rol || 'Sin sesión'}
          </p>
        </div>
      )}
    </div>
  );

  const themeButton = (
    <BotonIcono
      etiqueta={theme === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
      className="h-8 w-8 rounded-xl p-0"
      type="button"
      onClick={toggleTheme}
    >
      <VscColorMode className="h-4 w-4" />
    </BotonIcono>
  );

  const sessionButton = (compacto: boolean) => (
    <Boton
      variante="primary"
      className={`whitespace-nowrap text-sm ${compacto ? 'h-9 w-9 shrink-0 !p-0' : `px-3 py-2 ${vertical ? 'w-full' : 'h-9 sm:px-4'}`}`}
      type="button"
      onClick={handleSession}
      title={user ? 'Cerrar sesión' : 'Iniciar sesión'}
      aria-label={user ? 'Cerrar sesión' : 'Iniciar sesión'}
    >
      {user ? <VscSignOut className="h-4 w-4" /> : <VscSignIn className="h-4 w-4" />}
      {!compacto && (
        <span className={vertical ? '' : 'hidden sm:inline'}>{user ? 'Cerrar sesión' : 'Iniciar sesión'}</span>
      )}
    </Boton>
  );

  const principalVertical = (
    <aside
      className={`flex flex-col gap-3 self-stretch rounded-3xl p-3 transition-[width] duration-300 ease-out motion-reduce:transition-none ${colapsado ? 'w-[4.5rem]' : 'w-60'} ${surface}`}
      aria-label="Menú principal"
    >
      <div className={`flex items-center gap-1 ${colapsado ? 'flex-col' : ''}`}>
        {grip('flex h-5 min-w-0 flex-1')}
        {toggleBoton}
      </div>
      <div className="flex justify-center">{logo(colapsado ? 'h-10 w-10' : 'h-16 w-16')}</div>

      <nav
        className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto pr-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        aria-label="Módulos"
      >
        {!colapsado && (
          <p className="px-3.5 pb-1 pt-1 text-[11px] font-bold uppercase tracking-wider text-body-color/70 dark:text-body-color-dark/70">
            Módulos
          </p>
        )}
        <ul className="space-y-0.5">
          {modulos.map((m) => {
            const Icon = m.icon;
            const esActivo = activo?.key === m.key;
            return (
              <li key={m.key}>
                <BotonLibre
                  type="button"
                  onClick={() => irAlModulo(m)}
                  title={m.title}
                  aria-label={m.title}
                  aria-current={esActivo ? 'page' : undefined}
                  className={`flex w-full items-center gap-3 rounded-xl py-2 text-left text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
                    colapsado ? 'justify-center px-0' : 'px-2.5'
                  } ${
                    esActivo
                      ? 'bg-gray-light text-black dark:bg-white/10 dark:text-white'
                      : 'text-body-color hover:bg-gray-light hover:text-black dark:text-body-color-dark dark:hover:bg-white/10 dark:hover:text-white'
                  }`}
                >
                  <span className={iconBox(esActivo)}>
                    <Icon className="h-4 w-4" />
                  </span>
                  {!colapsado && <span className="min-w-0 flex-1 truncate">{m.corto}</span>}
                </BotonLibre>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="flex flex-col items-center gap-3">
        <div className="w-full">{userBlock(colapsado)}</div>
        {!colapsado ? (
          <>
            <div className="flex w-full items-center justify-between rounded-xl bg-gray-light px-3 py-1 dark:bg-white/5">
              <span className="text-xs font-semibold text-body-color dark:text-body-color-dark">
                {theme === 'dark' ? 'Tema oscuro' : 'Tema claro'}
              </span>
              {themeButton}
            </div>
            <div className="w-full">{sessionButton(false)}</div>
          </>
        ) : (
          <>
            {themeButton}
            {sessionButton(true)}
          </>
        )}
      </div>
    </aside>
  );

  const principalArriba = (
    <header
      className={`flex flex-wrap items-center gap-x-1.5 gap-y-1.5 rounded-2xl p-2 sm:max-w-[calc(100vw-2rem)] sm:flex-nowrap sm:gap-2 ${surface}`}
      aria-label="Menú principal"
    >
      {grip('hidden h-9 w-5 sm:flex')}
      {logo('h-10 w-10')}
      <nav
        ref={modulosRef}
        className={`flex min-w-0 items-center gap-1 overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
          colapsado ? 'order-none flex-1' : 'order-3 basis-full sm:order-none sm:basis-auto sm:flex-1'
        }`}
        aria-label="Módulos"
      >
        {modulos.map((m) => {
          const Icon = m.icon;
          const esActivo = activo?.key === m.key;
          return (
            <BotonLibre
              key={m.key}
              type="button"
              onClick={() => irAlModulo(m)}
              title={m.title}
              aria-label={m.title}
              aria-current={esActivo ? 'page' : undefined}
              className={`flex shrink-0 items-center gap-2 rounded-xl py-1.5 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
                colapsado ? 'px-1.5' : 'pl-1.5 pr-3'
              } ${
                esActivo
                  ? 'bg-gray-light text-black dark:bg-white/10 dark:text-white'
                  : 'text-body-color hover:bg-gray-light hover:text-black dark:text-body-color-dark dark:hover:bg-white/10 dark:hover:text-white'
              }`}
            >
              <span className={iconBox(esActivo)}>
                <Icon className="h-4 w-4" />
              </span>
              {!colapsado && <span>{m.corto}</span>}
            </BotonLibre>
          );
        })}
      </nav>
      {!colapsado && (
        <div className="order-2 ml-auto flex items-center gap-1.5 sm:order-none sm:ml-2 sm:gap-2">
          {userBlock(false)}
          {themeButton}
          {sessionButton(false)}
        </div>
      )}
      <div className="order-2 sm:order-none">{toggleBoton}</div>
    </header>
  );

  const listaSeccionesMenu = (clase: string) =>
    activo ? (
      <ul className={clase} aria-label={`Secciones de ${activo.title}`}>
        {activo.secciones.map((s, i) => {
          const SIcon = s.icon;
          const esActiva = seccionActiva === s.path;
          const cabecera = s.grupo && s.grupo !== activo.secciones[i - 1]?.grupo ? s.grupo : null;
          return (
            <li
              key={s.path}
              className={s.atajo ? 'mt-2 border-t border-black/10 pt-2 dark:border-white/10' : undefined}
            >
              {cabecera && (
                <p className="px-2.5 pb-1 pt-3 text-[10px] font-bold uppercase tracking-wider text-body-color/80 dark:text-body-color-dark/80">
                  {cabecera}
                </p>
              )}
              <Link
                to={s.path}
                aria-current={esActiva ? 'page' : undefined}
                className={`flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13px] font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
                  esActiva
                    ? 'bg-primary text-white shadow-btn'
                    : 'text-black hover:bg-gray-light dark:text-white dark:hover:bg-white/10'
                }`}
              >
                <SIcon className="h-4 w-4 shrink-0" />
                <span className="min-w-0 truncate">{s.title}</span>
                {s.path === RUTA_SOLICITUDES && <Insignia n={pendientes} activa={esActiva} />}
                {s.atajo && <VscArrowRight aria-hidden className="ml-auto h-3.5 w-3.5 shrink-0 opacity-60" />}
              </Link>
            </li>
          );
        })}
      </ul>
    ) : null;

  const secundarioVertical =
    hayPanel && activo ? (
      secundarioColapsado ? (
        <nav
          aria-label={`Menú de ${activo.title}`}
          className={`flex max-h-full shrink-0 animate-fadeIn flex-col items-center gap-2 self-start rounded-3xl p-2 ${surfaceSolida}`}
        >
          <BotonIcono
            etiqueta={`Mostrar el menú de ${activo.title}`}
            className="h-8 w-8 rounded-xl p-0"
            type="button"
            onClick={onToggleSecundario}
            aria-expanded={false}
          >
            {flechaLado(true)}
          </BotonIcono>
          <span className={iconBox(true)} title={activo.title}>
            <activo.icon className="h-4 w-4" />
          </span>
        </nav>
      ) : (
        <nav
          aria-label={`Menú de ${activo.title}`}
          className={`flex max-h-full min-w-[13rem] max-w-[17rem] shrink-0 animate-fadeIn flex-col self-start rounded-3xl p-3 ${surfaceSolida}`}
        >
          <div className="mb-2 flex items-center gap-2.5">
            <span className={iconBox(true)}>
              <activo.icon className="h-4 w-4" />
            </span>
            <p className="min-w-0 flex-1 truncate font-titulo text-base font-bold text-black dark:text-white">
              {activo.title}
            </p>
            <BotonIcono
              etiqueta={`Contraer el menú de ${activo.title}`}
              className="h-8 w-8 rounded-xl p-0"
              type="button"
              onClick={onToggleSecundario}
              aria-expanded
            >
              {flechaLado(false)}
            </BotonIcono>
          </div>
          {listaSeccionesMenu('min-h-0 flex-1 space-y-0.5 overflow-y-auto pr-0.5 [scrollbar-width:thin]')}
        </nav>
      )
    ) : null;

  const secundarioArriba =
    hayPanel && activo ? (
      <nav
        aria-label={`Menú de ${activo.title}`}
        className={`flex min-w-0 animate-fadeIn items-center gap-1.5 rounded-2xl p-2 ${secundarioColapsado ? 'sm:self-center' : '[contain:inline-size]'} ${surfaceSolida}`}
      >
        <span className={iconBox(true)} title={activo.title}>
          <activo.icon className="h-4 w-4" />
        </span>
        {secundarioColapsado && (
          <span className="min-w-0 flex-1 truncate pl-1 font-titulo text-sm font-bold text-black dark:text-white">
            {activo.title}
          </span>
        )}
        {!secundarioColapsado && (
          <>
            <span className="hidden shrink-0 pr-1 font-titulo text-sm font-bold text-black dark:text-white sm:block">
              {activo.title}
            </span>
            <ListaSeccionesArriba
              secciones={activo.secciones}
              seccionActiva={seccionActiva}
              pendientes={pendientes}
              titulo={activo.title}
            />
          </>
        )}
        <BotonIcono
          etiqueta={secundarioColapsado ? `Mostrar el menú de ${activo.title}` : `Contraer el menú de ${activo.title}`}
          className="ml-auto h-8 w-8 rounded-xl p-0"
          type="button"
          onClick={onToggleSecundario}
          aria-expanded={!secundarioColapsado}
        >
          {secundarioColapsado ? <VscChevronDown className="h-4 w-4" /> : <VscChevronUp className="h-4 w-4" />}
        </BotonIcono>
      </nav>
    ) : null;

  const seccionActual = activo?.secciones.find((x) => x.path === seccionActiva);
  const secundarioMovil =
    hayPanel && activo ? (
      <>
        <BotonLibre
          type="button"
          onClick={onToggleSecundario}
          aria-haspopup="dialog"
          aria-expanded={!secundarioColapsado}
          aria-label={`Abrir el menú de ${activo.title}`}
          className={`flex w-full animate-fadeIn items-center gap-2.5 rounded-2xl p-2 text-left sm:min-w-[16rem] ${surfaceSolida}`}
        >
          <span className={iconBox(true)}>
            <activo.icon className="h-4 w-4" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate font-titulo text-sm font-bold text-black dark:text-white">
              {activo.title}
            </span>
            {seccionActual && (
              <span className="block truncate text-[11px] text-body-color dark:text-body-color-dark">
                {seccionActual.title}
              </span>
            )}
          </span>
          {pendientes > 0 && activo.secciones.some((x) => x.path === RUTA_SOLICITUDES) && (
            <Insignia n={pendientes} activa={false} />
          )}
          <VscChevronDown className="mr-1 h-4 w-4 shrink-0 text-body-color" />
        </BotonLibre>
        <ModalBase isOpen={!secundarioColapsado} titulo={activo.title} icono={activo.icon} onClose={onToggleSecundario}>
          {listaSeccionesMenu('-mx-2 -my-2 space-y-0.5')}
        </ModalBase>
      </>
    ) : null;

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

  const rootPos =
    dock === 'top'
      ? 'inset-x-2 top-2 flex-col gap-3 sm:inset-x-0 sm:top-4 sm:items-center sm:px-4'
      : dock === 'left'
        ? 'left-4 top-4 bottom-4 items-start gap-3'
        : 'right-4 top-4 bottom-4 flex-row-reverse items-start gap-3';

  return (
    <>
      {dragZone && (
        <div className="pointer-events-none fixed inset-0 z-[55] select-none bg-black/20 font-fruitela">
          {zone('top', 'inset-x-4 top-4 h-[calc(20vh-1.5rem)]', 'Arriba')}
          {zone('left', 'left-4 top-[20vh] bottom-4 w-[calc(50vw-1.5rem)]', 'Izquierda')}
          {zone('right', 'right-4 top-[20vh] bottom-4 w-[calc(50vw-1.5rem)]', 'Derecha')}
        </div>
      )}

      <div
        ref={rootRef}
        className={`pointer-events-none fixed z-50 flex font-fruitela transition-transform duration-300 ease-out motion-reduce:transition-none [&>*]:pointer-events-auto ${rootPos} ${oculto ? '-translate-y-[130%]' : ''}`}
      >
        {vertical ? (
          <>
            {principalVertical}
            {secundarioVertical}
          </>
        ) : (
          <div className="flex w-full max-w-[calc(100vw-1rem)] flex-col gap-3 sm:w-fit sm:max-w-[calc(100vw-2rem)]">
            {principalArriba}
            {movil ? secundarioMovil : secundarioArriba}
          </div>
        )}
      </div>
    </>
  );
};
