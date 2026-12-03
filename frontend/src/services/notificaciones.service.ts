import api from './api';
import { MODO_DEMO } from '../config';

/**
 * Avisos push al celular (service worker + Web Push).
 * Un dispositivo pertenece al último usuario que inició sesión en él: al entrar se vuelve a registrar a su nombre.
 */
const dato = <T,>(r: any): T => (r?.data?.data !== undefined ? r.data.data : r.data) as T;

export type EstadoPush =
  | 'NO_SOPORTADO' // el navegador no permite push
  | 'IPHONE_SIN_INSTALAR' // iPhone/iPad: solo funciona con la app agregada a la pantalla de inicio
  | 'BLOQUEADO' // el usuario negó el permiso en el navegador
  | 'DESACTIVADO' // aún no se activa en este dispositivo
  | 'ACTIVADO';

const esIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const instalada = () => window.matchMedia?.('(display-mode: standalone)').matches || (navigator as any).standalone === true;
const hayPush = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

const aBytes = (b64: string): Uint8Array => {
  const pad = '='.repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
};

const registro = async () => {
  await navigator.serviceWorker.register('/sw.js');
  return navigator.serviceWorker.ready;
};

const enviar = async (sub: PushSubscription) => {
  const j = sub.toJSON();
  await api.post('/notificaciones/suscribir', { endpoint: j.endpoint, p256dh: j.keys?.p256dh, auth: j.keys?.auth });
};

let demoActivado = false;

export const notificacionesService = {
  estado: async (): Promise<EstadoPush> => {
    if (MODO_DEMO) return demoActivado ? 'ACTIVADO' : 'DESACTIVADO';
    if (!hayPush()) return esIOS() && !instalada() ? 'IPHONE_SIN_INSTALAR' : 'NO_SOPORTADO';
    if (Notification.permission === 'denied') return 'BLOQUEADO';
    if (Notification.permission === 'granted') {
      const sub = await (await navigator.serviceWorker.getRegistration('/'))?.pushManager.getSubscription();
      return sub ? 'ACTIVADO' : 'DESACTIVADO';
    }
    return 'DESACTIVADO';
  },

  /** Pide permiso y registra este dispositivo para el usuario actual */
  activar: async (): Promise<EstadoPush> => {
    if (MODO_DEMO) {
      demoActivado = true;
      return 'ACTIVADO';
    }
    if (!hayPush()) return notificacionesService.estado();
    const { activo, clave } = dato<{ activo: boolean; clave: string | null }>(await api.get('/notificaciones/clave'));
    if (!activo || !clave) throw new Error('Los avisos al celular aún no están configurados en el servidor');
    const permiso = await Notification.requestPermission();
    if (permiso !== 'granted') return permiso === 'denied' ? 'BLOQUEADO' : 'DESACTIVADO';
    const reg = await registro();
    const sub = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: aBytes(clave) as BufferSource }));
    await enviar(sub);
    return 'ACTIVADO';
  },

  /** Deja de recibir avisos en este dispositivo */
  desactivar: async (): Promise<void> => {
    if (MODO_DEMO) {
      demoActivado = false;
      return;
    }
    if (!hayPush()) return;
    const sub = await (await navigator.serviceWorker.getRegistration('/'))?.pushManager.getSubscription();
    if (!sub) return;
    await api.post('/notificaciones/quitar', { endpoint: sub.endpoint }).catch(() => undefined);
    await sub.unsubscribe().catch(() => undefined);
  },

  /**
   * Al iniciar sesión: si este dispositivo ya aceptó avisos, pasa a ser del usuario que entró
   * (los avisos del usuario anterior dejan de llegar aquí).
   */
  tomarDispositivo: async (): Promise<void> => {
    if (MODO_DEMO || !hayPush() || Notification.permission !== 'granted') return;
    try {
      const sub = await (await navigator.serviceWorker.getRegistration('/'))?.pushManager.getSubscription();
      if (sub) await enviar(sub);
    } catch {
      /* no es crítico */
    }
  },

  /** Al cerrar sesión: este dispositivo deja de recibir los avisos de ese usuario (debe llamarse antes de borrar el token) */
  soltarDispositivo: async (): Promise<void> => {
    if (MODO_DEMO || !hayPush()) return;
    try {
      const sub = await (await navigator.serviceWorker.getRegistration('/'))?.pushManager.getSubscription();
      if (sub) await api.post('/notificaciones/quitar', { endpoint: sub.endpoint });
    } catch {
      /* no es crítico */
    }
  },
};
