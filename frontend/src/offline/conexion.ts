import { useEffect, useState } from 'react';

export const enLinea = () => (typeof navigator === 'undefined' ? true : navigator.onLine !== false);

export const SIN_DATOS_GUARDADOS = 'Sin conexión y sin datos guardados. Abre la app una vez con internet.';

export const esErrorDeRed = (causa: unknown): boolean => {
  if (!causa || typeof causa !== 'object') return false;
  const e = causa as { name?: string; message?: string; status?: number };
  if (e instanceof TypeError || e.name === 'AbortError' || e.message === 'TIMEOUT') return true;
  return e.status === 0 || e.status === 502 || e.status === 503 || e.status === 504;
};

export const conTiempo = <T>(promesa: Promise<T>, ms: number): Promise<T> =>
  new Promise<T>((resolver, rechazar) => {
    const reloj = setTimeout(() => rechazar(new Error('TIMEOUT')), ms);
    promesa.then(
      (v) => {
        clearTimeout(reloj);
        resolver(v);
      },
      (e) => {
        clearTimeout(reloj);
        rechazar(e);
      },
    );
  });

export const useEnLinea = (): boolean => {
  const [conectado, setConectado] = useState(enLinea);
  useEffect(() => {
    const alCambiar = () => setConectado(enLinea());
    window.addEventListener('online', alCambiar);
    window.addEventListener('offline', alCambiar);
    return () => {
      window.removeEventListener('online', alCambiar);
      window.removeEventListener('offline', alCambiar);
    };
  }, []);
  return conectado;
};
