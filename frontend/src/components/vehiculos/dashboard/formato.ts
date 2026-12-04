/** "Bs 4.581,25" */
export const bs = (n: number): string => `Bs ${n.toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** Para ejes y etiquetas pequeñas: "850", "1,2 mil", "3,4 M" */
export const bsCorto = (n: number): string => {
  if (n >= 1_000_000) return `${(n / 1_000_000).toLocaleString('es-BO', { maximumFractionDigits: 1 })} M`;
  if (n >= 10_000) return `${Math.round(n / 1000)} mil`;
  if (n >= 1_000) return `${(n / 1000).toLocaleString('es-BO', { maximumFractionDigits: 1 })} mil`;
  return Math.round(n).toLocaleString('es-BO');
};

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
/** "2026-07" → "jul 26" */
export const mesCorto = (m: string): string => {
  const [y, mm] = m.split('-').map(Number);
  return `${MESES[mm - 1]} ${String(y).slice(2)}`;
};

/** "2026-11-20" → "20 nov 2026" */
export const fechaCorta = (f: string): string => {
  const [y, m, d] = f.split('-').map(Number);
  return `${d} ${MESES[m - 1]} ${y}`;
};
