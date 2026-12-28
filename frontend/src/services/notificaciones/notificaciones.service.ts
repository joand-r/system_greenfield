import api from '../http/api';
import { MODO_DEMO } from '../../config/index';
import { dato } from '../http/dato';

export type EstadoPush = 'NO_SOPORTADO' | 'IPHONE_SIN_INSTALAR' | 'BLOQUEADO' | 'DESACTIVADO' | 'ACTIVADO';

const esIOS = () =>
  /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const instalada = () =>
  window.matchMedia?.('(display-mode: standalone)').matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;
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
    const sub =
      (await reg.pushManager.getSubscription()) ||
      (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: aBytes(clave) as BufferSource }));
    await enviar(sub);
    return 'ACTIVADO';
  },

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

  tomarDispositivo: async (): Promise<void> => {
    if (MODO_DEMO || !hayPush() || Notification.permission !== 'granted') return;
    try {
      const sub = await (await navigator.serviceWorker.getRegistration('/'))?.pushManager.getSubscription();
      if (sub) await enviar(sub);
    } catch {}
  },

  soltarDispositivo: async (): Promise<void> => {
    if (MODO_DEMO || !hayPush()) return;
    try {
      const sub = await (await navigator.serviceWorker.getRegistration('/'))?.pushManager.getSubscription();
      if (sub) await api.post('/notificaciones/quitar', { endpoint: sub.endpoint });
    } catch {}
  },
};
