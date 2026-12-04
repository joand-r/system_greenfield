import type { Fase, UsoFase } from '../../services/trials/trials.service';

export type Punto = [number, number];
export interface Caja {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const cajaDe = (contorno: number[][]): Caja => {
  const xs = contorno.map((p) => p[0]);
  const ys = contorno.map((p) => p[1]);
  return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
};

/** Centro del polígono (centroide por área; si es degenerado, el centro de su caja) */
export const centroide = (contorno: number[][]): Punto => {
  let a = 0;
  let cx = 0;
  let cy = 0;
  for (let i = 0; i < contorno.length; i++) {
    const [x1, y1] = contorno[i];
    const [x2, y2] = contorno[(i + 1) % contorno.length];
    const f = x1 * y2 - x2 * y1;
    a += f;
    cx += (x1 + x2) * f;
    cy += (y1 + y2) * f;
  }
  if (Math.abs(a) < 1e-9) {
    const c = cajaDe(contorno);
    return [(c.x0 + c.x1) / 2, (c.y0 + c.y1) / 2];
  }
  return [cx / (3 * a), cy / (3 * a)];
};

export const puntoEnPoligono = (p: Punto, poly: number[][]): boolean => {
  let dentro = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) dentro = !dentro;
  }
  return dentro;
};

export const puntosSvg = (contorno: number[][]) => contorno.map((p) => `${p[0]},${p[1]}`).join(' ');

export const letraColumna = (c: number) => String.fromCharCode(64 + c);
export const codigoParcela = (lote: number, franja: number, columna: number) => `L${lote}F${franja}C${letraColumna(columna)}`;

interface LoteGeom {
  numero: number;
  n_franjas: number;
  n_columnas: number;
  eje_franjas: 'X' | 'Y';
  contorno: number[][];
}

type Cuad = [Punto, Punto, Punto, Punto];

/**
 * Esquinas del lote sobre las que se reparte la grilla de franjas × columnas.
 * - Con 4 vértices (rectángulo, trapecio o lote inclinado) la grilla sigue sus bordes: P0→P1 es el eje X y P0→P3 el eje Y.
 * - Con otra cantidad de vértices (forma libre) se usa la caja que lo envuelve y las celdas que caen fuera se ocultan.
 */
export const esquinasLote = (contorno: number[][]): Cuad => {
  if (contorno.length === 4) {
    let q = contorno.map((p) => [p[0], p[1]] as Punto);
    // sentido horario en pantalla (y hacia abajo), empezando por la esquina más arriba-izquierda
    const area = q.reduce((s, p, i) => s + (p[0] * q[(i + 1) % 4][1] - q[(i + 1) % 4][0] * p[1]), 0);
    if (area < 0) q = [...q].reverse();
    const ini = q.reduce((m, p, i) => (p[0] + p[1] < q[m][0] + q[m][1] ? i : m), 0);
    q = [...q.slice(ini), ...q.slice(0, ini)];
    // el primer borde debe ser el más horizontal (eje X)
    const e1 = [q[1][0] - q[0][0], q[1][1] - q[0][1]];
    if (Math.abs(e1[1]) > Math.abs(e1[0])) q = [q[0], q[3], q[2], q[1]];
    return q as Cuad;
  }
  const c = cajaDe(contorno);
  return [[c.x0, c.y0], [c.x1, c.y0], [c.x1, c.y1], [c.x0, c.y1]];
};

/** Punto del lote en coordenadas (u a lo largo del eje X, v a lo largo del eje Y), ambas de 0 a 1 */
const enCuad = (q: Cuad, u: number, v: number): Punto => [
  (1 - u) * (1 - v) * q[0][0] + u * (1 - v) * q[1][0] + u * v * q[2][0] + (1 - u) * v * q[3][0],
  (1 - u) * (1 - v) * q[0][1] + u * (1 - v) * q[1][1] + u * v * q[2][1] + (1 - u) * v * q[3][1],
];

/** Polígono (4 puntos, proporción de la imagen) de un rango de franjas del lote, opcionalmente de una sola columna */
export const poligonoFranjas = (l: LoteGeom, desde: number, hasta: number, col?: number, colHasta?: number): Punto[] => {
  const q = esquinasLote(l.contorno);
  const t0 = (desde - 1) / l.n_franjas;
  const t1 = hasta / l.n_franjas;
  const k0 = col ? (col - 1) / l.n_columnas : 0;
  const k1 = col ? (colHasta ?? col) / l.n_columnas : 1;
  const [u0, u1, v0, v1] = l.eje_franjas === 'X' ? [t0, t1, k0, k1] : [k0, k1, t0, t1];
  return [enCuad(q, u0, v0), enCuad(q, u1, v0), enCuad(q, u1, v1), enCuad(q, u0, v1)];
};

export interface Celda extends Rect {
  franja: number;
  columna: number;
  codigo: string;
  centro: Punto;
  /** esquinas de la parcela (siguen la inclinación del lote) */
  poligono: Punto[];
}

/** Todas las parcelas de campo del lote (franja × columna), repartidas sobre sus esquinas */
export const celdasDeLote = (l: LoteGeom): Celda[] => {
  const out: Celda[] = [];
  const libre = l.contorno.length !== 4;
  for (let f = 1; f <= l.n_franjas; f++) {
    for (let c = 1; c <= l.n_columnas; c++) {
      const poligono = poligonoFranjas(l, f, f, c);
      const caja = cajaDe(poligono);
      const centro = centroide(poligono);
      if (libre && !puntoEnPoligono(centro, l.contorno)) continue; // forma libre: la celda cae fuera del lote
      out.push({ x: caja.x0, y: caja.y0, w: caja.x1 - caja.x0, h: caja.y1 - caja.y0, franja: f, columna: c, codigo: codigoParcela(l.numero, f, c), centro, poligono });
    }
  }
  return out;
};

export const faseDeFranja = (fases: Fase[], franja: number): Fase | undefined => fases.find((f) => franja >= f.franja_desde && franja <= f.franja_hasta);

export const USO: Record<UsoFase, { color: string; etiqueta: string; descripcion: string }> = {
  ENSAYO: { color: '#34d399', etiqueta: 'Ensayo', descripcion: 'Franjas con ensayos de la campaña' },
  COBERTURA: { color: '#fbbf24', etiqueta: 'Cobertura', descripcion: 'Cultivos que protegen y enriquecen el suelo' },
  PASTURA: { color: '#38bdf8', etiqueta: 'Pastura', descripcion: 'Mantiene el suelo para próximas pruebas' },
};

export const hectareas = (n?: number | null) => (n == null ? '—' : `${Number(n).toLocaleString('es-BO', { maximumFractionDigits: 2 })} ha`);
