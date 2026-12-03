import { useCallback, useEffect, useState } from 'react';

const CLAVE_INTENTOS = 'signin_attempts';
const CLAVE_BLOQUEO = 'signin_lockout_until';
const MAX_INTENTOS = 5;
const BLOQUEO_MS = 15 * 60 * 1000;

/**
 * Bloqueo del login tras varios intentos fallidos (se guarda en localStorage).
 * `segundosRestantes` > 0 significa que el acceso está bloqueado.
 */
export const useLoginLockout = () => {
  const [segundosRestantes, setSegundosRestantes] = useState(0);

  useEffect(() => {
    const revisar = () => {
      const hasta = localStorage.getItem(CLAVE_BLOQUEO);
      if (!hasta) return;
      const restante = Math.ceil((new Date(hasta).getTime() - Date.now()) / 1000);
      if (restante > 0) {
        setSegundosRestantes(restante);
      } else {
        localStorage.removeItem(CLAVE_BLOQUEO);
        localStorage.removeItem(CLAVE_INTENTOS);
        setSegundosRestantes(0);
      }
    };
    revisar();
    const id = setInterval(revisar, 1000);
    return () => clearInterval(id);
  }, []);

  /** Registra un intento fallido. Devuelve cuántos intentos van y si quedó bloqueado. */
  const registrarFallo = useCallback(() => {
    const intentos = Number(localStorage.getItem(CLAVE_INTENTOS) || 0) + 1;
    localStorage.setItem(CLAVE_INTENTOS, String(intentos));
    if (intentos >= MAX_INTENTOS) {
      localStorage.setItem(CLAVE_BLOQUEO, new Date(Date.now() + BLOQUEO_MS).toISOString());
      setSegundosRestantes(BLOQUEO_MS / 1000);
      return { intentos, bloqueado: true };
    }
    return { intentos, bloqueado: false };
  }, []);

  const limpiar = useCallback(() => {
    localStorage.removeItem(CLAVE_INTENTOS);
    localStorage.removeItem(CLAVE_BLOQUEO);
    setSegundosRestantes(0);
  }, []);

  return { segundosRestantes, bloqueado: segundosRestantes > 0, registrarFallo, limpiar, maxIntentos: MAX_INTENTOS };
};
