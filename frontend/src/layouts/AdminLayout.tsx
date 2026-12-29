import { Suspense, useCallback, useEffect, useState, type Dispatch, type SetStateAction } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Loading } from '../components/ui/Loading';
import { Sidebar, Dock, type MedidaMenu } from '../components/layout/Sidebar';
import { Header } from '../components/layout/Header';
import { BannerSinConexion } from '../components/offline/BannerSinConexion';
import { useEnvioAutomatico, type AvisoCola } from '../offline/cola';
import { useToast } from '../contexts/ToastContext';
import { useAuth } from '../contexts/AuthContext';
import { precargarSinConexion } from '../offline/precarga';
import { LayoutContext } from './LayoutContext';

const DOCK_KEY = 'sidebar-dock';
const COLAPSADO_KEY = 'menu-contraido';
const SECUNDARIO_KEY = 'menu-secundario-contraido';
const REM = 16;
const DESKTOP_QUERY = '(min-width: 992px)';
const INMERSIVO_QUERY = '(min-width: 1024px)';
const RUTAS_INMERSIVAS = ['/admin/trials'];

const readDock = (): Dock => {
  try {
    const saved = localStorage.getItem(DOCK_KEY);
    if (saved === 'left' || saved === 'right' || saved === 'top') return saved;
  } catch {}
  return 'left';
};

const readFlag = (key: string): boolean => {
  try {
    return localStorage.getItem(key) === '1';
  } catch {
    return false;
  }
};

export const AdminLayout = () => {
  const [dock, setDock] = useState<Dock>(readDock);
  const [colapsado, setColapsado] = useState<boolean>(() => readFlag(COLAPSADO_KEY));
  const [secundarioColapsado, setSecundarioColapsado] = useState<boolean>(() => readFlag(SECUNDARIO_KEY));
  const [medida, setMedida] = useState<MedidaMenu | null>(null);
  const [isDesktop, setIsDesktop] = useState(() => window.matchMedia(DESKTOP_QUERY).matches);
  const [colapsadoMovil, setColapsadoMovil] = useState(true);
  const [secundarioMovilAbierto, setSecundarioMovilAbierto] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia(DESKTOP_QUERY);
    const onChange = () => setIsDesktop(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const { pathname } = useLocation();
  const toast = useToast();
  const alAvisoCola = useCallback(
    (a: AvisoCola) => {
      if (a.enviadas > 0)
        toast.success(
          a.enviadas === 1 ? 'Solicitud enviada' : `${a.enviadas} solicitudes enviadas`,
          'Se enviaron las que habías guardado sin conexión.',
        );
      if (a.errores.length > 0)
        toast.error('Una solicitud necesita atención', `${a.errores[0].placa}: ${a.errores[0].motivo}`);
    },
    [toast],
  );
  useEnvioAutomatico(alAvisoCola);
  const { tienePermiso } = useAuth();
  const usaMiVehiculo = tienePermiso('mi_vehiculo');
  useEffect(() => {
    if (!usaMiVehiculo) return;
    const intentar = () => {
      if (document.visibilityState === 'visible') precargarSinConexion();
    };
    const alVolverInternet = () => precargarSinConexion(true);
    intentar();
    window.addEventListener('online', alVolverInternet);
    document.addEventListener('visibilitychange', intentar);
    return () => {
      window.removeEventListener('online', intentar);
      document.removeEventListener('visibilitychange', intentar);
    };
  }, [usaMiVehiculo]);
  useEffect(() => setSecundarioMovilAbierto(false), [pathname]);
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
    } catch {}
  };

  const alternar = (setter: Dispatch<SetStateAction<boolean>>, key: string) => () =>
    setter((v) => {
      const siguiente = !v;
      try {
        localStorage.setItem(key, siguiente ? '1' : '0');
      } catch {}
      return siguiente;
    });

  const effectiveDock: Dock = isDesktop ? dock : 'top';

  const horizontal = effectiveDock === 'top';
  const espacioPx = medida ? (horizontal ? 0 : medida.ancho + 24) : horizontal ? 0 : 17.5 * REM;
  const altoPx = medida ? (horizontal ? medida.alto + 24 : 0) : horizontal ? 9 * REM : 0;
  const espacioRem = espacioPx / REM;
  const altoRem = altoPx / REM;
  const estiloContenido =
    effectiveDock === 'left'
      ? { paddingLeft: `${espacioPx}px` }
      : effectiveDock === 'right'
        ? { paddingRight: `${espacioPx}px` }
        : { paddingTop: `${altoPx}px` };
  const animar = 'transition-[padding] duration-300 ease-out motion-reduce:transition-none';

  return (
    <LayoutContext.Provider value={{ dock: effectiveDock, inmersivo, espacioRem, altoRem }}>
      <div
        className={`${inmersivo ? 'fixed inset-0 overflow-hidden' : 'min-h-screen'} bg-gray-light font-fruitela dark:bg-bg-color-dark`}
      >
        <a
          href="#contenido"
          onClick={(e) => {
            e.preventDefault();
            document.getElementById('contenido')?.focus();
          }}
          className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[999999] focus:rounded-lg focus:bg-white focus:px-3 focus:py-2 focus:text-xs focus:font-bold focus:text-primary focus:shadow-lg"
        >
          Saltar al contenido
        </a>
        <Sidebar
          dock={effectiveDock}
          onDockChange={changeDock}
          canDock={isDesktop}
          colapsado={isDesktop ? colapsado : colapsadoMovil}
          onToggleColapsado={isDesktop ? alternar(setColapsado, COLAPSADO_KEY) : () => setColapsadoMovil((v) => !v)}
          secundarioColapsado={isDesktop ? secundarioColapsado : !secundarioMovilAbierto}
          onToggleSecundario={
            isDesktop ? alternar(setSecundarioColapsado, SECUNDARIO_KEY) : () => setSecundarioMovilAbierto((v) => !v)
          }
          onMedida={setMedida}
        />
        {inmersivo ? (
          <>
            <Suspense fallback={<Loading />}>
              <Outlet />
            </Suspense>
            <div
              className={`pointer-events-none absolute inset-x-0 top-0 z-20 ${animar} [&_header>*]:pointer-events-auto`}
              style={estiloContenido}
            >
              <Header />
            </div>
          </>
        ) : (
          <div className={animar} style={estiloContenido}>
            <Header />
            <BannerSinConexion />
            <main id="contenido" tabIndex={-1} className="px-4 pb-8 pt-4 outline-none sm:px-6 sm:pt-5">
              <div className="mx-auto w-full max-w-7xl">
                <Suspense fallback={<Loading variante="bloque" />}>
                  <Outlet />
                </Suspense>
              </div>
            </main>
          </div>
        )}
      </div>
    </LayoutContext.Provider>
  );
};
