import { bs, bsCorto, fechaCorta, mesCorto } from './formato';
import type { DashboardVehiculos } from './types';

/**
 * Reporte del dashboard de Vehículos.
 *  · Excel: una hoja por cada tabla de datos (resumen, por mes, flota, por camioneta, por taller, alertas).
 *  · PDF: las mismas gráficas del dashboard, en su mismo orden, dibujadas como vectores (nítidas al imprimir).
 * Las librerías se cargan solo al pedir el reporte, para no pesar en el resto de la aplicación.
 */

const SITUACION: Record<string, string> = { DISPONIBLE: 'Disponible', ASIGNADO: 'Asignado', EN_PRESTAMO: 'En préstamo', EN_TALLER: 'En taller' };
const TIPO_ALERTA: Record<string, string> = { KILOMETRAJE: 'Kilometraje', SERVICIO_REPETIDO: 'Servicio repetido' };

const nombreBase = (d: DashboardVehiculos) => `reporte-vehiculos_${d.periodo.desde}_a_${d.periodo.hasta}`;
const placaDe = (v: { placa: string | null; vehiculo: string }) => v.placa ?? v.vehiculo;
const rangoTexto = (d: DashboardVehiculos) => `${fechaCorta(d.periodo.desde)} al ${fechaCorta(d.periodo.hasta)}`;
const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;
const dec = (n: number) => n.toLocaleString('es-BO', { maximumFractionDigits: 1 });

// ── Excel ──────────────────────────────────────────────────────────────────────
export const descargarExcelVehiculos = async (d: DashboardVehiculos): Promise<void> => {
  const { crearXlsx, descargarBlob } = await import('../../../utils/xlsx');
  const k = d.kpis;
  const totalFlota = d.flota.reduce((s, f) => s + f.cantidad, 0);

  const blob = crearXlsx([
    {
      nombre: 'Resumen',
      columnas: [{ titulo: 'Indicador', ancho: 34 }, { titulo: 'Período', ancho: 18 }, { titulo: 'Período anterior', ancho: 18 }, { titulo: 'Cambio', ancho: 12, tipo: 'porcentaje' }],
      filas: [
        ['Fechas', `${d.periodo.desde} a ${d.periodo.hasta}`, `${d.periodo.anterior.desde} a ${d.periodo.anterior.hasta}`, null],
        ['Gasto en mantenimiento (Bs)', { v: k.gasto_total, t: 'bs' }, { v: k.gasto_anterior, t: 'bs' }, k.variacion_gasto == null ? null : k.variacion_gasto / 100],
        ['Ingresos al taller', { v: k.ingresos, t: 'entero' }, { v: k.ingresos_anterior, t: 'entero' }, k.ingresos_anterior > 0 ? (k.ingresos - k.ingresos_anterior) / k.ingresos_anterior : null],
        ['Gasto promedio por ingreso (Bs)', { v: k.gasto_promedio, t: 'bs' }, null, null],
        ['Días en taller (promedio)', { v: k.dias_promedio_taller, t: 'decimal' }, null, null],
        ['Camionetas en el taller ahora', { v: k.en_taller_ahora, t: 'entero' }, null, null],
        ['Mantenimientos sin factura', { v: k.sin_factura, t: 'entero' }, null, null],
        ['Mantenimientos por validar', { v: k.por_validar, t: 'entero' }, null, null],
      ],
    },
    {
      nombre: 'Por mes',
      columnas: [{ titulo: 'Mes', ancho: 12 }, { titulo: 'Gasto (Bs)', tipo: 'bs', ancho: 16 }, { titulo: 'Ingresos al taller', tipo: 'entero', ancho: 18 }],
      filas: d.por_mes.map((m) => [mesCorto(m.mes), m.gasto, m.ingresos]),
    },
    {
      nombre: 'Flota',
      columnas: [{ titulo: 'Situación', ancho: 18 }, { titulo: 'Camionetas', tipo: 'entero', ancho: 14 }, { titulo: '% de la flota', tipo: 'porcentaje', ancho: 14 }],
      filas: d.flota.map((f) => [SITUACION[f.situacion] ?? f.situacion, f.cantidad, totalFlota > 0 ? f.cantidad / totalFlota : 0]),
    },
    {
      nombre: 'Por camioneta',
      columnas: [
        { titulo: 'Placa', ancho: 12 }, { titulo: 'Vehículo', ancho: 30 }, { titulo: 'Gasto (Bs)', tipo: 'bs', ancho: 16 },
        { titulo: 'Ingresos al taller', tipo: 'entero', ancho: 18 }, { titulo: 'Días en taller', tipo: 'entero', ancho: 14 }, { titulo: 'Días entre ingresos', tipo: 'decimal', ancho: 18 },
      ],
      filas: d.por_vehiculo.map((v) => [v.placa ?? '', v.vehiculo, v.gasto, v.ingresos, v.dias_taller, v.dias_entre_ingresos]),
    },
    {
      nombre: 'Por taller',
      columnas: [{ titulo: 'Taller', ancho: 34 }, { titulo: 'Gasto (Bs)', tipo: 'bs', ancho: 16 }, { titulo: 'Ingresos al taller', tipo: 'entero', ancho: 18 }],
      filas: d.por_taller.map((t) => [t.taller, t.gasto, t.ingresos]),
    },
    {
      nombre: 'Alertas',
      columnas: [{ titulo: 'Placa', ancho: 12 }, { titulo: 'Vehículo', ancho: 30 }, { titulo: 'Tipo', ancho: 18 }, { titulo: 'Alerta', ancho: 36 }, { titulo: 'Detalle', ancho: 60 }],
      filas: d.alertas.map((a) => [a.placa ?? '', a.vehiculo, TIPO_ALERTA[a.tipo] ?? a.tipo, a.titulo, a.detalle]),
    },
  ]);
  descargarBlob(blob, `${nombreBase(d)}.xlsx`);
};

// ── PDF ────────────────────────────────────────────────────────────────────────
type Color = [number, number, number];
const VERDE: Color = [6, 64, 43];
const VERDE_2: Color = [15, 122, 82];
const VERDE_SUAVE: Color = [190, 214, 202];
const TEXTO: Color = [30, 36, 33];
const GRIS: Color = [100, 110, 105];
const LINEA: Color = [221, 227, 223];
const FONDO: Color = [244, 247, 245];
const AMBAR: Color = [217, 119, 6];
const ROJO: Color = [185, 28, 28];
const COLOR_SITUACION: Record<string, Color> = { DISPONIBLE: [16, 185, 129], ASIGNADO: [22, 101, 52], EN_PRESTAMO: [14, 165, 233], EN_TALLER: [245, 158, 11] };

export const descargarPdfVehiculos = async (d: DashboardVehiculos): Promise<void> => {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const W = 210;
  const H = 297;
  const M = 14;
  const AN = W - M * 2;
  const k = d.kpis;
  let y = M;

  const color = (c: Color) => doc.setTextColor(c[0], c[1], c[2]);
  const relleno = (c: Color) => doc.setFillColor(c[0], c[1], c[2]);
  const trazo = (c: Color, g = 0.25) => { doc.setDrawColor(c[0], c[1], c[2]); doc.setLineWidth(g); };
  const texto = (s: string, x: number, yy: number, o: { t?: number; b?: boolean; c?: Color; a?: 'left' | 'right' | 'center' } = {}) => {
    doc.setFont('helvetica', o.b ? 'bold' : 'normal');
    doc.setFontSize(o.t ?? 9);
    color(o.c ?? TEXTO);
    doc.text(s, x, yy, { align: o.a ?? 'left' });
  };
  /** Recorta el texto con "…" para que quepa en `ancho` mm */
  const cortar = (s: string, ancho: number, t: number, b = false): string => {
    doc.setFont('helvetica', b ? 'bold' : 'normal');
    doc.setFontSize(t);
    if (doc.getTextWidth(s) <= ancho) return s;
    let r = s;
    while (r.length > 1 && doc.getTextWidth(`${r}…`) > ancho) r = r.slice(0, -1);
    return `${r.trimEnd()}…`;
  };
  const tarjeta = (x: number, yy: number, w: number, h: number, fondo?: Color) => {
    if (fondo) relleno(fondo);
    trazo(LINEA);
    doc.roundedRect(x, yy, w, h, 2.5, 2.5, fondo ? 'FD' : 'S');
  };
  const asegurar = (alto: number) => {
    if (y + alto > H - 16) { doc.addPage(); y = M; }
  };
  const titulo = (t: string, sub: string, x: number, yy: number) => {
    texto(t, x, yy, { t: 10.5, b: true });
    texto(sub, x, yy + 4.4, { t: 7.5, c: GRIS });
  };
  const cambioTxt = (v: number | null) => (v == null ? '' : `${v > 0 ? '+' : ''}${dec(v)} %`);

  /** Columnas verticales con ejes (para "por mes") */
  const columnas = (x: number, yy: number, w: number, h: number, datos: number[], etiquetas: string[], col: Color, fmt: (n: number) => string) => {
    const izq = 11;
    const base = yy + h - 6;
    const alto = h - 6 - 4;
    const max = Math.max(...datos, 1);
    trazo(LINEA, 0.2);
    for (let i = 0; i <= 3; i++) {
      const gy = base - (alto * i) / 3;
      doc.line(x + izq, gy, x + w, gy);
      texto(fmt((max * i) / 3), x + izq - 1.5, gy + 1, { t: 6.5, c: GRIS, a: 'right' });
    }
    const paso = (w - izq) / Math.max(datos.length, 1);
    const ancho = Math.min(paso * 0.62, 12);
    const cada = datos.length > 12 ? Math.ceil(datos.length / 12) : 1;
    datos.forEach((v, i) => {
      const bx = x + izq + paso * i + (paso - ancho) / 2;
      const bh = v > 0 ? Math.max((v / max) * alto, 0.6) : 0;
      relleno(i === datos.length - 1 ? col : VERDE_SUAVE);
      if (bh > 0) doc.roundedRect(bx, base - bh, ancho, bh, 0.6, 0.6, 'F');
      if (i % cada === 0) texto(etiquetas[i], bx + ancho / 2, base + 4, { t: 6.5, c: GRIS, a: 'center' });
    });
  };

  /** Dona hecha con polígonos (jsPDF no dibuja arcos rellenos) */
  const dona = (cx: number, cy: number, R: number, r: number, partes: { valor: number; c: Color }[]) => {
    const total = partes.reduce((s, p) => s + p.valor, 0);
    if (total <= 0) {
      trazo(LINEA, 0.6);
      doc.circle(cx, cy, (R + r) / 2, 'S');
      return;
    }
    let ang = -Math.PI / 2;
    for (const p of partes) {
      if (p.valor <= 0) continue;
      const fin = ang + (p.valor / total) * Math.PI * 2;
      const pasos = Math.max(4, Math.ceil(((fin - ang) / (Math.PI * 2)) * 90));
      const pts: [number, number][] = [];
      for (let i = 0; i <= pasos; i++) { const a = ang + ((fin - ang) * i) / pasos; pts.push([cx + R * Math.cos(a), cy + R * Math.sin(a)]); }
      for (let i = pasos; i >= 0; i--) { const a = ang + ((fin - ang) * i) / pasos; pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
      const rel = pts.slice(1).map((q, i) => [q[0] - pts[i][0], q[1] - pts[i][1]]);
      relleno(p.c);
      doc.setDrawColor(p.c[0], p.c[1], p.c[2]);
      doc.setLineWidth(0.05);
      doc.lines(rel, pts[0][0], pts[0][1], [1, 1], 'FD', true);
      ang = fin;
    }
  };

  /** Ranking con barras horizontales */
  const ranking = (x: number, yy: number, w: number, filas: { etiqueta: string; valor: number; texto: string }[], vacio: string, col: Color, wEt = 26): number => {
    if (!filas.length) { texto(vacio, x, yy + 4, { t: 8.5, c: GRIS }); return 8; }
    const lista = filas.slice(0, 10);
    const max = Math.max(...lista.map((f) => f.valor), 1);
    const wTx = 52;
    const wBarra = w - wEt - wTx - 4;
    lista.forEach((f, i) => {
      const fy = yy + i * 7;
      texto(cortar(f.etiqueta, wEt - 2, 8, true), x, fy + 3.6, { t: 8, b: true });
      relleno(FONDO);
      doc.roundedRect(x + wEt, fy + 1, wBarra, 3.4, 1.2, 1.2, 'F');
      relleno(col);
      if (f.valor > 0) doc.roundedRect(x + wEt, fy + 1, Math.max((f.valor / max) * wBarra, 1.6), 3.4, 1.2, 1.2, 'F');
      texto(cortar(f.texto, wTx, 8), x + w, fy + 3.6, { t: 8, c: GRIS, a: 'right' });
    });
    return lista.length * 7;
  };

  // ── Encabezado ───────────────────────────────────────────────────────────────
  relleno(VERDE);
  doc.roundedRect(M, y, AN, 20, 3, 3, 'F');
  texto('Reporte de Vehículos', M + 6, y + 9, { t: 15, b: true, c: [255, 255, 255] });
  texto(`Gasto en mantenimiento, taller y alertas · ${rangoTexto(d)}`, M + 6, y + 15, { t: 8.5, c: VERDE_SUAVE });
  y += 26;

  // ── Resumen: gasto + meses ───────────────────────────────────────────────────
  relleno(VERDE);
  doc.roundedRect(M, y, AN, 56, 3, 3, 'F');
  texto('GASTO EN MANTENIMIENTO', M + 6, y + 8, { t: 7.5, b: true, c: VERDE_SUAVE });
  texto(bs(k.gasto_total), M + 6, y + 18, { t: 22, b: true, c: [255, 255, 255] });
  const sub = `${plural(k.ingresos, 'ingreso', 'ingresos')} al taller · ${k.variacion_gasto == null ? 'sin gasto en el período anterior' : `antes ${bs(k.gasto_anterior)} (${cambioTxt(k.variacion_gasto)})`}`;
  texto(sub, M + 6, y + 24, { t: 8, c: VERDE_SUAVE });
  {
    const gastos = d.por_mes.map((m) => m.gasto);
    const max = Math.max(...gastos, 1);
    const bx0 = M + 6;
    const bw = AN - 12;
    const paso = bw / Math.max(gastos.length, 1);
    const ancho = Math.min(paso * 0.7, 10);
    gastos.forEach((g, i) => {
      const h = g > 0 ? Math.max((g / max) * 11, 0.8) : 0.5;
      relleno(i === gastos.length - 1 ? [255, 255, 255] : [88, 140, 116]);
      doc.rect(bx0 + paso * i + (paso - ancho) / 2, y + 40 - h, ancho, h, 'F');
    });
    const cajas = [
      ['Gasto por ingreso', bs(k.gasto_promedio)],
      ['Días en taller (prom.)', dec(k.dias_promedio_taller)],
      ['En taller ahora', String(k.en_taller_ahora)],
    ];
    const cw = (bw - 6) / 3;
    cajas.forEach(([t, v], i) => {
      relleno([20, 92, 64]);
      doc.roundedRect(bx0 + (cw + 3) * i, y + 43.5, cw, 9.5, 1.8, 1.8, 'F');
      texto(t, bx0 + (cw + 3) * i + 3, y + 47.4, { t: 6.8, c: VERDE_SUAVE });
      texto(v, bx0 + (cw + 3) * i + 3, y + 51.4, { t: 9, b: true, c: [255, 255, 255] });
    });
  }
  y += 62;

  // ── Pide atención ────────────────────────────────────────────────────────────
  const alKm = d.alertas.filter((a) => a.tipo === 'KILOMETRAJE').length;
  const alRep = d.alertas.length - alKm;
  const atencion: { n: number; t: string; det: string; rojo?: boolean }[] = [];
  if (alRep > 0) atencion.push({ n: alRep, t: alRep === 1 ? 'Servicio que se repite' : 'Servicios que se repiten', det: 'Camionetas con el mismo arreglo seguido', rojo: true });
  if (alKm > 0) atencion.push({ n: alKm, t: alKm === 1 ? 'Camioneta por llegar al kilometraje' : 'Camionetas por llegar al kilometraje', det: 'Les toca su próximo servicio' });
  if (k.sin_factura > 0) atencion.push({ n: k.sin_factura, t: k.sin_factura === 1 ? 'Mantenimiento sin factura' : 'Mantenimientos sin factura', det: 'No suman al gasto' });
  if (k.por_validar > 0) atencion.push({ n: k.por_validar, t: k.por_validar === 1 ? 'Mantenimiento por validar' : 'Mantenimientos por validar', det: 'Ya terminados, falta revisarlos' });
  if (k.en_taller_ahora > 0) atencion.push({ n: k.en_taller_ahora, t: k.en_taller_ahora === 1 ? 'Camioneta en el taller' : 'Camionetas en el taller', det: 'Todavía no vuelven' });
  {
    const filas = Math.max(atencion.length, 1);
    const alto = 16 + filas * 9.5;
    asegurar(alto);
    tarjeta(M, y, AN, alto);
    titulo('Pide atención', 'Lo que está pendiente o por vencer', M + 5, y + 7);
    if (!atencion.length) {
      texto('Todo en orden: nada pendiente ni por vencer.', M + 5, y + 18, { t: 9, b: true, c: VERDE });
    }
    atencion.forEach((a, i) => {
      const ay = y + 14 + i * 9.5;
      relleno(a.rojo ? [254, 226, 226] : [254, 243, 199]);
      doc.roundedRect(M + 5, ay, 7.5, 7.5, 1.6, 1.6, 'F');
      texto(String(a.n), M + 8.75, ay + 5.2, { t: 9, b: true, c: a.rojo ? ROJO : AMBAR, a: 'center' });
      texto(a.t, M + 15, ay + 3.2, { t: 8.5, b: true });
      texto(a.det, M + 15, ay + 6.6, { t: 7.2, c: GRIS });
    });
    y += alto + 6;
  }

  // ── Cifras ───────────────────────────────────────────────────────────────────
  {
    asegurar(30);
    const gap = 3;
    const cw = (AN - gap * 3) / 4;
    const ingAnt = k.ingresos_anterior > 0 ? ((k.ingresos - k.ingresos_anterior) / k.ingresos_anterior) * 100 : null;
    const cifras = [
      { t: 'GASTO', v: bs(k.gasto_total), p: k.variacion_gasto == null ? 'sin gasto antes' : `antes ${bs(k.gasto_anterior)}`, c: cambioTxt(k.variacion_gasto) },
      { t: 'INGRESOS AL TALLER', v: String(k.ingresos), p: `antes ${k.ingresos_anterior}`, c: cambioTxt(ingAnt) },
      { t: 'DÍAS EN TALLER', v: dec(k.dias_promedio_taller), p: 'promedio por ingreso', c: '' },
      { t: 'SIN FACTURA', v: String(k.sin_factura), p: 'no suman al gasto', c: '', aviso: k.sin_factura > 0 },
    ];
    cifras.forEach((c, i) => {
      const cx = M + (cw + gap) * i;
      tarjeta(cx, y, cw, 25);
      texto(c.t, cx + 4, y + 6.5, { t: 6.8, b: true, c: GRIS });
      texto(cortar(c.v, cw - 8, 12, true), cx + 4, y + 14.5, { t: 12, b: true, c: c.aviso ? AMBAR : TEXTO });
      texto(cortar(c.p, cw - 8, 7), cx + 4, y + 20, { t: 7, c: GRIS });
      if (c.c) texto(c.c, cx + 4, y + 23.2, { t: 7, b: true, c: c.c.startsWith('-') ? VERDE_2 : AMBAR });
    });
    y += 31;
  }

  // ── Gasto por mes + flota ────────────────────────────────────────────────────
  {
    asegurar(72);
    const wGraf = AN * 0.64;
    const wFlota = AN - wGraf - 4;
    tarjeta(M, y, wGraf, 66);
    titulo('Gasto por mes', 'Suma de las facturas de mantenimiento', M + 5, y + 7);
    const gastos = d.por_mes.map((m) => m.gasto);
    if (gastos.some((g) => g > 0)) columnas(M + 4, y + 14, wGraf - 8, 48, gastos.map((g) => Math.round(g)), d.por_mes.map((m) => mesCorto(m.mes)), VERDE, bsCorto);
    else texto('Todavía no hay gastos en este período.', M + 5, y + 30, { t: 8.5, c: GRIS });

    const fx = M + wGraf + 4;
    tarjeta(fx, y, wFlota, 66);
    titulo('Estado de la flota', 'Dónde está cada camioneta hoy', fx + 5, y + 7);
    const partes = ['DISPONIBLE', 'ASIGNADO', 'EN_PRESTAMO', 'EN_TALLER'].map((s) => ({ s, valor: d.flota.find((f) => f.situacion === s)?.cantidad ?? 0, c: COLOR_SITUACION[s] }));
    const totalFlota = partes.reduce((s, p) => s + p.valor, 0);
    const cx = fx + wFlota / 2;
    dona(cx, y + 28, 15, 9.5, partes);
    texto(String(totalFlota), cx, y + 29.5, { t: 13, b: true, a: 'center' });
    partes.forEach((p, i) => {
      const ly = y + 49 + i * 4.2;
      relleno(p.c);
      doc.circle(fx + 7, ly - 1, 1, 'F');
      texto(SITUACION[p.s], fx + 10.5, ly, { t: 7.5 });
      texto(String(p.valor), fx + wFlota - 5, ly, { t: 7.5, b: true, a: 'right' });
    });
    y += 72;
  }

  // ── Rankings ─────────────────────────────────────────────────────────────────
  const bloqueRanking = (t: string, sub: string, filas: { etiqueta: string; valor: number; texto: string }[], vacio: string, wEt = 26) => {
    const n = Math.min(filas.length, 10);
    const alto = 14 + Math.max(n, 1) * 7 + 3;
    asegurar(alto);
    tarjeta(M, y, AN, alto);
    titulo(t, sub, M + 5, y + 7);
    ranking(M + 5, y + 14, AN - 10, filas, vacio, VERDE, wEt);
    y += alto + 5;
  };
  bloqueRanking('Gasto por camioneta', 'Las que más costaron en el período', d.por_vehiculo.map((v) => ({ etiqueta: placaDe(v), valor: v.gasto, texto: bs(v.gasto) })), 'Sin gastos en este período');
  bloqueRanking('Cada cuánto entra al taller', 'Ingresos y días entre uno y otro', d.por_vehiculo.map((v) => ({ etiqueta: placaDe(v), valor: v.ingresos, texto: `${plural(v.ingresos, 'ingreso', 'ingresos')}${v.dias_entre_ingresos != null ? ` · cada ${v.dias_entre_ingresos} d` : ''}` })), 'Sin ingresos en este período');
  bloqueRanking('Gasto por taller', 'Dónde se hicieron los mantenimientos', d.por_taller.map((t) => ({ etiqueta: t.taller, valor: t.gasto, texto: `${bs(t.gasto)} · ${plural(t.ingresos, 'ingreso', 'ingresos')}` })), 'Sin gastos en este período', 48);

  // ── Alertas ──────────────────────────────────────────────────────────────────
  {
    const lista = d.alertas.slice(0, 14);
    const alto = 14 + Math.max(lista.length, 1) * 9 + 3;
    asegurar(alto);
    tarjeta(M, y, AN, alto);
    titulo('Alertas', 'Lo que está por vencer o se está repitiendo', M + 5, y + 7);
    if (!lista.length) texto('Sin alertas: todo en orden.', M + 5, y + 19, { t: 8.5, b: true, c: VERDE });
    lista.forEach((a, i) => {
      const ay = y + 14 + i * 9;
      const rep = a.tipo !== 'KILOMETRAJE';
      relleno(rep ? ROJO : AMBAR);
      doc.circle(M + 7, ay + 3.5, 1.3, 'F');
      texto(cortar(`${placaDe(a)} · ${a.titulo}`, AN - 20, 8.5, true), M + 11, ay + 3, { t: 8.5, b: true });
      texto(cortar(a.detalle, AN - 20, 7.2), M + 11, ay + 6.6, { t: 7.2, c: GRIS });
    });
    if (d.alertas.length > lista.length) texto(`y ${d.alertas.length - lista.length} más (están en el Excel)`, M + AN - 5, y + 7, { t: 7, c: GRIS, a: 'right' });
    y += alto + 5;
  }

  // ── Ingresos al taller por mes ───────────────────────────────────────────────
  {
    asegurar(62);
    tarjeta(M, y, AN, 58);
    titulo('Ingresos al taller por mes', 'Cuántas veces entraron camionetas', M + 5, y + 7);
    const ing = d.por_mes.map((m) => m.ingresos);
    if (ing.some((v) => v > 0)) columnas(M + 4, y + 12, AN - 8, 42, ing, d.por_mes.map((m) => mesCorto(m.mes)), VERDE_2, (n) => String(Math.round(n)));
    else texto('Todavía no hay ingresos en este período.', M + 5, y + 28, { t: 8.5, c: GRIS });
    y += 62;
  }

  // ── Pie de página ────────────────────────────────────────────────────────────
  const paginas = doc.getNumberOfPages();
  const hoy = new Date().toLocaleDateString('es-BO', { timeZone: 'America/La_Paz', day: 'numeric', month: 'long', year: 'numeric' });
  for (let p = 1; p <= paginas; p++) {
    doc.setPage(p);
    texto(`Reporte de Vehículos · ${rangoTexto(d)} · generado el ${hoy}`, M, H - 8, { t: 7, c: GRIS });
    texto(`${p} / ${paginas}`, W - M, H - 8, { t: 7, c: GRIS, a: 'right' });
  }

  doc.save(`${nombreBase(d)}.pdf`);
};
