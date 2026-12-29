import { useCallback, useEffect, useState } from 'react';
import { API_URL } from '../config/index';
import type { CrearSolicitud } from '../components/vehiculos/solicitudes/types';
import { colaBorrar, colaGuardar, colaTodos } from './db';
import { conTiempo, enLinea } from './conexion';

export type EstadoPendiente = 'PENDIENTE' | 'ENVIANDO' | 'ERROR';

export interface PendienteSolicitud {
  id: string;
  tipo: 'solicitud_mantenimiento';
  usuarioId: number;
  activoId: string | number;
  placa: string;
  datos: CrearSolicitud;
  creadaEn: string;
  estado: EstadoPendiente;
  intentos: number;
  error?: string;
}

export interface AvisoCola {
  tipo: 'cambio';
  enviadas: number;
  errores: { placa: string; motivo: string }[];
  sesion: boolean;
}

const CANAL = 'gf-cola';
const ETIQUETA_SYNC = 'gf-cola';
const REINTENTO_MS = 60000;
const REINTENTO_PERIODICO_MS = 15 * 60 * 1000;

const sesionActual = () => {
  try {
    const token = sessionStorage.getItem('token');
    const usuarioId = Number(JSON.parse(sessionStorage.getItem('user') || 'null')?.id) || 0;
    return token && usuarioId ? { token, usuarioId, apiUrl: API_URL } : null;
  } catch {
    return null;
  }
};

export const hayServiceWorker = () => typeof navigator !== 'undefined' && 'serviceWorker' in navigator;

const avisarCambio = () => {
  try {
    const canal = new BroadcastChannel(CANAL);
    canal.postMessage({ tipo: 'cambio', enviadas: 0, errores: [], sesion: false });
    canal.close();
  } catch {
    return;
  }
};

export const colaSolicitudes = {
  disponible: () => hayServiceWorker() && typeof indexedDB !== 'undefined',

  encolar: async (activoId: string | number, placa: string, datos: CrearSolicitud, id?: string) => {
    const sesion = sesionActual();
    if (!sesion) throw new Error('Inicia sesión para guardar la solicitud');
    const item: PendienteSolicitud = {
      id: id ?? crypto.randomUUID(),
      tipo: 'solicitud_mantenimiento',
      usuarioId: sesion.usuarioId,
      activoId,
      placa,
      datos,
      creadaEn: new Date().toISOString(),
      estado: 'PENDIENTE',
      intentos: 0,
    };
    await colaGuardar(item);
    avisarCambio();
    colaSolicitudes.programarEnvio();
    colaSolicitudes.enviarAhora();
    return item;
  },

  listar: async (): Promise<PendienteSolicitud[]> => {
    const sesion = sesionActual();
    if (!sesion) return [];
    try {
      const todos = await colaTodos<PendienteSolicitud>();
      return todos.filter((i) => i.usuarioId === sesion.usuarioId).sort((a, b) => (a.creadaEn < b.creadaEn ? -1 : 1));
    } catch {
      return [];
    }
  },

  descartar: async (id: string) => {
    await colaBorrar(id);
    avisarCambio();
  },

  reintentar: async (item: PendienteSolicitud) => {
    await colaGuardar({ ...item, estado: 'PENDIENTE', intentos: 0, error: undefined });
    avisarCambio();
    colaSolicitudes.programarEnvio();
    colaSolicitudes.enviarAhora();
  },

  programarEnvio: async () => {
    if (!hayServiceWorker()) return;
    try {
      const registro = (await conTiempo(navigator.serviceWorker.ready, 3000)) as ServiceWorkerRegistration & {
        sync?: { register: (e: string) => Promise<void> };
        periodicSync?: { register: (e: string, o: { minInterval: number }) => Promise<void> };
      };
      await registro.sync?.register(ETIQUETA_SYNC).catch(() => undefined);
      await registro.periodicSync
        ?.register(ETIQUETA_SYNC, { minInterval: REINTENTO_PERIODICO_MS })
        .catch(() => undefined);
    } catch {
      return;
    }
  },

  enviarAhora: async () => {
    if (!hayServiceWorker() || !enLinea()) return;
    const sesion = sesionActual();
    if (!sesion) return;
    try {
      const registro = await conTiempo(navigator.serviceWorker.ready, 3000);
      registro.active?.postMessage({ tipo: 'flush', sesion });
    } catch {
      return;
    }
  },

  alCambiar: (fn: (aviso: AvisoCola) => void) => {
    if (typeof BroadcastChannel === 'undefined') return () => undefined;
    const canal = new BroadcastChannel(CANAL);
    canal.onmessage = (e: MessageEvent<AvisoCola>) => fn(e.data);
    return () => canal.close();
  },
};

export const useColaSolicitudes = () => {
  const [pendientes, setPendientes] = useState<PendienteSolicitud[]>([]);
  const recargar = useCallback(() => {
    colaSolicitudes.listar().then(setPendientes);
  }, []);
  useEffect(() => {
    recargar();
    return colaSolicitudes.alCambiar(recargar);
  }, [recargar]);
  return { pendientes, recargar };
};

export const useEnvioAutomatico = (alAviso?: (aviso: AvisoCola) => void) => {
  useEffect(() => {
    if (!colaSolicitudes.disponible()) return;
    const intentar = async () => {
      if ((await colaSolicitudes.listar()).some((i) => i.estado !== 'ERROR')) colaSolicitudes.enviarAhora();
    };
    const alVolver = () => {
      if (document.visibilityState === 'visible') intentar();
    };
    intentar();
    window.addEventListener('online', intentar);
    document.addEventListener('visibilitychange', alVolver);
    const reloj = setInterval(intentar, REINTENTO_MS);
    const quitar = alAviso ? colaSolicitudes.alCambiar(alAviso) : undefined;
    return () => {
      window.removeEventListener('online', intentar);
      document.removeEventListener('visibilitychange', alVolver);
      clearInterval(reloj);
      quitar?.();
    };
  }, [alAviso]);
};
