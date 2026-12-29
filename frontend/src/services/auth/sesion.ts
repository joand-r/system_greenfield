import { kvBorrar, kvGuardar, kvVaciar } from '../../offline/db';
import { API_URL } from '../../config/index';

const RECORDADO = { token: 'token_recordado', user: 'user_recordado' };

const instalada = () =>
  window.matchMedia?.('(display-mode: standalone)').matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;

const espejarSesion = (token: string, user: unknown) => {
  const id = Number((user as { id?: number } | null)?.id) || 0;
  if (id) kvGuardar('sesion', { token, usuarioId: id, apiUrl: API_URL }).catch(() => undefined);
};

export const guardarSesion = (data: { token: string; user: unknown }, recordarSolicitado: boolean) => {
  if (typeof window === 'undefined') return;
  const recordar = recordarSolicitado || instalada();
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

export const limpiarSesion = () => {
  if (typeof window === 'undefined') return;
  sessionStorage.removeItem('token');
  sessionStorage.removeItem('user');
  localStorage.removeItem(RECORDADO.token);
  localStorage.removeItem(RECORDADO.user);
  kvBorrar('sesion').catch(() => undefined);
  kvVaciar().catch(() => undefined);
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
