import { kvGuardar, kvLeer } from './db';
import { conTiempo, enLinea, esErrorDeRed, SIN_DATOS_GUARDADOS } from './conexion';

const usuarioActual = (): number => {
  try {
    return Number(JSON.parse(sessionStorage.getItem('user') || 'null')?.id) || 0;
  } catch {
    return 0;
  }
};

const ESPERA_MS = 10000;

export const conRespaldo = async <T>(clave: string, cargar: () => Promise<T>): Promise<T> => {
  const llave = `${usuarioActual()}:${clave}`;
  const guardado = () => kvLeer<T>(llave).catch(() => null);
  if (!enLinea()) {
    const g = await guardado();
    if (g) return g.valor;
    throw new Error(SIN_DATOS_GUARDADOS);
  }
  try {
    const valor = await conTiempo(cargar(), ESPERA_MS);
    kvGuardar(llave, valor).catch(() => undefined);
    return valor;
  } catch (causa) {
    if (esErrorDeRed(causa)) {
      const g = await guardado();
      if (g) return g.valor;
    }
    throw causa;
  }
};
