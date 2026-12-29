import { useSyncExternalStore } from 'react';

interface EventoInstalar extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let evento: EventoInstalar | null = null;
let instaladaAhora = false;
const oyentes = new Set<() => void>();
const avisar = () => oyentes.forEach((f) => f());

export const escucharInstalacion = () => {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    evento = e as EventoInstalar;
    avisar();
  });
  window.addEventListener('appinstalled', () => {
    evento = null;
    instaladaAhora = true;
    avisar();
  });
};

export const appInstalada = () =>
  window.matchMedia?.('(display-mode: standalone)').matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;

export const esIos = () =>
  /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

const esMovil = () => esIos() || /android/i.test(navigator.userAgent);

const suscribir = (f: () => void) => {
  oyentes.add(f);
  return () => {
    oyentes.delete(f);
  };
};

export const useInstalarApp = () => {
  const disponible = useSyncExternalStore(suscribir, () => evento);
  const recien = useSyncExternalStore(suscribir, () => instaladaAhora);
  const visible = !recien && !appInstalada() && (!!disponible || esMovil());
  const instalar = async (): Promise<boolean> => {
    if (!disponible) return false;
    await disponible.prompt();
    const { outcome } = await disponible.userChoice;
    evento = null;
    avisar();
    return outcome === 'accepted';
  };
  return { visible, instalar, hayPrompt: !!disponible };
};
