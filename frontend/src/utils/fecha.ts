export const formatFechaHora = (valor?: string | Date | null): string => {
  if (!valor) return '';
  const d = valor instanceof Date ? valor : new Date(valor);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('es-BO', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const formatFecha = (valor?: string | Date | null): string => {
  if (!valor) return '';
  const d = valor instanceof Date ? valor : new Date(valor);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('es-BO', { year: 'numeric', month: 'long', day: 'numeric' });
};

export const hoyISO = (): string => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const horaAhora = (): string => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

export const formatFechaHoraTexto = (fecha?: string | null, hora?: string | null): string => {
  if (!fecha) return '';
  const [a, m, d] = fecha.slice(0, 10).split('-').map(Number);
  const texto = new Date(a, m - 1, d).toLocaleDateString('es-BO', { year: 'numeric', month: 'long', day: 'numeric' });
  return hora ? `${texto}, ${hora.slice(0, 5)}` : texto;
};
