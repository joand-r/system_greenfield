export const SEP = '|';

export const valores = (s: string | null | undefined): string[] => (s ? s.split(SEP).filter(Boolean) : []);
export const unirValores = (v: string[]): string => v.join(SEP);

export const idsDe = (s: string | null | undefined): Set<number> | null => {
  const v = valores(s)
    .map(Number)
    .filter((n) => Number.isFinite(n));
  return v.length ? new Set(v) : null;
};

export const cumple = (sel: Set<number> | null, id: number | null | undefined): boolean =>
  sel == null || (id != null && sel.has(id));
export const cumpleTexto = (s: string | null | undefined, valor: string | null | undefined): boolean => {
  const v = valores(s);
  return !v.length || (valor != null && v.includes(valor));
};

export const unico = (sel: Set<number> | null): number | null => (sel && sel.size === 1 ? [...sel][0] : null);

export const textoFiltro = (etiqueta: string, nombres: (string | null | undefined)[]): string | null => {
  const n = nombres.filter((x): x is string => !!x);
  return n.length ? `${etiqueta}: ${n.join(', ')}` : null;
};
