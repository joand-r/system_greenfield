import { BotonRegresar } from '@/components/ui/BotonRegresar';
import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { VscSignIn, VscShield, VscLoading, VscColorMode, VscArrowRight } from 'react-icons/vsc';
import { authService } from '../../services/auth.service';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { useLoginLockout } from '../../hooks/useLoginLockout';
import { ImageSlideshow, PasswordInput } from '../../components/auth';
import { MarcaGreenfield } from '../../components/marca';

// Fotos del panel izquierdo: basta con copiar imágenes (jpg, png o webp) a src/assets/login
const IMAGENES: string[] = Object.entries(
  import.meta.glob('../../assets/login/*.{jpg,jpeg,png,webp,JPG,JPEG,PNG,WEBP}', { eager: true, query: '?url', import: 'default' }) as Record<string, string>
)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([, url]) => url);

const inputClass =
  'h-12 w-full rounded-full border border-stroke bg-white px-5 text-sm font-medium text-black placeholder-body-color shadow-sm transition-all focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 dark:border-stroke-dark dark:bg-gray-dark/40 dark:text-white dark:focus:border-white/40 dark:focus:ring-white/10';

export const LoginPage = () => {
  const [identificador, setIdentificador] = useState('');
  const [recordar, setRecordar] = useState(true);
  /** Paso 2: ya se sabe quién es y qué clave pide */
  const [cuenta, setCuenta] = useState<{ tipo: 'PASSWORD' | 'PIN'; nombre: string } | null>(null);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  const { login, isAuthenticated } = useAuth();
  const { toggleTheme } = useTheme();
  const navigate = useNavigate();
  const bloqueo = useLoginLockout();
  const conUsuario = cuenta?.tipo === 'PIN';

  useEffect(() => {
    if (isAuthenticated) navigate('/admin/panel', { replace: true });
  }, [isAuthenticated, navigate]);

  const cambiarCuenta = () => {
    setCuenta(null);
    setPassword('');
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Paso 1: se escribe el correo o usuario y se confirma que existe
    if (!cuenta) {
      setEnviando(true);
      try {
        setCuenta(await authService.identificar(identificador.trim()));
      } catch (err: any) {
        setError(err.message || 'No encontramos ese correo o usuario');
      } finally {
        setEnviando(false);
      }
      return;
    }

    if (bloqueo.bloqueado) {
      setError(`Límite superado. Intenta de nuevo en ${bloqueo.segundosRestantes}s`);
      return;
    }

    setEnviando(true);
    try {
      await login(identificador.trim(), password, recordar);
      bloqueo.limpiar();
      navigate('/admin/panel', { replace: true });
    } catch (err: any) {
      const { intentos, bloqueado } = bloqueo.registrarFallo();
      setError(bloqueado ? 'Acceso bloqueado por 15 minutos tras 5 intentos fallidos' : err.message || `Credenciales inválidas. Intento ${intentos} de ${bloqueo.maxIntentos}.`);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-light p-3 font-fruitela dark:bg-bg-color-dark sm:p-6">
      <div className="grid w-full max-w-6xl overflow-hidden rounded-[2rem] bg-white shadow-two dark:bg-dark lg:min-h-[640px] lg:grid-cols-2">
        <ImageSlideshow imagenes={IMAGENES} className="hidden lg:block">
          <p className="max-w-xs text-sm text-white/80">Control y seguimiento de activos, líneas y movimientos en un solo lugar.</p>
        </ImageSlideshow>

        <section className="flex flex-col px-6 py-6 sm:px-12">
          <header className="flex items-center justify-between">
            <Link to="/" aria-label="Inicio">
              <MarcaGreenfield tono="oscuro" tamano="pequeno" />
            </Link>
            <div className="flex items-center gap-1">
              <BotonRegresar a="/" destino="la página de inicio" />
              <button onClick={toggleTheme} className="flex h-9 w-9 items-center justify-center rounded-full text-body-color transition-colors hover:text-black dark:text-body-color-dark dark:hover:text-white" title="Cambiar tema" aria-label="Cambiar tema">
                <VscColorMode className="h-5 w-5" />
              </button>
            </div>
          </header>

          <div className="flex flex-1 items-center">
            <div className="mx-auto w-full max-w-sm py-10">
              <h1 className="font-titulo text-4xl font-bold tracking-tight text-black dark:text-white">Iniciar Sesión</h1>
              <p className="mt-2 text-sm text-body-color dark:text-body-color-dark">Sistema de Gestión Administrativa</p>

              {error && (
                <div className="mt-6 flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-4 text-xs font-semibold text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-400">
                  <VscShield className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-8 space-y-4">
                {!cuenta ? (
                  <input type="text" required autoFocus autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} aria-label="Correo o usuario" value={identificador} onChange={(e) => setIdentificador(e.target.value)} placeholder="Correo o usuario" className={inputClass} />
                ) : (
                  <>
                    <div className="flex items-center justify-between gap-3 rounded-2xl bg-gray-light px-4 py-3 dark:bg-white/5">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-black dark:text-white">{cuenta.nombre}</p>
                        <p className="truncate text-xs text-body-color dark:text-body-color-dark">{identificador.trim()}</p>
                      </div>
                      <button type="button" onClick={cambiarCuenta} className="shrink-0 text-xs font-bold text-primary hover:underline dark:text-white">
                        Cambiar
                      </button>
                    </div>
                    <PasswordInput required autoFocus autoComplete="current-password" aria-label={conUsuario ? 'PIN' : 'Contraseña'} inputMode={conUsuario ? 'numeric' : undefined} value={password} onChange={(e) => setPassword(e.target.value)} placeholder={conUsuario ? 'PIN' : 'Contraseña'} className={inputClass} />

                    <label className="flex cursor-pointer items-center gap-2.5 px-2 text-xs font-semibold text-body-color dark:text-body-color-dark">
                      <input type="checkbox" checked={recordar} onChange={(e) => setRecordar(e.target.checked)} className="h-4 w-4 accent-primary" />
                      Recordar este dispositivo
                    </label>
                  </>
                )}

                <button
                  type="submit"
                  disabled={enviando || bloqueo.bloqueado}
                  className="!mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-6 text-sm font-bold text-white shadow-btn transition-all duration-200 hover:bg-primary/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {enviando ? (
                    <VscLoading className="h-5 w-5 animate-spin" />
                  ) : cuenta ? (
                    <>
                      <VscSignIn className="h-5 w-5" />
                      <span>Iniciar Sesión</span>
                    </>
                  ) : (
                    <>
                      <span>Continuar</span>
                      <VscArrowRight className="h-5 w-5" />
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>

          <footer className="text-xs text-body-color dark:text-body-color-dark">© {new Date().getFullYear()}</footer>
        </section>
      </div>
    </div>
  );
};
