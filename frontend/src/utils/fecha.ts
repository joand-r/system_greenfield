/** Fecha y hora legibles en español (Bolivia). Devuelve '' si el valor no es una fecha válida. */
export const formatFechaHora = (valor?: string | Date | null): string => {
  if (!valor) return '';
  const d = valor instanceof Date ? valor : new Date(valor);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('es-BO', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
};

export const formatFecha = (valor?: string | Date | null): string => {
  if (!valor) return '';
  const d = valor instanceof Date ? valor : new Date(valor);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('es-BO', { year: 'numeric', month: 'long', day: 'numeric' });
};

/** Fecha de hoy como YYYY-MM-DD (para los campos de fecha) */
export const hoyISO = (): string => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** Hora actual como HH:mm (para los campos de hora) */
export const horaAhora = (): string => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

/** "2026-11-14" (+ "09:30") → "14 de noviembre de 2026, 09:30" sin cambios por zona horaria */
export const formatFechaHoraTexto = (fecha?: string | null, hora?: string | null): string => {
  if (!fecha) return '';
  const [a, m, d] = fecha.slice(0, 10).split('-').map(Number);
  const texto = new Date(a, m - 1, d).toLocaleDateString('es-BO', { year: 'numeric', month: 'long', day: 'numeric' });
  return hora ? `${texto}, ${hora.slice(0, 5)}` : texto;
};
