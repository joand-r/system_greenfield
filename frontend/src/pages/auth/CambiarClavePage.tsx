import React, { useState } from 'react';
import { VscShield, VscLoading, VscCheck, VscColorMode, VscKey } from 'react-icons/vsc';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { useToast } from '../../contexts/ToastContext';
import { PasswordInput } from '../../components/auth';
import { MarcaGreenfield } from '../../components/marca';

const inputClass =
  'h-12 w-full rounded-full border border-stroke bg-white px-5 text-sm font-medium text-black placeholder-body-color shadow-sm transition-all focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 dark:border-stroke-dark dark:bg-gray-dark/40 dark:text-white dark:focus:border-white/40 dark:focus:ring-white/10';

/**
 * Pantalla obligatoria: la clave actual es temporal (la generó un administrador).
 * La persona elige la suya y recién entonces puede usar el sistema.
 */
export const CambiarClavePage: React.FC = () => {
  const { user, completarCambioClave, logout } = useAuth();
  const { toggleTheme } = useTheme();
  const toast = useToast();

  // Quien entra con usuario usa PIN de 4 a 6 dígitos; quien entra con correo, contraseña
  const esPin = !user?.email;
  const [nueva, setNueva] = useState('');
  const [repetir, setRepetir] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  const validar = (): string => {
    if (esPin) {
      if (!/^\d{4,6}$/.test(nueva)) return 'El PIN debe tener de 4 a 6 dígitos';
      if (/^(\d)\1+$/.test(nueva)) return 'El PIN no puede tener todos los dígitos iguales';
    } else if (nueva.length < 8) {
      return 'La contraseña debe tener al menos 8 caracteres';
    }
    if (nueva !== repetir) return `${esPin ? 'Los PIN' : 'Las contraseñas'} no coinciden`;
    return '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const problema = validar();
    if (problema) {
      setError(problema);
      return;
    }
    setError('');
    setEnviando(true);
    try {
      await completarCambioClave(nueva);
      toast.success(esPin ? 'PIN actualizado' : 'Contraseña actualizada', 'Ya puedes usar el sistema');
    } catch (err: any) {
      setError(err.message || 'No se pudo guardar. Intenta de nuevo');
      setEnviando(false);
    }
  };

  const etiqueta = esPin ? 'PIN' : 'contraseña';

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-light p-3 font-fruitela dark:bg-bg-color-dark sm:p-6">
      <div className="w-full max-w-md overflow-hidden rounded-[2rem] bg-white p-6 shadow-two dark:bg-dark sm:p-10">
        <header className="flex items-center justify-between">
          <MarcaGreenfield tono="oscuro" tamano="pequeno" />
          <button onClick={toggleTheme} className="flex h-9 w-9 items-center justify-center rounded-full text-body-color transition-colors hover:text-black dark:text-body-color-dark dark:hover:text-white" title="Cambiar tema" aria-label="Cambiar tema">
            <VscColorMode className="h-5 w-5" />
          </button>
        </header>

        <div className="mt-8 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary dark:bg-white/10 dark:text-white">
          <VscKey className="h-6 w-6" />
        </div>
        <h1 className="mt-4 font-titulo text-3xl font-bold tracking-tight text-black dark:text-white">Elige tu {etiqueta}</h1>
        <p className="mt-2 text-sm text-body-color dark:text-body-color-dark">
          Hola{user?.nombre ? `, ${user.nombre.split(' ')[0]}` : ''}. Entraste con una clave temporal. Elige tu {etiqueta} nuevo para continuar: solo tú lo conocerás.
        </p>

        {error && (
          <div className="mt-6 flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-4 text-xs font-semibold text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-400">
            <VscShield className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <PasswordInput
            required
            autoFocus
            autoComplete="new-password"
            aria-label={`${esPin ? 'PIN' : 'Contraseña'} nuevo`}
            inputMode={esPin ? 'numeric' : undefined}
            maxLength={esPin ? 6 : 72}
            value={nueva}
            onChange={(e) => setNueva(esPin ? e.target.value.replace(/\D/g, '') : e.target.value)}
            placeholder={esPin ? 'PIN nuevo (4 a 6 dígitos)' : 'Contraseña nueva (mínimo 8 caracteres)'}
            className={inputClass}
          />
          <PasswordInput
            required
            autoComplete="new-password"
            aria-label={`Repite el ${esPin ? 'PIN' : 'contraseña'}`}
            inputMode={esPin ? 'numeric' : undefined}
            maxLength={esPin ? 6 : 72}
            value={repetir}
            onChange={(e) => setRepetir(esPin ? e.target.value.replace(/\D/g, '') : e.target.value)}
            placeholder={`Repite tu ${etiqueta}`}
            className={inputClass}
          />

          <button
            type="submit"
            disabled={enviando}
            className="!mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-6 text-sm font-bold text-white shadow-btn transition-all duration-200 hover:bg-primary/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {enviando ? (
              <VscLoading className="h-5 w-5 animate-spin" />
            ) : (
              <>
                <VscCheck className="h-5 w-5" />
                <span>Guardar y continuar</span>
              </>
            )}
          </button>
        </form>

        <button type="button" onClick={logout} className="mt-5 w-full text-center text-xs font-bold text-body-color hover:underline dark:text-body-color-dark">
          Salir
        </button>
      </div>
    </div>
  );
};
