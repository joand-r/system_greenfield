export const bs = (n: number): string =>
  `Bs ${n.toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const bsCorto = (n: number): string => {
  if (n >= 1_000_000) return `${(n / 1_000_000).toLocaleString('es-BO', { maximumFractionDigits: 1 })} M`;
  if (n >= 10_000) return `${Math.round(n / 1000)} mil`;
  if (n >= 1_000) return `${(n / 1000).toLocaleString('es-BO', { maximumFractionDigits: 1 })} mil`;
  return Math.round(n).toLocaleString('es-BO');
};

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
export const mesCorto = (m: string): string => {
  const [y, mm] = m.split('-').map(Number);
  return `${MESES[mm - 1]} ${String(y).slice(2)}`;
};

export const fechaCorta = (f: string): string => {
  const [y, m, d] = f.split('-').map(Number);
  return `${d} ${MESES[m - 1]} ${y}`;
};
