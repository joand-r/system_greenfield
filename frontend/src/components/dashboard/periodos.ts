const ZONA = { timeZone: 'America/La_Paz' };
const iso = (d: Date) => d.toISOString().slice(0, 10);
export const hoyISO = (): string => new Date().toLocaleDateString('en-CA', ZONA);
const utc = (f: string) => new Date(`${f}T00:00:00Z`);

export type PeriodoClave = 'MES' | 'TRIMESTRE' | '6MESES' | 'ANIO' | 'ANIO_PASADO' | 'PERSONALIZADO';

export const PERIODOS: { clave: PeriodoClave; etiqueta: string }[] = [
  { clave: 'MES', etiqueta: 'Este mes' },
  { clave: 'TRIMESTRE', etiqueta: 'Trimestre' },
  { clave: '6MESES', etiqueta: '6 meses' },
  { clave: 'ANIO', etiqueta: 'Este año' },
  { clave: 'ANIO_PASADO', etiqueta: 'Año pasado' },
  { clave: 'PERSONALIZADO', etiqueta: 'Personalizado' },
];

/** Fechas (desde/hasta) de cada atajo de período */
export const rangoDe = (clave: Exclude<PeriodoClave, 'PERSONALIZADO'>): { desde: string; hasta: string } => {
  const hoy = hoyISO();
  const h = utc(hoy);
  const y = h.getUTCFullYear();
  const m = h.getUTCMonth();
  switch (clave) {
    case 'MES':
      return { desde: iso(new Date(Date.UTC(y, m, 1))), hasta: hoy };
    case 'TRIMESTRE':
      return { desde: iso(new Date(Date.UTC(y, m - 2, 1))), hasta: hoy };
    case '6MESES':
      return { desde: iso(new Date(Date.UTC(y, m - 5, 1))), hasta: hoy };
    case 'ANIO':
      return { desde: `${y}-01-01`, hasta: hoy };
    case 'ANIO_PASADO':
      return { desde: `${y - 1}-01-01`, hasta: `${y - 1}-12-31` };
  }
};
