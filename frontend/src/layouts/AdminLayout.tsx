import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar, Dock } from '../components/layout/Sidebar';
import { Header } from '../components/layout/Header';
import { LayoutContext } from './LayoutContext';

const DOCK_KEY = 'sidebar-dock';
const DESKTOP_QUERY = '(min-width: 992px)';
// Pantallas donde Trials se ve a pantalla completa (el mapa llena todo y el menú flota encima)
const INMERSIVO_QUERY = '(min-width: 1024px)';
const RUTAS_INMERSIVAS = ['/admin/trials'];

const readDock = (): Dock => {
  try {
    const saved = localStorage.getItem(DOCK_KEY);
    if (saved === 'left' || saved === 'right' || saved === 'top') return saved;
  } catch {
    /* sin acceso a localStorage: usamos el valor por defecto */
  }
  return 'left';
};

// Espacio que el menú flotante le quita al contenido según su posición
const contentPadding: Record<Dock, string> = {
  left: 'pl-[17.5rem]',
  right: 'pr-[17.5rem]',
  top: 'pt-24',
};

export const AdminLayout = () => {
  const [dock, setDock] = useState<Dock>(readDock);
  const [isDesktop, setIsDesktop] = useState(() => window.matchMedia(DESKTOP_QUERY).matches);

  useEffect(() => {
    const mq = window.matchMedia(DESKTOP_QUERY);
    const onChange = () => setIsDesktop(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const { pathname } = useLocation();
  const [ancho, setAncho] = useState(() => window.matchMedia(INMERSIVO_QUERY).matches);
  useEffect(() => {
    const mq = window.matchMedia(INMERSIVO_QUERY);
    const onChange = () => setAncho(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  const inmersivo = ancho && RUTAS_INMERSIVAS.includes(pathname.replace(/\/+$/, ''));

  const changeDock = (next: Dock) => {
    setDock(next);
    try {
      localStorage.setItem(DOCK_KEY, next);
    } catch {
      /* ignorar */
    }
  };

  // En pantallas chicas el menú siempre va arriba
  const effectiveDock: Dock = isDesktop ? dock : 'top';

  return (
    <LayoutContext.Provider value={{ dock: effectiveDock, inmersivo }}>
      <div className={`${inmersivo ? 'fixed inset-0 overflow-hidden' : 'min-h-screen'} bg-gray-light font-fruitela dark:bg-bg-color-dark`}>
        <Sidebar dock={effectiveDock} onDockChange={changeDock} canDock={isDesktop} />
        {inmersivo ? (
          <>
            {/* La página llena toda la pantalla; Regresar y el título flotan sobre ella */}
            <Outlet />
            <div className={`pointer-events-none absolute inset-x-0 top-0 z-20 ${contentPadding[effectiveDock]} [&_header>*]:pointer-events-auto`}>
              <Header />
            </div>
          </>
        ) : (
          <div className={contentPadding[effectiveDock]}>
            <Header />
            <main className="px-8 pb-8 pt-5">
              <div className="mx-auto w-full max-w-7xl">
                <Outlet />
              </div>
            </main>
          </div>
        )}
      </div>
    </LayoutContext.Provider>
  );
};
