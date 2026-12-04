/** Sesión guardada en el navegador (sin dependencias, para que la use cualquier servicio) */

/** Con "recordar este dispositivo" la sesión se guarda también en localStorage (dura lo que dure el token) */
const RECORDADO = { token: 'token_recordado', user: 'user_recordado' };

export const guardarSesion = (data: { token: string; user: unknown }, recordar: boolean) => {
  if (typeof window === 'undefined') return;
  sessionStorage.setItem('token', data.token);
  sessionStorage.setItem('user', JSON.stringify(data.user));
  if (recordar) {
    localStorage.setItem(RECORDADO.token, data.token);
    localStorage.setItem(RECORDADO.user, JSON.stringify(data.user));
  } else {
    localStorage.removeItem(RECORDADO.token);
    localStorage.removeItem(RECORDADO.user);
  }
};

/** Actualiza los datos del usuario guardados (p. ej. al terminar el cambio de clave) sin tocar el token */
export const actualizarUsuarioGuardado = (user: unknown) => {
  if (typeof window === 'undefined') return;
  const texto = JSON.stringify(user);
  sessionStorage.setItem('user', texto);
  if (localStorage.getItem(RECORDADO.user)) localStorage.setItem(RECORDADO.user, texto);
};

/** Cierra la sesión en este navegador (la normal y la recordada) */
export const limpiarSesion = () => {
  if (typeof window === 'undefined') return;
  sessionStorage.removeItem('token');
  sessionStorage.removeItem('user');
  localStorage.removeItem(RECORDADO.token);
  localStorage.removeItem(RECORDADO.user);
};

/** Si el dispositivo quedó recordado y la pestaña es nueva, vuelve a abrir esa sesión */
export const restaurarSesionRecordada = () => {
  if (typeof window === 'undefined' || sessionStorage.getItem('token')) return;
  const token = localStorage.getItem(RECORDADO.token);
  const user = localStorage.getItem(RECORDADO.user);
  if (token) {
    sessionStorage.setItem('token', token);
    if (user) sessionStorage.setItem('user', user);
  }
};

