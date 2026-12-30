import { kvBorrar, kvGuardar, kvLeer, kvVaciar } from '../../offline/db';
import { conTiempo } from '../../offline/conexion';
import { API_URL } from '../../config/index';

const RECORDADO = { token: 'token_recordado', user: 'user_recordado' };

const instalada = () =>
  window.matchMedia?.('(display-mode: standalone)').matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;

const esTactil = () => window.matchMedia?.('(pointer: coarse)').matches === true;

const espejarSesion = (token: string, user: unknown) => {
  const id = Number((user as { id?: number } | null)?.id) || 0;
  if (id) kvGuardar('sesion', { token, usuarioId: id, apiUrl: API_URL, user }).catch(() => undefined);
};

export const pedirAlmacenamientoPersistente = () => {
  navigator.storage?.persist?.().catch(() => undefined);
};

export const guardarSesion = (data: { token: string; user: unknown }, recordarSolicitado: boolean) => {
  if (typeof window === 'undefined') return;
  const recordar = recordarSolicitado || instalada() || esTactil();
  sessionStorage.setItem('token', data.token);
  sessionStorage.setItem('user', JSON.stringify(data.user));
  if (recordar) {
    localStorage.setItem(RECORDADO.token, data.token);
    localStorage.setItem(RECORDADO.user, JSON.stringify(data.user));
    espejarSesion(data.token, data.user);
  } else {
    localStorage.removeItem(RECORDADO.token);
    localStorage.removeItem(RECORDADO.user);
    kvBorrar('sesion').catch(() => undefined);
  }
};

export const actualizarUsuarioGuardado = (user: unknown) => {
  if (typeof window === 'undefined') return;
  const texto = JSON.stringify(user);
  sessionStorage.setItem('user', texto);
  if (localStorage.getItem(RECORDADO.user)) localStorage.setItem(RECORDADO.user, texto);
};

export const renovarToken = (token: string) => {
  if (typeof window === 'undefined') return;
  sessionStorage.setItem('token', token);
  if (!localStorage.getItem(RECORDADO.token)) return;
  localStorage.setItem(RECORDADO.token, token);
  try {
    espejarSesion(token, JSON.parse(sessionStorage.getItem('user') || 'null'));
  } catch {
    return;
  }
};

export const limpiarSesion = () => {
  if (typeof window === 'undefined') return;
  sessionStorage.removeItem('token');
  sessionStorage.removeItem('user');
  localStorage.removeItem(RECORDADO.token);
  localStorage.removeItem(RECORDADO.user);
  kvBorrar('sesion').catch(() => undefined);
  kvVaciar().catch(() => undefined);
};

interface RespaldoSesion {
  token?: string;
  user?: unknown;
}

export const recuperarSesionDeRespaldo = async () => {
  if (typeof window === 'undefined' || sessionStorage.getItem('token') || localStorage.getItem(RECORDADO.token)) return;
  try {
    const r = await conTiempo(kvLeer<RespaldoSesion>('sesion'), 1500);
    const token = r?.valor?.token;
    if (!token) return;
    localStorage.setItem(RECORDADO.token, token);
    if (r.valor.user) localStorage.setItem(RECORDADO.user, JSON.stringify(r.valor.user));
  } catch {
    return;
  }
};

export const restaurarSesionRecordada = () => {
  if (typeof window === 'undefined' || sessionStorage.getItem('token')) return;
  const token = localStorage.getItem(RECORDADO.token);
  const user = localStorage.getItem(RECORDADO.user);
  if (token) {
    sessionStorage.setItem('token', token);
    if (user) {
      sessionStorage.setItem('user', user);
      try {
        espejarSesion(token, JSON.parse(user));
      } catch {
        return;
      }
    }
  }
};
