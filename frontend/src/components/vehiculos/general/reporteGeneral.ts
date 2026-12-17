import { ESTADO_ACTIVIDAD, ESTADO_VALIDACION, getTipoActividad } from '../tipos';
import type { ActividadResumen } from '../types';

/**
 * Reporte de Control General: lo que se ve filtrado en la tabla, en PDF (horizontal) o en Excel.
 * Las librerías se cargan solo al pedir el reporte.
 */

export interface ResumenFiltros {
  /** Texto de cada filtro aplicado: ["Camioneta: 1234ABC", "Evento: Mantenimiento"…] */
  filtros: string[];
}

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
export const fechaLarga = (f?: string | null): string => {
  if (!f) return '';
  const [y, m, d] = f.slice(0, 10).split('-').map(Number);
  return `${d} ${MESES[m - 1]} ${y}`;
};

/** Lo más útil de cada evento en una línea: taller, lugar, motivo… */
export const detalleDe = (a: ActividadResumen): string => {
  const partes: string[] = [];
  if (a.tipo === 'MANTENIMIENTO' && a.taller) partes.push(a.taller);
  if (a.tipo === 'SINIESTRO') {
    if (a.lugar) partes.push(a.lugar);
    if (a.conductor) partes.push(`Conducía ${a.conductor}`);
  }
  if (a.motivo) partes.push(a.motivo.replace(/\s+/g, ' ').trim());
  return partes.join(' · ');
};

export const responsableDe = (a: ActividadResumen): string => (a.comercial_nuevo ? `${a.comercial ?? ''} → ${a.comercial_nuevo}` : a.comercial ?? '');

export const estadoDe = (a: ActividadResumen): string => {
  const e = ESTADO_ACTIVIDAD[a.estado].label;
  return a.tipo === 'MANTENIMIENTO' && a.validacion && a.estado !== 'ANULADA' ? `${e} · ${ESTADO_VALIDACION[a.validacion].label}` : e;
};

const periodoDe = (a: ActividadResumen): string => {
  const ini = fechaLarga(a.fecha_inicio);
  const fin = a.fecha_fin && a.fecha_fin !== a.fecha_inicio ? fechaLarga(a.fecha_fin) : '';
  return fin ? `${ini} → ${fin}` : ini;
};

const nombreArchivo = (ext: string) => `control-general_${new Date().toLocaleDateString('en-CA', { timeZone: 'America/La_Paz' })}.${ext}`;

// ── Excel ──────────────────────────────────────────────────────────────────────
export const descargarExcelGeneral = async (filas: ActividadResumen[], r: ResumenFiltros): Promise<void> => {
  const { crearXlsx, descargarBlob } = await import('../../../utils/xlsx');
  const porTipo = new Map<string, number>();
  filas.forEach((a) => porTipo.set(a.tipo, (porTipo.get(a.tipo) ?? 0) + 1));
  const blob = crearXlsx([
    {
      nombre: 'Eventos',
      columnas: [
        { titulo: 'Código', ancho: 14 }, { titulo: 'Inicio', ancho: 13 }, { titulo: 'Fin', ancho: 13 }, { titulo: 'Placa', ancho: 12 },
        { titulo: 'Vehículo', ancho: 30 }, { titulo: 'Evento', ancho: 15 }, { titulo: 'Estado', ancho: 14 }, { titulo: 'Validación', ancho: 13 },
        { titulo: 'Responsable', ancho: 30 }, { titulo: 'Taller', ancho: 24 }, { titulo: 'Detalle', ancho: 50 }, { titulo: 'Kilometraje', tipo: 'entero', ancho: 13 },
      ],
      filas: filas.map((a) => [
        a.codigo, a.fecha_inicio ?? '', a.fecha_fin ?? '', a.placa, a.vehiculo, getTipoActividad(a.tipo).label, ESTADO_ACTIVIDAD[a.estado].label,
        a.tipo === 'MANTENIMIENTO' && a.validacion ? ESTADO_VALIDACION[a.validacion].label : '', responsableDe(a), a.taller ?? '', detalleDe(a), a.kilometraje > 0 ? a.kilometraje : null,
      ]),
    },
    {
      nombre: 'Resumen',
      columnas: [{ titulo: 'Concepto', ancho: 28 }, { titulo: 'Cantidad', tipo: 'entero', ancho: 12 }],
      filas: [
        ...r.filtros.map((f) => [f, null] as [string, null]),
        ['Total de eventos', filas.length],
        ...[...porTipo.entries()].map(([t, n]) => [getTipoActividad(t as ActividadResumen['tipo']).label, n] as [string, number]),
      ],
    },
  ]);
  descargarBlob(blob, nombreArchivo('xlsx'));
};

// ── PDF ────────────────────────────────────────────────────────────────────────
type Color = [number, number, number];
const VERDE: Color = [6, 64, 43];
const VERDE_SUAVE: Color = [190, 214, 202];
const TEXTO: Color = [30, 36, 33];
const GRIS: Color = [100, 110, 105];
const LINEA: Color = [221, 227, 223];
const FONDO: Color = [244, 247, 245];
const COLOR_ESTADO: Record<string, Color> = { EN_CURSO: [2, 132, 199], FINALIZADA: [4, 120, 87], ANULADA: [107, 114, 128] };

export const descargarPdfGeneral = async (filas: ActividadResumen[], r: ResumenFiltros): Promise<void> => {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'landscape' });
  const W = 297;
  const H = 210;
  const M = 12;
  const AN = W - M * 2;

  const color = (c: Color) => doc.setTextColor(c[0], c[1], c[2]);
  const relleno = (c: Color) => doc.setFillColor(c[0], c[1], c[2]);
  const texto = (s: string, x: number, y: number, o: { t?: number; b?: boolean; c?: Color; a?: 'left' | 'right' | 'center' } = {}) => {
    doc.setFont('helvetica', o.b ? 'bold' : 'normal');
    doc.setFontSize(o.t ?? 8);
    color(o.c ?? TEXTO);
    doc.text(s, x, y, { align: o.a ?? 'left' });
  };
  const cortar = (s: string, ancho: number, t: number, b = false): string => {
    doc.setFont('helvetica', b ? 'bold' : 'normal');
    doc.setFontSize(t);
    if (doc.getTextWidth(s) <= ancho) return s;
    let x = s;
    while (x.length > 1 && doc.getTextWidth(`${x}…`) > ancho) x = x.slice(0, -1);
    return `${x.trimEnd()}…`;
  };

  // Columnas (ancho en mm; la suma es el ancho útil)
  const cols = [
    { t: 'Inicio', w: 27 }, { t: 'Código', w: 22 }, { t: 'Placa', w: 20 }, { t: 'Vehículo', w: 36 }, { t: 'Evento', w: 24 },
    { t: 'Estado', w: 34 }, { t: 'Responsable', w: 44 }, { t: 'Detalle', w: 0 }, { t: 'Km', w: 18, d: true },
  ];
  cols[7].w = AN - cols.reduce((s, c) => s + c.w, 0);
  const xs: number[] = [];
  cols.reduce((x, c) => { xs.push(x); return x + c.w; }, M);

  let y = M;
  const encabezadoTabla = () => {
    relleno(VERDE);
    doc.rect(M, y, AN, 7, 'F');
    cols.forEach((c, i) => texto(c.t.toUpperCase(), c.d ? xs[i] + c.w - 2 : xs[i] + 2, y + 4.7, { t: 7, b: true, c: [255, 255, 255], a: c.d ? 'right' : 'left' }));
    y += 7;
  };

  // ── Portada: título, filtros y conteos ───────────────────────────────────────
  relleno(VERDE);
  doc.roundedRect(M, y, AN, 22, 3, 3, 'F');
  texto('Control General de Vehículos', M + 6, y + 10, { t: 16, b: true, c: [255, 255, 255] });
  texto(`${filas.length} ${filas.length === 1 ? 'evento' : 'eventos'}${r.filtros.length ? ` · ${r.filtros.join(' · ')}` : ' · sin filtros'}`, M + 6, y + 17, { t: 8.5, c: VERDE_SUAVE });
  y += 28;

  const porTipo = new Map<string, number>();
  filas.forEach((a) => porTipo.set(a.tipo, (porTipo.get(a.tipo) ?? 0) + 1));
  const placas = new Set(filas.map((a) => a.activo_id)).size;
  const resumen: [string, string][] = [['Eventos', String(filas.length)], ['Camionetas', String(placas)], ...[...porTipo.entries()].sort((a, b) => b[1] - a[1]).map(([t, n]) => [getTipoActividad(t as ActividadResumen['tipo']).label, String(n)] as [string, string])];
  const cw = Math.min(34, (AN - 2 * Math.max(resumen.length - 1, 0)) / Math.max(resumen.length, 1));
  resumen.slice(0, 8).forEach(([t, n], i) => {
    const cx = M + (cw + 2) * i;
    relleno(FONDO);
    doc.setDrawColor(LINEA[0], LINEA[1], LINEA[2]);
    doc.setLineWidth(0.25);
    doc.roundedRect(cx, y, cw, 13, 2, 2, 'FD');
    texto(n, cx + 3, y + 7, { t: 11, b: true });
    texto(cortar(t, cw - 5, 7), cx + 3, y + 11, { t: 7, c: GRIS });
  });
  y += 19;

  // ── Tabla ────────────────────────────────────────────────────────────────────
  encabezadoTabla();
  const alto = 6.4;
  if (!filas.length) texto('No hay eventos con estos filtros.', M + 2, y + 8, { t: 9, c: GRIS });
  filas.forEach((a, n) => {
    if (y + alto > H - 12) { doc.addPage(); y = M; encabezadoTabla(); }
    if (n % 2 === 1) { relleno(FONDO); doc.rect(M, y, AN, alto, 'F'); }
    const cel = (i: number, s: string, o: { b?: boolean; c?: Color } = {}) => {
      const w = cols[i].w - 4;
      const t = cortar(s, w, 7.2, o.b);
      texto(t, cols[i].d ? xs[i] + cols[i].w - 2 : xs[i] + 2, y + 4.3, { t: 7.2, b: o.b, c: o.c, a: cols[i].d ? 'right' : 'left' });
    };
    const tipo = getTipoActividad(a.tipo);
    cel(0, periodoDe(a).split(' → ')[0]);
    cel(1, a.codigo, { c: GRIS });
    cel(2, a.placa ?? '', { b: true });
    cel(3, a.vehiculo, { c: GRIS });
    cel(4, tipo.label, { b: true });
    cel(5, estadoDe(a), { b: true, c: a.tipo === 'MANTENIMIENTO' && a.validacion === 'PENDIENTE' && a.estado !== 'ANULADA' ? [180, 83, 9] : COLOR_ESTADO[a.estado] });
    cel(6, responsableDe(a).replace('→', '>'));
    cel(7, detalleDe(a), { c: GRIS });
    cel(8, a.kilometraje > 0 ? a.kilometraje.toLocaleString('es-BO') : '');
    doc.setDrawColor(LINEA[0], LINEA[1], LINEA[2]);
    doc.setLineWidth(0.1);
    doc.line(M, y + alto, M + AN, y + alto);
    y += alto;
  });

  const paginas = doc.getNumberOfPages();
  const hoy = new Date().toLocaleDateString('es-BO', { timeZone: 'America/La_Paz', day: 'numeric', month: 'long', year: 'numeric' });
  for (let p = 1; p <= paginas; p++) {
    doc.setPage(p);
    texto(`Control General de Vehículos · generado el ${hoy}`, M, H - 6, { t: 7, c: GRIS });
    texto(`${p} / ${paginas}`, W - M, H - 6, { t: 7, c: GRIS, a: 'right' });
  }
  doc.save(nombreArchivo('pdf'));
};
