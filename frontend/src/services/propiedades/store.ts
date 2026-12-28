import { MODO_DEMO } from '../../config/env';
import { propiedadesApi } from './api';
import { type Resultado } from '../../components/propiedades/types';
import { avisar, estado, reemplazarEstado, vacio } from './estadoLocal';
import { accionesDemo } from './accionesDemo';
import { comoErrorApp } from '../../utils/errores';

export { leerEstado, suscribir } from './estadoLocal';
export * from './lecturas';

export interface EstadoCarga {
  cargando: boolean;
  cargado: boolean;
  error: string | null;
  usuarioId: number | null;
}
let carga: EstadoCarga = { cargando: false, cargado: MODO_DEMO, error: null, usuarioId: null };
export const leerCarga = (): EstadoCarga => carga;
const ponerCarga = (c: Partial<EstadoCarga>) => {
  carga = { ...carga, ...c };
  avisar();
};

let pendiente: Promise<void> | null = null;
export const cargarEstado = (usuarioId: number | null = carga.usuarioId): Promise<void> => {
  if (MODO_DEMO) return Promise.resolve();
  if (pendiente) return pendiente;
  ponerCarga({ cargando: true, error: null });
  pendiente = (async () => {
    try {
      const d = await propiedadesApi.estado();
      reemplazarEstado({ ...vacio(), ...d, propiedadActiva: estado.propiedadActiva });
      ponerCarga({ cargando: false, cargado: true, error: null, usuarioId });
    } catch (causa) {
      const e = comoErrorApp(causa);
      ponerCarga({ cargando: false, error: e?.message || 'No se pudo leer Propiedades del servidor' });
    } finally {
      pendiente = null;
    }
  })();
  return pendiente;
};

export const reiniciarEstado = () => {
  if (MODO_DEMO) return;
  reemplazarEstado(vacio());
  ponerCarga({ cargado: false, cargando: false, error: null, usuarioId: null });
};

type Demo = typeof accionesDemo;
type SinElegir = Omit<Demo, 'elegirPropiedad'>;
export type Acciones = { [K in keyof SinElegir]: (...a: Parameters<SinElegir[K]>) => Promise<Resultado> } & {
  elegirPropiedad: Demo['elegirPropiedad'];
};

const { elegirPropiedad, ...enMemoria } = accionesDemo;
const construir = (): Acciones => {
  const salida: Record<string, unknown> = { elegirPropiedad };
  (Object.keys(enMemoria) as (keyof SinElegir)[]).forEach((k) => {
    salida[k] = MODO_DEMO
      ? async (...a: unknown[]) => (enMemoria[k] as unknown as (...x: unknown[]) => Resultado)(...a)
      : async (...a: unknown[]) => {
          const r = await (propiedadesApi as unknown as Record<string, (...x: unknown[]) => Promise<Resultado>>)[k](
            ...a,
          );
          if (r.ok) await cargarEstado();
          return r as Resultado;
        };
  });
  return salida as Acciones;
};
export const acciones: Acciones = construir();
